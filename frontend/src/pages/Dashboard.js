import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { appointmentsAPI } from '../api';
import { FiCalendar, FiUsers, FiFileText, FiMapPin, FiVideo, FiMessageSquare, FiActivity } from 'react-icons/fi';
import { format } from 'date-fns';

const Dashboard = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAppointments();
  }, []);

  const loadAppointments = async () => {
    try {
      const response = await appointmentsAPI.getAll({ status: 'scheduled' });
      setAppointments(response.data.appointments?.slice(0, 3) || []);
    } catch (error) {
      console.error('Failed to load appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    { icon: <FiVideo />, label: 'Video Consult', path: '/providers', color: '#2563eb' },
    { icon: <FiCalendar />, label: 'Book Visit', path: '/providers', color: '#10b981' },
    { icon: <FiFileText />, label: 'Records', path: '/records', color: '#f59e0b' },
    { icon: <FiMapPin />, label: 'Resources', path: '/resources', color: '#8b5cf6' },
  ];

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <div className="dashboard">
      {/* Welcome Section */}
      <div className="welcome-section">
        <div>
          <h1>{greeting()}, {user?.profile?.firstName || user?.email?.split('@')[0] || 'User'}!</h1>
          <p className="text-muted">How can we help you today?</p>
        </div>
        <div className="avatar avatar-lg">
          {user?.profile?.firstName?.[0] || user?.email?.[0]?.toUpperCase() || 'U'}
        </div>
      </div>

      {/* Quick Actions */}
      <section className="section">
        <h3 className="section-title">Quick Actions</h3>
        <div className="quick-actions">
          {quickActions.map((action, index) => (
            <Link key={index} to={action.path} className="quick-action">
              <div className="quick-action-icon" style={{ background: `${action.color}15`, color: action.color }}>
                {action.icon}
              </div>
              <span className="quick-action-label">{action.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Upcoming Appointments */}
      <section className="section">
        <div className="section-header">
          <h3 className="section-title">Upcoming Appointments</h3>
          <Link to="/appointments" className="text-primary text-sm">View All</Link>
        </div>
        
        {loading ? (
          <div className="text-center p-4">
            <div className="spinner"></div>
          </div>
        ) : appointments.length > 0 ? (
          <div className="appointments-list">
            {appointments.map((apt) => (
              <div key={apt.id} className="appointment-card" onClick={() => navigate(`/appointments/${apt.id}`)}>
                <div className="appointment-info">
                  <h4>Dr. {apt.provider_last_name || 'Provider'}</h4>
                  <div className="appointment-meta">
                    <span>{format(new Date(apt.scheduled_at), 'MMM d, yyyy')}</span>
                    <span>•</span>
                    <span>{format(new Date(apt.scheduled_at), 'h:mm a')}</span>
                    <span>•</span>
                    <span className="badge badge-info">{apt.appointment_type}</span>
                  </div>
                </div>
                <div className="appointment-actions">
                  {apt.appointment_type === 'video' && (
                    <button className="btn btn-primary btn-sm">
                      <FiVideo /> Join
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <FiCalendar className="empty-state-icon" />
            <p>No upcoming appointments</p>
            <Link to="/providers" className="btn btn-outline btn-sm mt-3">
              Book an Appointment
            </Link>
          </div>
        )}
      </section>

      {/* Health Tips */}
      <section className="section">
        <h3 className="section-title">Health Tip of the Day</h3>
        <div className="health-tip-card">
          <div className="tip-icon">
            <FiActivity />
          </div>
          <div className="tip-content">
            <h4>Stay Hydrated</h4>
            <p>Drink at least 8 glasses of water daily for optimal health.</p>
          </div>
        </div>
      </section>

      <style>{`
        .dashboard {
          padding-bottom: 2rem;
        }
        .welcome-section {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 2rem;
        }
        .section {
          margin-bottom: 2rem;
        }
        .section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
        }
        .section-title {
          margin-bottom: 1rem;
          color: var(--gray-800);
        }
        .appointments-list {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }
        .health-tip-card {
          display: flex;
          gap: 1rem;
          padding: 1.25rem;
          background: linear-gradient(135deg, #2563eb15 0%, #10b98115 100%);
          border-radius: var(--radius-lg);
          border: 1px solid rgba(37, 99, 235, 0.1);
        }
        .tip-icon {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: var(--primary);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.25rem;
          flex-shrink: 0;
        }
        .tip-content h4 {
          margin-bottom: 0.25rem;
          color: var(--gray-900);
        }
        .tip-content p {
          color: var(--gray-600);
          font-size: 0.875rem;
        }
      `}</style>
    </div>
  );
};

export default Dashboard;
