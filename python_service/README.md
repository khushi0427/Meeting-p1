# Meeting AI - Transcription & Diarization Service

This Python FastAPI microservice processes audio files by performing transcription using `openai-whisper` and speaker diarization using `pyannote.audio`. It correctly identifies multiple speakers line-by-line and maps them accurately with timestamps.

## Prerequisites

- Python 3.8+
- [FFmpeg](https://ffmpeg.org/download.html) (If you used the auto-installer string during Phase 2, this is already completed).
- A Hugging Face account and access token (Required by Pyannote).

## Hugging Face Authentication (Critical)
Pyannote relies heavily on two specific gated models. You must agree to their user conditions to run them:

1. Create a Free Account on [huggingface.co](https://huggingface.co/)
2. Accept the user conditions on BOTH of these repositories to gain access:
   - [pyannote/segmentation-3.0](https://huggingface.co/pyannote/segmentation-3.0)
   - [pyannote/speaker-diarization-3.1](https://huggingface.co/pyannote/speaker-diarization-3.1)
3. Generate an Access Token under your [Hugging Face Settings](https://huggingface.co/settings/tokens) (must be a Read token).
4. **Before running the server, set your Environment Variable:**

### Windows PowerShell
```powershell
$env:HUGGINGFACE_ACCESS_TOKEN="hf_your_token_here"
```

### macOS/Linux
```bash
export HUGGINGFACE_ACCESS_TOKEN="hf_your_token_here"
```

## Setup Instructions

1. **Navigate to the python_service directory**:
   ```bash
   cd python_service
   ```

2. **Install the required packages**:
   ```bash
   pip install -r requirements.txt
   ```
   *(This also installs `pyannote.audio` and `torchaudio`.)*

## Running the Service

Start the FastAPI server on `localhost:8000`:
```bash
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

## Endpoint Details

**POST /transcribe**
- **Content-Type**: `multipart/form-data`
- **Body**: `file` (audio or video format)
- **Response**:
  ```json
  {
    "segments": [
      {
        "start": 0.0,
        "end": 5.2,
        "speaker": "Speaker 1",
        "text": "Hello, everyone."
      },
      {
        "start": 5.5,
        "end": 8.1,
        "speaker": "Speaker 2",
        "text": "Hi, how are you?"
      }
    ]
  }
  ```
