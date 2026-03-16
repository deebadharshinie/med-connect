import React, { useState, useEffect } from 'react';
import { resourcesAPI } from '../api';
import { FiMapPin, FiActivity, FiPhone, FiDroplet, FiNavigation } from 'react-icons/fi';

const Resources = () => {
  const [facilities, setFacilities] = useState([]);
  const [emergencyServices, setEmergencyServices] = useState(null);
  const [loading, setLoading] = useState(true);
  const [location, setLocation] = useState(null);
  const [activeTab, setActiveTab] = useState('facilities');

  useEffect(() => {
    getLocation();
  }, []);

  useEffect(() => {
    if (location) {
      loadResources();
    }
  }, [location]);

  const getLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.log('Location error:', error);
          // Use default location
          setLocation({ lat: 0, lng: 0 });
        }
      );
    }
  };

  const loadResources = async () => {
    setLoading(true);
    try {
      const [facilitiesRes, emergencyRes] = await Promise.all([
        resourcesAPI.getNearby({ lat: location.lat, lng: location.lng }),
        resourcesAPI.getEmergencyServices({ lat: location.lat, lng: location.lng })
      ]);
      setFacilities(facilitiesRes.data.facilities || []);
      setEmergencyServices(emergencyRes.data.emergencyServices);
    } catch (error) {
      console.error('Failed to load resources:', error);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'facilities', label: 'Nearby Facilities', icon: <FiActivity /> },
    { id: 'emergency', label: 'Emergency', icon: <FiPhone /> },
    { id: 'blood', label: 'Blood Banks', icon: <FiDroplet /> },
    { id: 'medicines', label: 'Medicines', icon: <FiMapPin /> }
  ];

  return (
    <div className="resources-page">
      <h1>Health Resources</h1>

      {/* Tabs */}
      <div className="tabs mb-4">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <div className="text-center p-4"><div className="spinner"></div></div>
      ) : (
        <>
          {activeTab === 'facilities' && (
            <div className="facilities-list">
              <h3>Nearby Healthcare Facilities</h3>
              {facilities.length > 0 ? (
                facilities.map((facility) => (
                  <div key={facility.id} className="facility-card card">
                    <div className="facility-icon">
                      <FiActivity />
                    </div>
                    <div className="facility-info">
                      <h4>{facility.name}</h4>
                      <p className="text-muted">{facility.type}</p>
                      <p className="text-sm text-muted">
                        {facility.distance?.toFixed(1)} km away
                      </p>
                    </div>
                    <button className="btn btn-outline btn-sm">
                      <FiNavigation /> Directions
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-muted">No facilities found nearby</p>
              )}
            </div>
          )}

          {activeTab === 'emergency' && emergencyServices && (
            <div className="emergency-section">
              <div className="emergency-card card">
                <h3>🚨 Emergency Services</h3>
                <div className="emergency-numbers">
                  <div className="emergency-item">
                    <span className="emergency-label">Ambulance</span>
                    <span className="emergency-number">{emergencyServices.ambulance.number}</span>
                  </div>
                  <div className="emergency-item">
                    <span className="emergency-label">Police</span>
                    <span className="emergency-number">{emergencyServices.police.number}</span>
                  </div>
                  <div className="emergency-item">
                    <span className="emergency-label">Fire</span>
                    <span className="emergency-number">{emergencyServices.fire.number}</span>
                  </div>
                </div>
                <button className="btn btn-danger btn-lg mt-4" style={{ width: '100%' }}>
                  Call Emergency Now
                </button>
              </div>

              <h3 className="mt-4">Nearest Emergency Facilities</h3>
              {emergencyServices.hospitals?.map((hospital) => (
                <div key={hospital.id} className="facility-card card">
                  <div className="facility-icon emergency">
                    <FiActivity />
                  </div>
                  <div className="facility-info">
                    <h4>{hospital.name}</h4>
                    <p className="text-muted">{hospital.distance?.toFixed(1)} km away</p>
                  </div>
                  <button className="btn btn-primary btn-sm">Call</button>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'blood' && (
            <div className="blood-banks">
              <h3>Blood Banks Nearby</h3>
              <p className="text-muted">Blood bank finder coming soon...</p>
            </div>
          )}

          {activeTab === 'medicines' && (
            <div className="medicines">
              <h3>Medicine Availability</h3>
              <div className="search-box mb-4">
                <input
                  type="text"
                  className="form-input"
                  placeholder="Search for medicines..."
                />
                <button className="btn btn-primary">Search</button>
              </div>
            </div>
          )}
        </>
      )}

      <style>{`
        .tabs {
          display: flex;
          gap: 0.5rem;
          overflow-x: auto;
          padding-bottom: 0.5rem;
        }
        .tab-btn {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.75rem 1rem;
          border: none;
          background: var(--gray-100);
          border-radius: var(--radius);
          cursor: pointer;
          white-space: nowrap;
          transition: var(--transition);
        }
        .tab-btn.active {
          background: var(--primary);
          color: white;
        }
        .facility-card {
          display: flex;
          align-items: center;
          gap: 1rem;
          margin-bottom: 0.75rem;
        }
        .facility-icon {
          width: 48px;
          height: 48px;
          border-radius: var(--radius);
          background: rgba(37, 99, 235, 0.1);
          color: var(--primary);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.25rem;
        }
        .facility-icon.emergency {
          background: rgba(239, 68, 68, 0.1);
          color: var(--danger);
        }
        .facility-info {
          flex: 1;
        }
        .facility-info h4 {
          margin-bottom: 0.25rem;
        }
        .emergency-card {
          background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
          color: white;
        }
        .emergency-card h3 {
          margin-bottom: 1.5rem;
        }
        .emergency-numbers {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }
        .emergency-item {
          display: flex;
          justify-content: space-between;
          padding: 0.75rem;
          background: rgba(255, 255, 255, 0.1);
          border-radius: var(--radius);
        }
        .emergency-number {
          font-size: 1.25rem;
          font-weight: 700;
        }
      `}</style>
    </div>
  );
};

export default Resources;
