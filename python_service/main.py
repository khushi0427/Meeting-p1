import os
import shutil
import tempfile
import traceback
import time
import requests
import json
from typing import List, Dict, Any
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from pydantic import BaseModel
from groq import Groq
from sentence_transformers import SentenceTransformer
import chromadb
from typing import Optional

# Ensure CORS and configuration handles fast setups
os.environ["OMP_NUM_THREADS"] = "1"
os.environ["MKL_NUM_THREADS"] = "1"
os.environ["OPENBLAS_NUM_THREADS"] = "1"

# Load `.env` into environment variables
load_dotenv()

app = FastAPI(title="Meeting AI - Audio RAG & Semantic Memory")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Phase 4 Groq Initialization
groq_api_key = os.environ.get("GROQ_API_KEY")
groq_client = None
if groq_api_key:
    groq_client = Groq(api_key=groq_api_key)
print("Groq API client initialized.")

# Phase 5 RAG Initialization 
print("Loading embedding model...")
embedding_model = SentenceTransformer("all-MiniLM-L6-v2")
chroma_client = chromadb.PersistentClient(path="./chroma_db")
collection = chroma_client.get_or_create_collection(name="meetings")
print("RAG system ready.")

class AnalysisRequest(BaseModel):
    segments: list

class RagIndexRequest(BaseModel):
    meeting_id: str
    meeting_title: str
    segments: list

class RagQueryRequest(BaseModel):
    question: str
    meeting_id: Optional[str] = None


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.post("/analyze")
async def analyze(payload: AnalysisRequest):
    segments = payload.segments
    if not segments:
        return {
            "summary": "", 
            "action_items": [], 
            "decisions": [], 
            "key_topics": [], 
            "sentiment": "neutral", 
            "speaker_stats": {}
        }
        
    if not groq_client:
        raise HTTPException(status_code=500, detail="GROQ_API_KEY not set in .env")

    # STEP 1: Calculate speaker stats locally
    speaker_stats = {}
    for seg in segments:
        spk = seg.get("speaker", "Unknown")
        if spk not in speaker_stats:
            speaker_stats[spk] = {"word_count": 0, "talk_time_seconds": 0.0, "segment_count": 0}
            
        words = len(seg.get("text", "").split())
        duration = seg.get("end", 0) - seg.get("start", 0)
        
        speaker_stats[spk]["word_count"] += words
        speaker_stats[spk]["talk_time_seconds"] += duration
        speaker_stats[spk]["segment_count"] += 1
        
    for spk in speaker_stats:
        speaker_stats[spk]["talk_time_seconds"] = round(speaker_stats[spk]["talk_time_seconds"], 2)

    # STEP 2: Build transcript string dynamically
    transcript_lines = []
    for seg in segments:
        start_time = seg.get("start", 0)
        end_time = seg.get("end", 0)
        spk = seg.get("speaker", "Unknown")
        text = seg.get("text", "")
        transcript_lines.append(f"{spk} [{start_time}s-{end_time}s]: {text}")
        
    transcript_text = "\n".join(transcript_lines)

    # STEP 3: Prepare robust unified Groq Prompt context
    system_prompt = """You are a professional meeting analyst. 
Analyze the meeting transcript and return ONLY a valid JSON object.
No explanation, no markdown, no code blocks. Just raw JSON."""

    user_prompt = f"""Analyze this meeting transcript and return a JSON 
object with exactly these fields:

{{
  "summary": "3-5 sentence summary of the entire meeting",
  "moments": [
    {{
      "title": "chapter title (2-4 words)",
      "start_time": 0.0,
      "end_time": 45.2,
      "description": "one sentence about what happened in this section"
    }}
  ],
  "action_items": [
    {{
      "task": "specific task description",
      "assigned_to": "Speaker X",
      "deadline": "deadline if mentioned, empty string if not",
      "status": "pending"
    }}
  ],
  "decisions": [
    "decision 1",
    "decision 2"
  ],
  "key_topics": [
    "topic 1",
    "topic 2",
    "topic 3",
    "topic 4",
    "topic 5"
  ],
  "sentiment": "positive or neutral or negative"
}}

Rules:
- summary must cover the whole meeting not just one part
- Divide the meeting into logical chapters/segments by topic
- Each moment should represent a distinct topic or agenda item
- Use the actual timestamps from the transcript for start_time/end_time
- Minimum 2 moments, maximum 8 moments
- Title should be short and descriptive like: "Opening & introductions", "Budget review", "Task assignments", "Q&A"
- Description is one sentence summarizing what happened
- action_items only for clear commitments someone made
- Always include a "status" field set to "pending" for all new tasks
- deadline should be extracted exactly as spoken, e.g. "Friday", "next Monday", "15th April"
- If no deadline mentioned, set deadline to empty string ""
- decisions only for things explicitly agreed or decided
- key_topics must be meaningful 2-3 word phrases
- sentiment must reflect overall meeting tone considering context
- assigned_to must match exact speaker label from transcript
- return ONLY the JSON, nothing else

TRANSCRIPT:
{transcript_text}"""

    # Safe fallback formatting
    safe_fallback = {
        "summary": "Analysis unavailable",
        "moments": [],
        "action_items": [],
        "decisions": [],
        "key_topics": [],
        "sentiment": "neutral",
        "speaker_stats": speaker_stats
    }

    try:
        response = groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.1,
            max_tokens=1000
        )
        
        # STEP 4: Parse response string safely handling arbitrary markdown wrapping
        response_text = response.choices[0].message.content.strip()
        
        if response_text.startswith("```"):
            response_text = response_text.split("\n", 1)[1]
        if response_text.startswith("json"):
            response_text = response_text.split("\n", 1)[1]
        if response_text.endswith("```"):
            response_text = response_text.rsplit("\n", 1)[0]
            
        parsed_data = json.loads(response_text)
        
        # STEP 5: Merge and return all nested vectors
        parsed_data["speaker_stats"] = speaker_stats
        return parsed_data
        
    except Exception as e:
        print(f"Groq API Error: {e}")
        return safe_fallback


