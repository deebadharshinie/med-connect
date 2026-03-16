import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { usersAPI } from '../api';
import { FiUser, FiPhone, FiMail, FiMapPin, FiEdit2 } from 'react-icons/fi';

const Profile = () => {
  const { user, updateProfile } = useAuthStore();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({});

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const response = await usersAPI.getProfile();
      setProfile(response.data.profile);
      setFormData({
        firstName: response.data.profile.first_name || '',
        lastName: response.data.profile.last_name || '',
        dateOfBirth: response.data.profile.date_of_birth || '',
        gender: response.data.profile.gender || '',
        bloodType: response.data.profile.blood_type || '',
        phone: profile?.phone || user?.phone || ''
      });
    } catch (error) {
      console.error('Failed to load profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await updateProfile(formData);
    setEditing(false);
    loadProfile();
  };

  if (loading) {
    return <div className="text-center p-4"><div className="spinner"></div></div>;
  }

  return (
    <div className="profile-page">
      <h1>My Profile</h1>

      <div className="profile-header card">
        <div className="avatar avatar-xl">
          {profile?.first_name?.[0] || 'U'}
        </div>
        <div className="profile-info">
          <h2>{profile?.first_name} {profile?.last_name}</h2>
          <p className="text-muted">{user?.email}</p>
          <span className="badge badge-info">{user?.role}</span>
        </div>
        <button className="btn btn-outline" onClick={() => setEditing(!editing)}>
          <FiEdit2 /> {editing ? 'Cancel' : 'Edit'}
        </button>
      </div>

      {editing ? (
        <form onSubmit={handleSubmit} className="card mt-4">
          <h3>Edit Profile</h3>
          
          <div className="grid grid-2 gap-3">
            <div className="form-group">
              <label className="form-label">First Name</label>
              <input
                type="text"
                className="form-input"
                value={formData.firstName}
                onChange={(e) => setFormData({...formData, firstName: e.target.value})}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Last Name</label>
              <input
                type="text"
                className="form-input"
                value={formData.lastName}
                onChange={(e) => setFormData({...formData, lastName: e.target.value})}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Date of Birth</label>
            <input
              type="date"
              className="form-input"
              value={formData.dateOfBirth}
              onChange={(e) => setFormData({...formData, dateOfBirth: e.target.value})}
            />
          </div>

          <div className="grid grid-2 gap-3">
            <div className="form-group">
              <label className="form-label">Gender</label>
              <select
                className="form-input"
                value={formData.gender}
                onChange={(e) => setFormData({...formData, gender: e.target.value})}
              >
                <option value="">Select</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Blood Type</label>
              <select
                className="form-input"
                value={formData.bloodType}
                onChange={(e) => setFormData({...formData, bloodType: e.target.value})}
              >
                <option value="">Select</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-primary mt-3">Save Changes</button>
        </form>
      ) : (
        <div className="profile-details card mt-4">
          <h3>Personal Information</h3>
          
          <div className="detail-item">
            <FiUser className="detail-icon" />
            <div>
              <span className="detail-label">Full Name</span>
              <span className="detail-value">{profile?.first_name} {profile?.last_name}</span>
            </div>
          </div>

          <div className="detail-item">
            <FiMail className="detail-icon" />
            <div>
              <span className="detail-label">Email</span>
              <span className="detail-value">{user?.email}</span>
            </div>
          </div>

          <div className="detail-item">
            <FiPhone className="detail-icon" />
            <div>
              <span className="detail-label">Phone</span>
              <span className="detail-value">{user?.phone || 'Not set'}</span>
          </div>

            </div>
          <div className="detail-item">
            <FiMapPin className="detail-icon" />
            <div>
              <span className="detail-label">Blood Type</span>
              <span className="detail-value">{profile?.blood_type || 'Not set'}</span>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .profile-header {
          display: flex;
          align-items: center;
          gap: 1rem;
        }
        .profile-info { flex: 1; }
        .profile-info h2 { margin-bottom: 0.25rem; }
        .detail-item {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1rem 0;
          border-bottom: 1px solid var(--gray-100);
        }
        .detail-item:last-child { border-bottom: none; }
        .detail-icon {
          width: 40px; height: 40px;
          border-radius: 50%;
          background: var(--gray-100);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--gray-500);
        }
        .detail-label {
          display: block;
          font-size: 0.75rem;
          color: var(--gray-500);
          margin-bottom: 0.25rem;
        }
        .detail-value { font-weight: 500; }
      `}</style>
    </div>
  );
};

export default Profile;
