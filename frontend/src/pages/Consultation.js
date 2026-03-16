import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { consultationsAPI } from '../api';
import { FiMic, FiMicOff, FiVideo, FiVideoOff, FiPhone, FiMessageSquare } from 'react-icons/fi';

const Consultation = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [consultation, setConsultation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [inCall, setInCall] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [notes, setNotes] = useState('');
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  useEffect(() => {
    loadConsultation();
  }, [id]);

  const loadConsultation = async () => {
    try {
      const response = await consultationsAPI.getById(id);
      setConsultation(response.data.consultation);
    } catch (error) {
      console.error('Failed to load consultation:', error);
    } finally {
      setLoading(false);
    }
  };

  const startCall = async () => {
    setInCall(true);
    // In production, initialize WebRTC here
  };

  const endCall = async () => {
    if (window.confirm('Are you sure you want to end this consultation?')) {
      try {
        await consultationsAPI.end(id, { notes });
        navigate('/appointments');
      } catch (error) {
        alert('Failed to end consultation');
      }
    }
  };

  const toggleAudio = () => setAudioEnabled(!audioEnabled);
  const toggleVideo = () => setVideoEnabled(!videoEnabled);

  if (loading) {
    return <div className="text-center p-4"><div className="spinner"></div></div>;
  }

  return (
    <div className="consultation-page">
      <div className="video-container">
        <div className="remote-video">
          {inCall ? (
            <video ref={remoteVideoRef} autoPlay playsInline />
          ) : (
            <div className="video-placeholder">
              <p>Waiting for other participant...</p>
            </div>
          )}
        </div>
        <div className="local-video">
          <video ref={localVideoRef} autoPlay playsInline muted />
        </div>
      </div>

      <div className="consultation-controls">
        <button 
          className={`control-btn ${!audioEnabled ? 'disabled' : ''}`}
          onClick={toggleAudio}
        >
          {audioEnabled ? <FiMic /> : <FiMicOff />}
        </button>
        <button 
          className={`control-btn ${!videoEnabled ? 'disabled' : ''}`}
          onClick={toggleVideo}
        >
          {videoEnabled ? <FiVideo /> : <FiVideoOff />}
        </button>
        <button className="control-btn end-call" onClick={endCall}>
          <FiPhone style={{ transform: 'rotate(135deg)' }} />
        </button>
      </div>

      <div className="consultation-notes card mt-4">
        <h3>Consultation Notes</h3>
        <textarea
          className="form-input"
          rows={6}
          placeholder="Add notes about this consultation..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <button className="btn btn-primary mt-3" onClick={async () => {
          await consultationsAPI.addNotes(id, notes);
          alert('Notes saved');
        }}>
          Save Notes
        </button>
      </div>

      <style>{`
        .consultation-page {
          max-width: 800px;
          margin: 0 auto;
        }
        .video-container {
          position: relative;
          height: 400px;
          background: var(--gray-900);
          border-radius: var(--radius-lg);
          overflow: hidden;
        }
        .remote-video {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .remote-video video {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .video-placeholder {
          color: var(--gray-400);
        }
        .local-video {
          position: absolute;
          bottom: 1rem;
          right: 1rem;
          width: 150px;
          height: 100px;
          border-radius: var(--radius);
          overflow: hidden;
          border: 2px solid white;
        }
        .local-video video {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .consultation-controls {
          display: flex;
          justify-content: center;
          gap: 1rem;
          padding: 1rem;
          background: var(--white);
          border-radius: var(--radius-lg);
          margin-top: 1rem;
        }
        .control-btn {
          width: 56px;
          height: 56px;
          border-radius: 50%;
          border: none;
          background: var(--gray-100);
          color: var(--gray-700);
          font-size: 1.25rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: var(--transition);
        }
        .control-btn:hover {
          background: var(--gray-200);
        }
        .control-btn.disabled {
          background: var(--danger);
          color: white;
        }
        .control-btn.end-call {
          background: var(--danger);
          color: white;
        }
        .control-btn.end-call:hover {
          background: #dc2626;
        }
      `}</style>
    </div>
  );
};

export default Consultation;