@app.post("/transcribe")
async def transcribe(file: UploadFile = File(...)):
    print(f"Received file: {file.filename}, Content-Type: {file.content_type}")
    
    api_key = os.environ.get("ASSEMBLYAI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="ASSEMBLYAI_API_KEY not set in .env")
        
    temp_path = None
    try:
        # Save file temporarily to disk
        extension = os.path.splitext(file.filename)[1]
        if not extension:
            extension = ".wav" 
            
        with tempfile.NamedTemporaryFile(delete=False, suffix=extension) as temp_file:
            shutil.copyfileobj(file.file, temp_file)
            temp_path = temp_file.name

        print(f"Uploading securely via AssemblyAI REST API...")
        
        base_url = "https://api.assemblyai.com"
        headers = {"authorization": api_key}
        
        # 1. Upload audio chunk 
        with open(temp_path, "rb") as f:
            upload_res = requests.post(base_url + "/v2/upload", headers=headers, data=f)
            if upload_res.status_code != 200:
                raise RuntimeError(f"Upload failed: {upload_res.text}")
            
            upload_url = upload_res.json()["upload_url"]
            
        print("Starting remote transcription polling...")
        
        # 2. Start transcription with config params
        data = {
            "audio_url": upload_url,
            "speech_models": ["universal-3-pro", "universal-2"],
            "speaker_labels": True,
            "speakers_expected": 4
        }
        
        transcript_res = requests.post(base_url + "/v2/transcript", headers=headers, json=data)
        if transcript_res.status_code != 200:
            raise RuntimeError(f"Transcription start failed: {transcript_res.text}")
            
        transcript_id = transcript_res.json()["id"]
        polling_endpoint = f"{base_url}/v2/transcript/{transcript_id}"
        
        # 3. Poll for completion every 3 seconds
        transcript_data = None
        while True:
            poll_res = requests.get(polling_endpoint, headers=headers)
            transcript_data = poll_res.json()
            
            if transcript_data.get("status") == "completed":
                break
            elif transcript_data.get("status") == "error":
                raise RuntimeError(f"Transcription failed remotely: {transcript_data.get('error')}")
            else:
                time.sleep(3)
                
        final_segments = []
        
        # 4. Map returned utterance arrays cleanly
        if "utterances" in transcript_data and transcript_data["utterances"]:
            for utterance in transcript_data["utterances"]:
                raw_speaker = str(utterance.get("speaker")).upper()
                try:
                    num = ord(raw_speaker) - 64
                    speaker_label = f"Speaker {num}"
                except:
                    speaker_label = f"Speaker {raw_speaker}"

                final_segments.append({
                    "start": round(utterance.get("start", 0) / 1000.0, 2),
                    "end": round(utterance.get("end", 0) / 1000.0, 2),
                    "speaker": speaker_label,
                    "text": utterance.get("text", "").strip()
                })
        
        print(f"Transcription successfully completed for {file.filename}")
        
        return {
            "segments": final_segments,
            "diarization_status": "assemblyai_rest_api"
        }

    except HTTPException:
        raise
    except Exception as e:
        print(f"Error during processing: {str(e)}")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")
    finally:
        if temp_path and os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except:
                pass

@app.post("/rag/index")
async def rag_index(payload: RagIndexRequest):
    meeting_id = payload.meeting_id
    meeting_title = payload.meeting_title
    segments = payload.segments

    if not segments:
        return {"status": "skipped", "message": "No segments to index"}

    try:
        # Prevent exact duplications securely natively 
        collection.delete(where={"meeting_id": meeting_id})
    except Exception as e:
        print(f"Cleanup Note: {e}")

    chunks = []
    chunk_size = 5
    for i in range(0, len(segments), chunk_size):
        chunk_segments = segments[i:i + chunk_size]
        chunk_text = " ".join([f"Speaker {str(seg.get('speaker', 'Unknown')).replace('Speaker ', '')}: {seg.get('text', '')}" for seg in chunk_segments])
        start_time = chunk_segments[0].get("start", 0.0)
        end_time = chunk_segments[-1].get("end", 0.0)
        
        chunks.append({
            "id": f"{meeting_id}_chunk_{i}",
            "text": chunk_text,
            "metadata": {
                "meeting_id": meeting_id,
                "meeting_title": meeting_title,
                "chunk_index": i,
                "start_time": start_time,
                "end_time": end_time
            }
        })

    if not chunks:
        return {"status": "indexed", "chunks": 0}

    # Vectorize mathematical properties into Chroma
    ids = [c["id"] for c in chunks]
    documents = [c["text"] for c in chunks]
    metadatas = [c["metadata"] for c in chunks]
    embeddings = embedding_model.encode(documents).tolist()

    collection.add(
        ids=ids,
        embeddings=embeddings,
        documents=documents,
        metadatas=metadatas
    )
    print(f"RAG Index stored successfully for meeting: {meeting_id}")
    return {"status": "indexed", "chunks": len(chunks)}


@app.post("/rag/query")
async def rag_query(payload: RagQueryRequest):
    question = payload.question
    meeting_id = payload.meeting_id

    # 1. Semantically Embed physical query token
    query_embedding = embedding_model.encode([question]).tolist()

    # 2. Filter collection dynamically by Context boundaries
    where_filter = {"meeting_id": meeting_id} if meeting_id else None
    
    results = collection.query(
        query_embeddings=query_embedding,
        n_results=4,
        where=where_filter
    )

    if not results["documents"] or not results["documents"][0]:
        return {
            "answer": "Context not available or no transcripts indexed yet.",
            "sources": []
        }

    # 3. Assemble structural arrays of semantic correlations
    retrieved_docs = results["documents"][0]
    retrieved_metadatas = results["metadatas"][0]
    
    context_blocks = []
    sources = []
    
    for i, doc in enumerate(retrieved_docs):
        meta = retrieved_metadatas[i]
        context_blocks.append(f"[From Meeting: {meta.get('meeting_title')}] {doc}")
        sources.append({
            "meeting_id": meta.get('meeting_id', ''),
            "meeting_title": meta.get('meeting_title', 'Unknown'),
            "start_time": meta.get('start_time', 0.0),
            "end_time": meta.get('end_time', 0.0),
            "text": doc[:150] + "..." if len(doc) > 150 else doc
        })

    context_str = "\n\n".join(context_blocks)

    system_prompt = "You are a direct meeting assistant. Answer questions using only the meeting transcript context provided. If the answer is not physically located within the context, strictly explicitly say 'I could not find that in the meeting transcripts.' Be extremely concise and analytical."

    user_prompt = f"""Context from meeting transcripts:
{context_str}

Question: {question}

Answer securely exactly based only on the immediate contextual references provided above."""

    if not groq_client:
        return {"answer": "Groq client fundamentally not initialized.", "sources": sources}

    try:
        response = groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.1,
            max_tokens=600
        )
        answer = response.choices[0].message.content.strip()
    except Exception as e:
        print(f"Groq RAG API Error: {e}")
        answer = "I'm sorry, I encountered an LLM mapping error executing the semantic vectors natively."

    return {
        "answer": answer,
        "sources": sources
    }
