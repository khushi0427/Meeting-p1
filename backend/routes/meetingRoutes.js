const express = require('express');
const router = express.Router();
const {
  createMeeting,
  getMeetings,
  getMeetingById,
  deleteMeeting,
  updateTaskStatus,
  chatWithMeeting,
} = require('../controllers/meetingController');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

router.route('/')
  .post(protect, upload.single('audio'), createMeeting)
  .get(protect, getMeetings);

router.route('/chat')
  .post(protect, chatWithMeeting);

router.route('/:id')
  .get(protect, getMeetingById)
  .delete(protect, deleteMeeting);

router.route('/:id/tasks/:taskIndex')
  .patch(protect, updateTaskStatus);

module.exports = router;
