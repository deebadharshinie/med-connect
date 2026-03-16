import React from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

const AuthLayout = () => {
  const { isAuthenticated } = useAuthStore();

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="auth-layout">
      <div className="auth-container">
        <div className="auth-header">
          <div className="logo">
            <span className="logo-icon">🏥</span>
            <span className="logo-text">MedConnect</span>
          </div>
          <p className="auth-subtitle">Accessible Healthcare for All</p>
        </div>
        
        <div className="auth-content">
          <Outlet />
        </div>
      </div>

      <style>{`
        .auth-layout {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%);
          padding: 1rem;
        }
        
        .auth-container {
          background: var(--white);
          border-radius: var(--radius-lg);
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
          padding: 2rem;
          width: 100%;
          max-width: 420px;
        }
        
        .auth-header {
          text-align: center;
          margin-bottom: 2rem;
        }
        
        .logo {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          font-weight: 700;
          font-size: 1.75rem;
          color: var(--primary);
          margin-bottom: 0.5rem;
        }
        
        .logo-icon {
          font-size: 2rem;
        }
        
        .auth-subtitle {
          color: var(--gray-500);
          font-size: 0.875rem;
        }
        
        .auth-content {
          margin-top: 1.5rem;
        }
      `}</style>
    </div>
  );
};

export default AuthLayout;
