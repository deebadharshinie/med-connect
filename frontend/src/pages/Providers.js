import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { providersAPI } from '../api';
import { FiSearch, FiStar, FiFilter } from 'react-icons/fi';

const Providers = () => {
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [pagination, setPagination] = useState({ page: 1, total: 0, pages: 1 });

  useEffect(() => {
    loadProviders();
  }, [pagination.page, specialty]);

  const loadProviders = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        limit: 10,
        ...(specialty && { specialty }),
        ...(searchTerm && { search: searchTerm })
      };
      const response = await providersAPI.getAll(params);
      setProviders(response.data.providers || []);
      setPagination(response.data.pagination || { page: 1, total: 0, pages: 1 });
    } catch (error) {
      console.error('Failed to load providers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPagination({ ...pagination, page: 1 });
    loadProviders();
  };

  const specialties = [
    'General Practice',
    'Cardiology',
    'Dermatology',
    'Pediatrics',
    'Orthopedics',
    'Neurology',
    'Gynecology',
    'Psychiatry'
  ];

  return (
    <div className="providers-page">
      <div className="page-header">
        <h1>Find Healthcare Providers</h1>
        <p className="text-muted">Search and book appointments with verified healthcare providers</p>
      </div>

      {/* Search Filters */}
      <div className="search-section">
        <form onSubmit={handleSearch} className="search-form">
          <div className="search-input-wrapper">
            <FiSearch className="search-icon" />
            <input
              type="text"
              className="form-input search-input"
              placeholder="Search by name or specialty..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary">Search</button>
        </form>

        <div className="filters">
          <select
            className="form-input filter-select"
            value={specialty}
            onChange={(e) => {
              setSpecialty(e.target.value);
              setPagination({ ...pagination, page: 1 });
            }}
          >
            <option value="">All Specialties</option>
            {specialties.map((spec) => (
              <option key={spec} value={spec}>{spec}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="text-center p-4">
          <div className="spinner"></div>
        </div>
      ) : providers.length > 0 ? (
        <>
          <div className="providers-grid">
            {providers.map((provider) => (
              <Link 
                key={provider.id} 
                to={`/providers/${provider.id}`}
                className="provider-card"
              >
                <div className="avatar avatar-lg">
                  {provider.first_name?.[0] || 'D'}
                </div>
                <div className="provider-info">
                  <h3 className="provider-name">
                    Dr. {provider.first_name} {provider.last_name}
                  </h3>
                  <p className="provider-specialty">{provider.specialty}</p>
                  <div className="provider-meta">
                    <span className="provider-rating">
                      <FiStar /> {provider.rating || 'New'}
                    </span>
                    <span>•</span>
                    <span>{provider.review_count || 0} reviews</span>
                  </div>
                  <div className="provider-fee">
                    ${provider.consultation_fee || 0} / consultation
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="pagination">
              <button
                className="btn btn-outline btn-sm"
                disabled={pagination.page === 1}
                onClick={() => setPagination({ ...pagination, page: pagination.page - 1 })}
              >
                Previous
              </button>
              <span className="page-info">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                className="btn btn-outline btn-sm"
                disabled={pagination.page === pagination.pages}
                onClick={() => setPagination({ ...pagination, page: pagination.page + 1 })}
              >
                Next
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="empty-state">
          <FiSearch className="empty-state-icon" />
          <p>No providers found</p>
          <p className="text-muted text-sm">Try adjusting your search criteria</p>
        </div>
      )}

      <style>{`
        .providers-page {
          padding-bottom: 2rem;
        }
        .page-header {
          margin-bottom: 1.5rem;
        }
        .page-header h1 {
          margin-bottom: 0.25rem;
        }
        .search-section {
          margin-bottom: 1.5rem;
        }
        .search-form {
          display: flex;
          gap: 0.5rem;
          margin-bottom: 1rem;
        }
        .search-input-wrapper {
          position: relative;
          flex: 1;
        }
        .search-icon {
          position: absolute;
          left: 1rem;
          top: 50%;
          transform: translateY(-50%);
          color: var(--gray-400);
        }
        .search-input {
          padding-left: 2.75rem;
        }
        .filters {
          display: flex;
          gap: 0.5rem;
        }
        .filter-select {
          width: auto;
          min-width: 180px;
        }
        .providers-grid {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }
        .provider-card {
          display: flex;
          gap: 1rem;
          padding: 1.25rem;
          background: var(--white);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow);
          text-decoration: none;
          color: inherit;
          transition: var(--transition);
        }
        .provider-card:hover {
          box-shadow: var(--shadow-md);
          transform: translateY(-2px);
        }
        .provider-info {
          flex: 1;
        }
        .provider-name {
          font-size: 1.125rem;
          margin-bottom: 0.25rem;
        }
        .provider-specialty {
          color: var(--primary);
          font-size: 0.875rem;
          margin-bottom: 0.5rem;
        }
        .provider-meta {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          color: var(--gray-500);
          font-size: 0.875rem;
          margin-bottom: 0.5rem;
        }
        .provider-rating {
          display: flex;
          align-items: center;
          gap: 0.25rem;
          color: var(--warning);
        }
        .provider-fee {
          font-weight: 600;
          color: var(--gray-700);
        }
        .pagination {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 1rem;
          margin-top: 2rem;
        }
        .page-info {
          color: var(--gray-600);
          font-size: 0.875rem;
        }
      `}</style>
    </div>
  );
};

export default Providers;
