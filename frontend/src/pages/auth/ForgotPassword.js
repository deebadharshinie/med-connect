import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { authAPI } from '../../api';

const ForgotPassword = () => {
  const [formData, setFormData] = useState({
    email: ''
  });
  const [status, setStatus] = useState({
    loading: false,
    success: null,
    error: null
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (status.error) setStatus({ ...status, error: null });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ loading: true, success: null, error: null });

    try {
      await authAPI.forgotPassword(formData);
      setStatus({
        loading: false,
        success: 'Password reset instructions have been sent to your email.',
        error: null
      });
      setFormData({ email: '' });
    } catch (err) {
      setStatus({
        loading: false,
        success: null,
        error: err.response?.data?.message || 'Failed to send reset instructions. Please try again.'
      });
    }
  };
  return (
    <div>
      <h2 className="text-center mb-4">Reset Password</h2>
      <p className="text-muted text-center mb-4">
        Enter your email or phone number and we'll send you instructions to reset your password.
      </p>
      
      {status.success && (
        <div className="alert alert-success mb-4">
          {status.success}
        </div>
      )}

      {status.error && (
        <div className="alert alert-danger mb-4">
          {status.error}
        </div>
      )}
      
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Email or Phone</label>
          <input
            type="email"
            name="email"
            className="form-input"
            placeholder="Enter your email or phone"
            value={formData.email}
            onChange={handleChange}
            required
          />
        </div>

        <button 
          type="submit" 
          className="btn btn-primary btn-lg" 
          style={{ width: '100%' }}
          disabled={status.loading}
        >
          {status.loading ? 'Sending...' : 'Send Reset Link'}
        </button>
      </form>

      <p className="text-center mt-4">
        <Link to="/login" className="text-primary font-medium">Back to Sign In</Link>
      </p>

      <style>{`
        .alert {
          padding: 0.75rem;
          border-radius: var(--radius);
          margin-bottom: 1rem;
        }
        .alert-success {
          background: rgba(34, 197, 94, 0.1);
          color: #22c55e;
          border: 1px solid rgba(34, 197, 94, 0.2);
        }
        .alert-danger {
          background: rgba(239, 68, 68, 0.1);
          color: var(--danger);
          border: 1px solid rgba(239, 68, 68, 0.2);
        }
      `}</style>
    </div>
  );
};

export default ForgotPassword;
