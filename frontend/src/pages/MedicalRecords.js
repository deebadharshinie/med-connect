import React, { useState, useEffect } from 'react';
import { recordsAPI } from '../api';
import { FiFileText, FiDownload, FiUpload, FiPlus } from 'react-icons/fi';
import { format } from 'date-fns';

const MedicalRecords = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadRecords();
  }, [filter]);

  const loadRecords = async () => {
    setLoading(true);
    try {
      const params = filter !== 'all' ? { type: filter } : {};
      const response = await recordsAPI.getAll(params);
      setRecords(response.data.records || []);
    } catch (error) {
      console.error('Failed to load records:', error);
    } finally {
      setLoading(false);
    }
  };

  const recordTypes = [
    { id: 'all', label: 'All Records' },
    { id: 'lab_result', label: 'Lab Results' },
    { id: 'prescription', label: 'Prescriptions' },
    { id: 'vaccination', label: 'Vaccinations' },
    { id: 'allergy', label: 'Allergies' },
    { id: 'imaging', label: 'Imaging' }
  ];

  const getTypeLabel = (type) => {
    return recordTypes.find(t => t.id === type)?.label || type;
  };

  return (
    <div className="records-page">
      <div className="page-header">
        <h1>Medical Records</h1>
        <div className="header-actions">
          <button className="btn btn-outline">
            <FiUpload />
          </button>
 Import          <button className="btn btn-primary">
            <FiPlus /> Add Record
          </button>
        </div>
      </div>

      <div className="filters mb-4">
        {recordTypes.map((type) => (
          <button
            key={type.id}
            className={`filter-btn ${filter === type.id ? 'active' : ''}`}
            onClick={() => setFilter(type.id)}
          >
            {type.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center p-4"><div className="spinner"></div></div>
      ) : records.length > 0 ? (
        <div className="records-list">
          {records.map((record) => (
            <div key={record.id} className="record-card card">
              <div className="record-icon">
                <FiFileText />
              </div>
              <div className="record-info">
                <h4>{record.title}</h4>
                <p className="text-muted">{getTypeLabel(record.record_type)}</p>
                <p className="text-muted text-sm">
                  {format(new Date(record.created_at), 'MMM d, yyyy')}
                </p>
              </div>
              <button className="btn btn-outline btn-sm">
                <FiDownload /> Download
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <FiFileText className="empty-state-icon" />
          <p>No medical records found</p>
          <button className="btn btn-primary mt-3">
            <FiPlus /> Add Your First Record
          </button>
        </div>
      )}

      <style>{`
        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1.5rem;
        }
        .header-actions {
          display: flex;
          gap: 0.5rem;
        }
        .filters {
          display: flex;
          gap: 0.5rem;
          flex-wrap: wrap;
        }
        .filter-btn {
          padding: 0.5rem 1rem;
          border: 1px solid var(--gray-300);
          border-radius: 9999px;
          background: var(--white);
          cursor: pointer;
          transition: var(--transition);
        }
        .filter-btn.active {
          background: var(--primary);
          color: white;
          border-color: var(--primary);
        }
        .records-list {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }
        .record-card {
          display: flex;
          align-items: center;
          gap: 1rem;
        }
        .record-icon {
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
        .record-info {
          flex: 1;
        }
        .record-info h4 {
          margin-bottom: 0.25rem;
        }
      `}</style>
    </div>
  );
};

export default MedicalRecords;
