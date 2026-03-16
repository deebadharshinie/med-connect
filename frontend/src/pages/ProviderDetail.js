import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { providersAPI } from '../api';
import { FiStar, FiCalendar, FiMessageSquare, FiPhone, FiClock, FiCheck } from 'react-icons/fi';

const ProviderDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [provider, setProvider] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProvider();
  }, [id]);

  const loadProvider = async () => {
    try {
      const response = await providersAPI.getById(id);
      setProvider(response.data.provider);
      setReviews(response.data.reviews || []);
    } catch (error) {
      console.error('Failed to load provider:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center p-4">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!provider) {
    return (
      <div className="empty-state">
        <p>Provider not found</p>
        <Link to="/providers" className="btn btn-primary mt-3">Back to Providers</Link>
      </div>
    );
  }

  return (
    <div className="provider-detail">
      <button onClick={() => navigate(-1)} className="btn btn-outline btn-sm mb-3">
        ← Back
      </button>

      {/* Provider Header */}
      <div className="provider-header card">
        <div className="provider-avatar-section">
          <div className="avatar avatar-xl">
            {provider.first_name?.[0] || 'D'}
          </div>
          {provider.license_verified && (
            <span className="verified-badge">
              <FiCheck /> Verified
            </span>
          )}
        </div>
        
        <div className="provider-main-info">
          <h1>Dr. {provider.first_name} {provider.last_name}</h1>
          <p className="provider-specialty">{provider.specialty}</p>
          
          <div className="provider-stats">
            <span className="rating">
              <FiStar /> {provider.rating || 'New'} ({provider.review_count || 0} reviews)
            </span>
            <span className="experience">
              {provider.years_experience || 0} years experience
            </span>
          </div>

          {provider.bio && <p className="provider-bio">{provider.bio}</p>}
          
          <div className="provider-fee">
            <span className="fee-label">Consultation Fee:</span>
            <span className="fee-amount">${provider.consultation_fee || 0}</span>
          </div>
        </div>
      </div>

      {/* Booking Options */}
      <div className="booking-section card mt-4">
        <h3>Book an Appointment</h3>
        <div className="booking-options">
          <Link 
            to={`/book-appointment/${id}?type=video`}
            className="booking-option"
          >
            <div className="option-icon video">📹</div>
            <div className="option-info">
              <h4>Video Consultation</h4>
              <p className="text-muted text-sm">Connect via secure video call</p>
            </div>
          </Link>

          <Link 
            to={`/book-appointment/${id}?type=audio`}
            className="booking-option"
          >
            <div className="option-icon audio">📞</div>
            <div className="option-info">
              <h4>Audio Consultation</h4>
              <p className="text-muted text-sm">Voice call for low-bandwidth areas</p>
            </div>
          </Link>

          <Link 
            to={`/book-appointment/${id}?type=chat`}
            className="booking-option"
          >
            <div className="option-icon chat">💬</div>
            <div className="option-info">
              <h4>Text Chat</h4>
              <p className="text-muted text-sm">Message-based consultation</p>
            </div>
          </Link>

          <Link 
            to={`/book-appointment/${id}?type=in_person`}
            className="booking-option"
          >
            <div className="option-icon in-person">🏥</div>
            <div className="option-info">
              <h4>In-Person Visit</h4>
              <p className="text-muted text-sm">Visit the clinic</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Reviews */}
      <div className="reviews-section card mt-4">
        <h3>Patient Reviews</h3>
        {reviews.length > 0 ? (
          <div className="reviews-list">
            {reviews.map((review) => (
              <div key={review.id} className="review-item">
                <div className="review-header">
                  <div className="review-rating">
                    {[...Array(5)].map((_, i) => (
                      <FiStar 
                        key={i} 
                        className={i < review.rating ? 'filled' : ''} 
                      />
                    ))}
                  </div>
                  <span className="review-date text-muted text-sm">
                    {new Date(review.created_at).toLocaleDateString()}
                  </span>
                </div>
                {review.comment && <p className="review-comment">{review.comment}</p>}
                <p className="review-author text-muted text-sm">
                  - {review.first_name} {review.last_name?.[0]}.
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted">No reviews yet</p>
        )}
      </div>

      <style>{`
        .provider-header {
          display: flex;
          gap: 1.5rem;
          flex-wrap: wrap;
        }
        .provider-avatar-section {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.5rem;
        }
        .verified-badge {
          display: flex;
          align-items: center;
          gap: 0.25rem;
          color: var(--success);
          font-size: 0.875rem;
          font-weight: 500;
        }
        .provider-main-info {
          flex: 1;
          min-width: 250px;
        }
        .provider-main-info h1 {
          margin-bottom: 0.25rem;
        }
        .provider-stats {
          display: flex;
          gap: 1rem;
          margin: 0.75rem 0;
          color: var(--gray-600);
        }
        .rating {
          display: flex;
          align-items: center;
          gap: 0.25rem;
          color: var(--warning);
        }
        .provider-bio {
          color: var(--gray-600);
          margin: 1rem 0;
        }
        .provider-fee {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 1.125rem;
        }
        .fee-amount {
          font-weight: 700;
          color: var(--primary);
        }
        .booking-options {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 1rem;
          margin-top: 1rem;
        }
        @media (max-width: 640px) {
          .booking-options {
            grid-template-columns: 1fr;
          }
        }
        .booking-option {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1rem;
          background: var(--gray-50);
          border-radius: var(--radius);
          text-decoration: none;
          color: inherit;
          transition: var(--transition);
        }
        .booking-option:hover {
          background: var(--gray-100);
        }
        .option-icon {
          font-size: 1.5rem;
        }
        .option-info h4 {
          margin-bottom: 0.125rem;
        }
        .reviews-list {
          display: flex;
          flex-direction: column;
          gap: 1rem;
          margin-top: 1rem;
        }
        .review-item {
          padding: 1rem;
          background: var(--gray-50);
          border-radius: var(--radius);
        }
        .review-header {
          display: flex;
          justify-content: space-between;
          margin-bottom: 0.5rem;
        }
        .review-rating {
          display: flex;
          color: var(--gray-300);
        }
        .review-rating .filled {
          color: var(--warning);
        }
      `}</style>
    </div>
  );
};

export default ProviderDetail;
