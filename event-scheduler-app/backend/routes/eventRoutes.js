const express = require('express');
const router = express.Router();
const {
  createEvent,
  getEvents,
  getEvent,
  updateEvent,
  deleteEvent,
  getUpcomingEvents,
  getEventStats,
  completeEvent,
  cancelEvent,
} = require('../controllers/eventController');
const { protect } = require('../middleware/authMiddleware');

// All routes require authentication
router.use(protect);

// CRUD routes
router.route('/')
  .post(createEvent)
  .get(getEvents);

router.route('/stats')
  .get(getEventStats);

router.route('/upcoming')
  .get(getUpcomingEvents);

router.route('/:id')
  .get(getEvent)
  .put(updateEvent)
  .delete(deleteEvent);

router.route('/:id/complete')
  .put(completeEvent);

router.route('/:id/cancel')
  .put(cancelEvent);

module.exports = router;
