import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { 
  FiHome, FiUsers, FiCalendar, FiFileText, 
  FiMapPin, FiSettings, FiLogOut, FiBell, FiMenu 
} from 'react-icons/fi';

const MainLayout = () => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/', icon: <FiHome />, label: 'Home' },
    { path: '/providers', icon: <FiUsers />, label: 'Providers' },
    { path: '/appointments', icon: <FiCalendar />, label: 'Appointments' },
    { path: '/records', icon: <FiFileText />, label: 'Records' },
    { path: '/resources', icon: <FiMapPin />, label: 'Resources' },
  ];

  return (
    <div className="app-layout">
      {/* Header */}
      <header className="main-header">
        <div className="header-left">
          <div className="logo">
            <span className="logo-icon">🏥</span>
            <span className="logo-text">MedConnect</span>
          </div>
        </div>
        <div className="header-right">
          <button className="btn-icon notification-btn">
            <FiBell />
            <span className="notification-badge">3</span>
          </button>
          <div className="user-menu">
            <div className="avatar">
              {user?.profile?.firstName?.[0] || user?.email?.[0]?.toUpperCase() || 'U'}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content">
        <Outlet />
      </main>

      {/* Emergency Button */}
      <button className="emergency-btn" onClick={() => navigate('/emergency')}>
        ⚠️
      </button>

      {/* Bottom Navigation */}
      <nav className="bottom-nav">
        {navItems.map((item) => (
          <NavLink 
            key={item.path} 
            to={item.path} 
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <span className="nav-item-icon">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <style>{`
        .app-layout {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }
        
        .main-header {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          height: 64px;
          background: var(--white);
          border-bottom: 1px solid var(--gray-200);
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 1rem;
          z-index: 100;
        }
        
        .header-left {
          display: flex;
          align-items: center;
        }
        
        .logo {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-weight: 700;
          font-size: 1.25rem;
          color: var(--primary);
        }
        
        .logo-icon {
          font-size: 1.5rem;
        }
        
        .header-right {
          display: flex;
          align-items: center;
          gap: 1rem;
        }
        
        .notification-btn {
          position: relative;
          background: none;
          border: none;
          font-size: 1.25rem;
          color: var(--gray-600);
          cursor: pointer;
          padding: 0.5rem;
        }
        
        .notification-badge {
          position: absolute;
          top: 0;
          right: 0;
          background: var(--danger);
          color: white;
          font-size: 0.625rem;
          padding: 0.125rem 0.375rem;
          border-radius: 9999px;
        }
        
        .main-content {
          flex: 1;
          padding: 80px 1rem 100px;
          max-width: 1200px;
          margin: 0 auto;
          width: 100%;
        }
      `}</style>
    </div>
  );
};

export default MainLayout;
