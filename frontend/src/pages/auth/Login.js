import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const { login, isLoading, error, clearError } = useAuthStore();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) clearError();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await login(formData);
    if (result.success) {
      navigate('/');
    }
  };

  return (
    <div>
      <h2 className="text-center mb-4">Welcome Back</h2>
      
      {error && (
        <div className="alert alert-danger mb-4">
          {error}
        </div>
      )}
      
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Email or Phone</label>
          <input
            type="text"
            name="email"
            className="form-input"
            placeholder="Enter your email or phone"
            value={formData.email}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Password</label>
          <input
            type="password"
            name="password"
            className="form-input"
            placeholder="Enter your password"
            value={formData.password}
            onChange={handleChange}
            required
          />
        </div>

        <div className="flex justify-between items-center mb-4">
          <label className="flex items-center gap-2">
            <input type="checkbox" />
            <span className="text-sm">Remember me</span>
          </label>
          <Link to="/forgot-password" className="text-sm text-primary">
            Forgot password?
          </Link>
        </div>

        <button 
          type="submit" 
          className="btn btn-primary btn-lg w-full"
          disabled={isLoading}
        >
          {isLoading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <p className="text-center mt-4 text-muted">
        Don't have an account?{' '}
        <Link to="/register" className="text-primary font-medium">
          Sign Up
        </Link>
      </p>

      <style>{`
        .alert {
          padding: 0.75rem;
          border-radius: var(--radius);
          margin-bottom: 1rem;
        }
        .alert-danger {
          background: rgba(239, 68, 68, 0.1);
          color: var(--danger);
          border: 1px solid rgba(239, 68, 68, 0.2);
        }
        .w-full { width: 100%; }
      `}</style>
    </div>
  );
};

export default Login;
