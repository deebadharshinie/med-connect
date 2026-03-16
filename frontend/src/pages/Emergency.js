import React, { useState, useEffect } from 'react';
import { usersAPI } from '../api';
import { FiPhone, FiAlertTriangle, FiMapPin, FiUser } from 'react-icons/fi';

const Emergency = () => {
  const [emergencyContacts, setEmergencyContacts] = useState([]);
  const [userInfo, setUserInfo] = useState(null);

  useEffect(() => {
    loadEmergencyData();
  }, []);

  const loadEmergencyData = async () => {
    try {
      const [profileRes, contactsRes] = await Promise.all([
        usersAPI.getProfile(),
        usersAPI.getEmergencyContacts()
      ]);
      setUserInfo(profileRes.data.profile);
      setEmergencyContacts(contactsRes.data.contacts || []);
    } catch (error) {
      console.error('Failed to load emergency data:', error);
    }
  };

  const callEmergency = (number) => {
    window.location.href = `tel:${number}`;
  };

  return (
    <div className="emergency-page">
      <div className="emergency-header">
        <h1>🚨 Emergency</h1>
        <p>Quick access to emergency services and your medical information</p>
      </div>

      {/* Emergency Numbers */}
      <div className="emergency-numbers card">
        <h3>Emergency Services</h3>
        <div className="emergency-buttons">
          <button 
            className="emergency-btn-lg danger"
            onClick={() => callEmergency('911')}
          >
            <FiPhone /> Call 911
          </button>
          <button 
            className="emergency-btn-lg warning"
            onClick={() => callEmergency('911')}
          >
            <FiAlertTriangle /> Ambulance
          </button>
        </div>
      </div>

      {/* Quick Info */}
      <div className="medical-info card mt-4">
        <h3>Medical Information</h3>
        {userInfo && (
          <div className="info-grid">
            <div className="info-item">
              <span className="info-label">Name</span>
              <span className="info-value">
                {userInfo.first_name} {userInfo.last_name}
              </span>
            </div>
            <div className="info-item">
              <span className="info-label">Blood Type</span>
              <span className="info-value">{userInfo.blood_type || 'Unknown'}</span>
            </div>
          </div>
        )}
      </div>

      {/* Emergency Contacts */}
      <div className="contacts-section card mt-4">
        <h3>Emergency Contacts</h3>
        {emergencyContacts.length > 0 ? (
          <div className="contacts-list">
            {emergencyContacts.map((contact) => (
              <div key={contact.id} className="contact-item">
                <div className="contact-icon">
                  <FiUser />
                </div>
                <div className="contact-info">
                  <h4>{contact.name}</h4>
                  <p className="text-muted">{contact.relationship}</p>
                </div>
                <button 
                  className="btn btn-primary btn-sm"
                  onClick={() => callEmergency(contact.phone)}
                >
                  <FiPhone /> Call
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted">No emergency contacts added</p>
        )}
      </div>

      <style>{`
        .emergency-page { max-width: 600px; margin: 0 auto; }
        .emergency-header { text-align: center; margin-bottom: 2rem; }
        .emergency-header h1 { font-size: 2.5rem; margin-bottom: 0.5rem; }
        .emergency-numbers {
          background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
          color: white;
        }
        .emergency-numbers h3 { margin-bottom: 1rem; }
        .emergency-buttons { display: flex; flex-direction: column; gap: 0.75rem; }
        .emergency-btn-lg {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.75rem;
          padding: 1.25rem;
          border: none;
          border-radius: var(--radius-lg);
          font-size: 1.25rem;
          font-weight: 700;
          cursor: pointer;
        }
        .emergency-btn-lg.danger { background: white; color: #ef4444; }
        .emergency-btn-lg.warning { background: rgba(255,255,255,0.2); color: white; }
        .medical-info h3, .contacts-section h3 { margin-bottom: 1rem; }
        .info-grid { display: grid; gap: 1rem; }
        .info-item {
          display: flex;
          justify-content: space-between;
          padding: 0.75rem;
          background: var(--gray-50);
          border-radius: var(--radius);
        }
        .info-label { color: var(--gray-500); }
        .info-value { font-weight: 600; }
        .contacts-list { display: flex; flex-direction: column; gap: 0.75rem; }
        .contact-item {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 0.75rem;
          background: var(--gray-50);
          border-radius: var(--radius);
        }
        .contact-icon {
          width: 40px; height: 40px;
          border-radius: 50%;
          background: var(--primary);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .contact-info { flex: 1; }
        .contact-info h4 { margin-bottom: 0.125rem; }
      `}</style>
    </div>
  );
};

export default Emergency;
