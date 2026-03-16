const cron = require('node-cron');
const Event = require('../models/Event');
const User = require('../models/User');

// Store active jobs
const scheduledJobs = new Map();

// Initialize scheduler
const initScheduler = () => {
  // Run every 10 minutes to check for upcoming events
  cron.schedule('*/10 * * * *', async () => {
    await checkUpcomingEvents();
  });
  
  console.log('Scheduler initialized - checking for reminders every 10 minutes');
};

// Check for upcoming events and send reminders
const checkUpcomingEvents = async () => {
  try {
    const now = new Date();
    
    // Find events that need reminders (not sent yet, upcoming, not cancelled)
    const events = await Event.find({
      status: 'upcoming',
      reminderSent: false,
    }).populate('user', 'name email phone');

    for (const event of events) {
      const eventDateTime = new Date(event.date);
      const [hours, minutes] = event.startTime.split(':').map(Number);
      eventDateTime.setHours(hours, minutes, 0, 0);
      
      // Calculate reminder time
      const reminderTime = new Date(eventDateTime);
      reminderTime.setMinutes(reminderTime.getMinutes() - event.reminder);
      
      // Check if it's time to send reminder
      if (now >= reminderTime && now < eventDateTime) {
        await sendReminder(event);
        
        // Mark reminder as sent
        event.reminderSent = true;
        await event.save();
      }
    }
  } catch (error) {
    console.error('Error checking upcoming events:', error);
  }
};

// Send reminder notification
const sendReminder = async (event) => {
  try {
    const user = event.user;
    
    // Console log for demonstration (in production, use email/SMS/push notifications)
    console.log(`
    ========================================
    📅 EVENT REMINDER
    ========================================
    User: ${user.name} (${user.email})
    Event: ${event.title}
    Date: ${new Date(event.date).toLocaleDateString()}
    Time: ${event.startTime} - ${event.endTime}
    Location: ${event.location || 'Not specified'}
    Type: ${event.eventType}
    ========================================
    `);
    
    // In production, integrate with:
    // - Nodemailer for email notifications
    // - Twilio for SMS notifications
    // - Firebase for push notifications
    
    return true;
  } catch (error) {
    console.error('Error sending reminder:', error);
    return false;
  }
};

// Update event statuses automatically
const updateEventStatuses = async () => {
  try {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    
    // Mark past events as completed
    await Event.updateMany(
      {
        status: 'upcoming',
        date: { $lt: now },
      },
      { status: 'completed' }
    );
    
    console.log('Event statuses updated successfully');
  } catch (error) {
    console.error('Error updating event statuses:', error);
  }
};

// Schedule a one-time reminder for a specific event
const scheduleEventReminder = (eventId, reminderTime, callback) => {
  // Create a unique job ID
  const jobId = `event_${eventId}`;
  
  // If job already exists, cancel it
  if (scheduledJobs.has(jobId)) {
    scheduledJobs.get(jobId).stop();
  }
  
  // Calculate delay until reminder
  const now = new Date();
  const delay = reminderTime.getTime() - now.getTime();
  
  if (delay > 0) {
    const timeout = setTimeout(async () => {
      await callback();
      scheduledJobs.delete(jobId);
    }, delay);
    
    scheduledJobs.set(jobId, { stop: () => clearTimeout(timeout) });
  }
};

// Cancel a scheduled reminder
const cancelEventReminder = (eventId) => {
  const jobId = `event_${eventId}`;
  if (scheduledJobs.has(jobId)) {
    scheduledJobs.get(jobId).stop();
    scheduledJobs.delete(jobId);
  }
};

module.exports = {
  initScheduler,
  checkUpcomingEvents,
  sendReminder,
  scheduleEventReminder,
  cancelEventReminder,
  updateEventStatuses,
};
