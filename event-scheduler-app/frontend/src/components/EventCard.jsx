import { Link } from 'react-router-dom';
import { format } from 'date-fns';

const EventCard = ({ event, onComplete, onCancel, onDelete }) => {
  const getStatusColor = (status) => {
    switch (status) {
      case 'upcoming':
        return 'bg-blue-100 text-blue-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case 'meeting':
        return 'bg-purple-100 text-purple-800';
      case 'personal':
        return 'bg-yellow-100 text-yellow-800';
      case 'work':
        return 'bg-red-100 text-red-800';
      case 'reminder':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const eventDate = new Date(event.date);
  const isPast = eventDate < new Date() && event.status === 'upcoming';

  return (
    <div
      className={`bg-white rounded-lg shadow-md p-4 border-l-4 ${
        isPast ? 'border-gray-400' : ''
      }`}
      style={{ borderLeftColor: event.color || '#3B82F6' }}
    >
      <div className="flex justify-between items-start mb-2">
        <h3 className="text-lg font-semibold text-gray-900">{event.title}</h3>
        <div className="flex gap-2">
          <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(event.status)}`}>
            {event.status}
          </span>
          <span className={`px-2 py-1 text-xs rounded-full ${getTypeColor(event.eventType)}`}>
            {event.eventType}
          </span>
        </div>
      </div>

      {event.description && (
        <p className="text-gray-600 text-sm mb-3 line-clamp-2">
          {event.description}
        </p>
      )}

      <div className="space-y-1 text-sm text-gray-500">
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <span>{format(eventDate, 'MMMM d, yyyy')}</span>
        </div>
        
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{event.startTime} - {event.endTime}</span>
        </div>

        {event.location && (
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span>{event.location}</span>
          </div>
        )}
      </div>

      {event.status === 'upcoming' && (
        <div className="flex gap-2 mt-4">
          <Link
            to={`/events/${event._id}/edit`}
            className="flex-1 text-center px-3 py-2 text-sm bg-primary-600 text-white rounded-md hover:bg-primary-700"
          >
            Edit
          </Link>
          <button
            onClick={() => onComplete(event._id)}
            className="flex-1 px-3 py-2 text-sm bg-green-600 text-white rounded-md hover:bg-green-700"
          >
            Complete
          </button>
          <button
            onClick={() => onCancel(event._id)}
            className="flex-1 px-3 py-2 text-sm bg-red-600 text-white rounded-md hover:bg-red-700"
          >
            Cancel
          </button>
        </div>
      )}

      <button
        onClick={() => onDelete(event._id)}
        className="w-full mt-2 px-3 py-2 text-sm text-red-600 border border-red-600 rounded-md hover:bg-red-50"
      >
        Delete
      </button>
    </div>
  );
};

export default EventCard;
