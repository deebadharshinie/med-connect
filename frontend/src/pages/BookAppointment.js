import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { providersAPI, appointmentsAPI } from '../api';
import { format, addDays } from 'date-fns';

const BookAppointment = () => {
  const { providerId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const [provider, setProvider] = useState(null);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [appointmentType, setAppointmentType] = useState(searchParams.get('type') || 'video');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadProvider();
    loadAvailability();
  }, [providerId, selectedDate]);

  const loadProvider = async () => {
    try {
      const response = await providersAPI.getById(providerId);
      setProvider(response.data.provider);
    } catch (error) {
      console.error('Failed to load provider:', error);
    }
  };

  const loadAvailability = async () => {
    if (!selectedDate) return;
    setLoading(true);
    try {
      const response = await providersAPI.getAvailability(providerId, selectedDate);
      setSlots(response.data.slots || []);
    } catch (error) {
      console.error('Failed to load availability:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSlot) {
      alert('Please select a time slot');
      return;
    }

    setSubmitting(true);
    try {
      const response = await appointmentsAPI.create({
        providerId,
        appointmentType,
        scheduledAt: selectedSlot,
        reason
      });
      navigate('/appointments');
    } catch (error) {
      alert('Failed to book appointment');
    } finally {
      setSubmitting(false);
    }
  };

  const dateOptions = [...Array(7)].map((_, i) => {
    const date = addDays(new Date(), i + 1);
    return {
      value: format(date, 'yyyy-MM-dd'),
      label: format(date, 'EEE, MMM d')
    };
  });

  return (
    <div className="book-appointment">
      <h1>Book Appointment</h1>
      
      {provider && (
        <div className="provider-summary card mb-4">
          <div className="avatar">
            {provider.first_name?.[0] || 'D'}
          </div>
          <div>
            <h3>Dr. {provider.first_name} {provider.last_name}</h3>
            <p className="text-muted">{provider.specialty}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Appointment Type</label>
          <select 
            className="form-input"
            value={appointmentType}
            onChange={(e) => setAppointmentType(e.target.value)}
          >
            <option value="video">Video Consultation</option>
            <option value="audio">Audio Consultation</option>
            <option value="chat">Text Chat</option>
            <option value="in_person">In-Person Visit</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Select Date</label>
          <div className="date-options">
            {dateOptions.map((date) => (
              <button
                key={date.value}
                type="button"
                className={`date-option ${selectedDate === date.value ? 'selected' : ''}`}
                onClick={() => {
                  setSelectedDate(date.value);
                  setSelectedSlot(null);
                }}
              >
                {date.label}
              </button>
            ))}
          </div>
        </div>

        {selectedDate && (
          <div className="form-group">
            <label className="form-label">Select Time</label>
            {loading ? (
              <div className="text-center p-4"><div className="spinner"></div></div>
            ) : slots.length > 0 ? (
              <div className="time-slots">
                {slots.map((slot) => (
                  <button
                    key={slot.start}
                    type="button"
                    className={`time-slot ${selectedSlot === slot.start ? 'selected' : ''}`}
                    onClick={() => setSelectedSlot(slot.start)}
                  >
                    {format(new Date(slot.start), 'h:mm a')}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-muted">No available slots for this date</p>
            )}
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Reason for Visit (optional)</label>
          <textarea
            className="form-input"
            rows={3}
            placeholder="Describe your symptoms or reason for the appointment..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>

        <button 
          type="submit" 
          className="btn btn-primary btn-lg" 
          style={{ width: '100%' }}
          disabled={!selectedSlot || submitting}
        >
          {submitting ? 'Booking...' : 'Confirm Appointment'}
        </button>
      </form>

      <style>{`
        .provider-summary {
          display: flex;
          align-items: center;
          gap: 1rem;
        }
        .date-options {
          display: flex;
          gap: 0.5rem;
          flex-wrap: wrap;
        }
        .date-option {
          padding: 0.5rem 1rem;
          border: 1px solid var(--gray-300);
          border-radius: var(--radius);
          background: var(--white);
          cursor: pointer;
          transition: var(--transition);
        }
        .date-option.selected {
          background: var(--primary);
          color: white;
          border-color: var(--primary);
        }
        .time-slots {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 0.5rem;
        }
        .time-slot {
          padding: 0.75rem;
          border: 1px solid var(--gray-300);
          border-radius: var(--radius);
          background: var(--white);
          cursor: pointer;
          transition: var(--transition);
        }
        .time-slot.selected {
          background: var(--primary);
          color: white;
          border-color: var(--primary);
        }
      `}</style>
    </div>
  );
};

export default BookAppointment;
