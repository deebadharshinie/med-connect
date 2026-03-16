import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { FiSettings, FiBell, FiLock, FiGlobe, FiHelpCircle, FiLogOut } from 'react-icons/fi';

const Settings = () => {
  const { logout, user } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      logout();
      navigate('/login');
    }
  };

  const settingsSections = [
    {
      title: 'Account',
      items: [
        { icon: <FiBell />, label: 'Notifications', description: 'Manage notification preferences' },
        { icon: <FiLock />, label: 'Security', description: 'Password and 2FA settings' },
        { icon: <FiGlobe />, label: 'Language', description: 'Select your preferred language' }
      ]
    },
    {
      title: 'Support',
      items: [
        { icon: <FiHelpCircle />, label: 'Help & FAQ', description: 'Get help with using MedConnect' },
        { icon: <FiSettings />, label: 'App Settings', description: 'App preferences and data usage' }
      ]
    }
  ];

  return (
    <div className="settings-page">
      <h1>Settings</h1>

      {settingsSections.map((section, index) => (
        <div key={index} className="settings-section card">
          <h3>{section.title}</h3>
          <div className="settings-list">
            {section.items.map((item, i) => (
              <div key={i} className="settings-item">
                <div className="settings-icon">{item.icon}</div>
                <div className="settings-info">
                  <h4>{item.label}</h4>
                  <p className="text-muted text-sm">{item.description}</p>
                </div>
                <span className="chevron">›</span>
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="settings-section card">
        <h3>Account</h3>
        <button className="logout-btn" onClick={handleLogout}>
          <FiLogOut /> Logout
        </button>
      </div>

      <div className="app-info text-center mt-4">
        <p className="text-muted text-sm">MedConnect v1.0.0</p>
        <p className="text-muted text-sm">© 2024 MedConnect. All rights reserved.</p>
      </div>

      <style>{`
        .settings-section {
          margin-bottom: 1rem;
        }
        .settings-section h3 {
          margin-bottom: 1rem;
          color: var(--gray-600);
          font-size: 0.875rem;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
                 display: flex .settings-list {
;
          flex-direction: column;
        }
        .settings-item {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1rem 0;
          border-bottom: 1px solid var(--gray-100);
          cursor: pointer;
          transition: var(--transition);
        }
        .settings-item:last-child { border-bottom: none; }
        .settings-item:hover { background: var(--gray-50); margin: 0 -1rem; padding-left: 1rem; padding-right: 1rem; }
        .settings-icon {
          width: 40px; height: 40px;
          border-radius: var(--radius);
          background: var(--gray-100);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--gray-600);
        }
        .settings-info { flex: 1; }
        .settings-info h4 { margin-bottom: 0.125rem; }
        .chevron {
          color: var(--gray-400);
          font-size: 1.5rem;
        }
        .logout-btn {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          width: 100%;
          padding: 1rem;
          background: none;
          border: none;
          color: var(--danger);
          font-size: 1rem;
          cursor: pointer;
          text-align: left;
          border-radius: var(--radius);
          transition: var(--transition);
        }
        .logout-btn:hover { background: rgba(239, 68, 68, 0.1); }
        .app-info { padding: 1rem; }
      `}</style>
    </div>
  );
};

export default Settings;
