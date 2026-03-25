const Meeting = require('../models/Meeting');
const fs = require('fs');
const axios = require('axios');
const FormData = require('form-data');
const path = require('path');

const processTranscription = async (meetingId, filePath) => {
  try {
    console.log(`Starting transcription for meeting ${meetingId}...`);
    const formData = new FormData();
    formData.append('file', fs.createReadStream(filePath));

    const response = await axios.post('http://127.0.0.1:8000/transcribe', formData, {
      headers: {
        ...formData.getHeaders()
      }
    });

    const meeting = await Meeting.findById(meetingId);
    if (!meeting) return;

    let updated = false;

    if (response.data && response.data.segments) {
      meeting.segments = response.data.segments;
      updated = true;
    } 
    
    if (response.data && response.data.transcript) {
      meeting.transcript = response.data.transcript;
      updated = true;
    }

    if (response.data && response.data.diarization_status) {
      meeting.diarization_status = response.data.diarization_status;
      updated = true;
    }

    if (updated) {
      await meeting.save();
      console.log(`Meeting ${meetingId} updated with transcript`);
      
      // Automatically trigger Step 4 Analysis
      try {
        console.log(`Triggering NLP Analysis for meeting ${meetingId}...`);
        const analysisRes = await axios.post('http://127.0.0.1:8000/analyze', {
          segments: meeting.segments
        });
        
        if (analysisRes.data) {
          meeting.summary = analysisRes.data.summary;
          meeting.moments = analysisRes.data.moments;
          meeting.action_items = analysisRes.data.action_items;
          meeting.decisions = analysisRes.data.decisions;
          meeting.key_topics = analysisRes.data.key_topics;
          meeting.sentiment = analysisRes.data.sentiment;
          meeting.speaker_stats = analysisRes.data.speaker_stats;
          
          await meeting.save();
          console.log(`Meeting ${meetingId} analysis completed and saved!`);
        }
      } catch (analysisErr) {
        console.error(`NLP Analysis failed for meeting ${meetingId}:`, analysisErr.message);
      }
      
      // Phase 5: Automatically securely push indexed chunks natively directly to Python ChromaDB Vector arrays
      try {
        console.log(`Pushing structured RAG Vectors for meeting ${meeting.title}...`);
        await axios.post('http://127.0.0.1:8000/rag/index', {
          meeting_id: meeting._id.toString(),
          meeting_title: meeting.title,
          segments: meeting.segments
        });
        console.log(`Meeting ${meetingId} cleanly indexed explicitly globally in RAG Memory`);
      } catch (ragErr) {
        console.error(`RAG Vector Initialization strictly failed for meeting ${meetingId}:`, ragErr.message);
      }
    }
  } catch (error) {
    console.error(`Transcription failed for meeting ${meetingId}:`, error.message);
  }
};

const createMeeting = async (req, res, next) => {
  try {
    const { title, description } = req.body;

    if (!req.file) {
      res.status(400);
      throw new Error('Please upload an audio/video file');
    }

    const meeting = await Meeting.create({
      title,
      description,
      createdBy: req.user._id,
      audioFileUrl: `/uploads/${req.file.filename}`,
    });

    res.status(201).json(meeting);

    // After responding to the client, initiate transcription in the background
    if (req.file && req.file.path) {
      processTranscription(meeting._id, req.file.path).catch(console.error);
    }

  } catch (error) {
    next(error);
  }
};

const getMeetings = async (req, res, next) => {
  try {
    const meetings = await Meeting.find({ createdBy: req.user._id }).sort({ createdAt: -1 });
    res.json(meetings);
  } catch (error) {
    next(error);
  }
};

const getMeetingById = async (req, res, next) => {
  try {
    const meeting = await Meeting.findById(req.params.id);

    if (meeting && meeting.createdBy.toString() === req.user._id.toString()) {
      res.json(meeting);
    } else {
      res.status(404);
      throw new Error('Meeting not found or authorized');
    }
  } catch (error) {
    next(error);
  }
};

const deleteMeeting = async (req, res, next) => {
  try {
    const meeting = await Meeting.findById(req.params.id);

    if (meeting && meeting.createdBy.toString() === req.user._id.toString()) {
      // Delete the file
      if (fs.existsSync(`.${meeting.audioFileUrl}`)) {
        fs.unlinkSync(`.${meeting.audioFileUrl}`);
      }
      
      await meeting.deleteOne();
      res.json({ message: 'Meeting removed' });
    } else {
      res.status(404);
      throw new Error('Meeting not found or authorized');
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Update a specific task status and deadline
// @route   PATCH /api/meetings/:id/tasks/:taskIndex
// @access  Private
const updateTaskStatus = async (req, res) => {
  try {
    const { id, taskIndex } = req.params;
    const { status, deadline } = req.body;

    const meeting = await Meeting.findById(id);

    if (!meeting) {
      return res.status(404).json({ message: 'Meeting not found' });
    }

    if (meeting.createdBy.toString() !== req.user._id.toString()) { // Changed from meeting.user to meeting.createdBy and req.user.id to req.user._id
      return res.status(401).json({ message: 'User not authorized' });
    }

    if (!meeting.action_items || !meeting.action_items[taskIndex]) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const task = meeting.action_items[taskIndex];

    if (status !== undefined) task.status = status;
    if (deadline !== undefined) task.deadline = deadline;

    // Use Mongoose's markModified for internal JS Array type mutations 
    meeting.markModified('action_items');
    
    const updatedMeeting = await meeting.save();
    res.status(200).json(updatedMeeting);
  } catch (error) {
    console.error(`Error updating task:`, error.message);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Chat with Meeting Memory Securely
// @route   POST /api/meetings/chat
// @access  Private
const chatWithMeeting = async (req, res) => {
  try {
    const { question, meetingId } = req.body;
    
    const response = await axios.post('http://127.0.0.1:8000/rag/query', {
      question,
      meeting_id: meetingId || null
    });

    res.status(200).json(response.data);
  } catch (error) {
    console.error(`Error querying Python RAG engine:`, error.message);
    res.status(500).json({ message: 'Server communication error with RAG semantic memory' });
  }
};

module.exports = {
  createMeeting,
  getMeetings,
  getMeetingById,
  deleteMeeting,
  updateTaskStatus,
  chatWithMeeting,
};
