import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { appointmentsAPI } from '../api';
import { FiCalendar, FiVideo, FiX } from 'react-icons/fi';
import { format } from 'date-fns';

const Appointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadAppointments();
  }, [filter]);

  const loadAppointments = async () => {
    setLoading(true);
    try {
      const params = filter !== 'all' ? { status: filter } : {};
      const response = await appointmentsAPI.getAll(params);
      setAppointments(response.data.appointments || []);
    } catch (error) {
      console.error('Failed to load appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return;
    
    try {
      await appointmentsAPI.cancel(id, 'Cancelled by user');
      loadAppointments();
    } catch (error) {
      alert('Failed to cancel appointment');
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      scheduled: { class: 'badge-info', label: 'Scheduled' },
      confirmed: { class: 'badge-success', label: 'Confirmed' },
      in_progress: { class: 'badge-warning', label: 'In Progress' },
      completed: { class: 'badge-success', label: 'Completed' },
      cancelled: { class: 'badge-danger', label: 'Cancelled' }
    };
    return badges[status] || { class: '', label: status };
  };

  return (
    <div className="appointments-page">
      <h1>My Appointments</h1>

      <div className="filters mb-4">
        {['all', 'scheduled', 'confirmed', 'completed', 'cancelled'].map((status) => (
          <button
            key={status}
            className={`filter-btn ${filter === status ? 'active' : ''}`}
            onClick={() => setFilter(status)}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center p-4"><div className="spinner"></div></div>
      ) : appointments.length > 0 ? (
        <div className="appointments-list">
          {appointments.map((apt) => {
            const status = getStatusBadge(apt.status);
            return (
              <div key={apt.id} className="appointment-card">
                <div className="appointment-date">
                  <span className="date-day">{format(new Date(apt.scheduled_at), 'd')}</span>
                  <span className="date-month">{format(new Date(apt.scheduled_at), 'MMM')}</span>
                </div>
                <div className="appointment-info">
                  <h4>Dr. {apt.provider_first_name} {apt.provider_last_name}</h4>
                  <p className="text-muted">{apt.provider_specialty}</p>
                  <div className="appointment-meta">
                    <span>{format(new Date(apt.scheduled_at), 'h:mm a')}</span>
                    <span>•</span>
                    <span className={`badge ${status.class}`}>{status.label}</span>
                    <span>•</span>
                    <span>{apt.appointment_type}</span>
                  </div>
                </div>
                <div className="appointment-actions">
                  {apt.appointment_type === 'video' && apt.status === 'confirmed' && (
                    <Link to={`/consultation/${apt.id}`} className="btn btn-primary btn-sm">
                      <FiVideo /> Join
                    </Link>
                  )}
                  {(apt.status === 'scheduled' || apt.status === 'confirmed') && (
                    <button 
                      className="btn btn-outline btn-sm"
                      onClick={() => handleCancel(apt.id)}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <FiCalendar className="empty-state-icon" />
          <p>No appointments found</p>
          <Link to="/providers" className="btn btn-primary mt-3">Book an Appointment</Link>
        </div>
      )}

      <style>{`
        .filters {
          display: flex;
          gap: 0.5rem;
          flex-wrap: wrap;
        }
        .filter-btn {
          padding: 0.5rem 1rem;
          border: 1px solid var(--gray-300);
          border-radius: 9999px;
          background: var(--white);
          cursor: pointer;
          transition: var(--transition);
        }
        .filter-btn.active {
          background: var(--primary);
          color: white;
          border-color: var(--primary);
        }
        .appointment-card {
          display: flex;
          gap: 1rem;
          padding: 1rem;
          background: var(--white);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow);
          margin-bottom: 0.75rem;
        }
        .appointment-date {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-width: 60px;
          padding: 0.5rem;
          background: var(--primary);
          color: white;
          border-radius: var(--radius);
        }
        .date-day {
          font-size: 1.5rem;
          font-weight: 700;
        }
        .date-month {
          font-size: 0.75rem;
          text-transform: uppercase;
        }
        .appointment-info {
          flex: 1;
        }
        .appointment-info h4 {
          margin-bottom: 0.25rem;
        }
        .appointment-meta {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin-top: 0.5rem;
          font-size: 0.875rem;
        }
        .appointment-actions {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }
      `}</style>
    </div>
  );
};

export default Appointments;
