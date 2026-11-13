import React from 'react';
import { Clock, User, Tag, CheckCircle, Trash2 } from 'lucide-react';

export default function TrainingCard({ training, onSelect, onDelete }) {
  return (
    <div className="training-card">
      <div className="card-header">
        <span className="card-badge">
          <Tag size={12} /> {training.category || 'Development'}
        </span>
        <span className="card-price">${training.price || 0}</span>
      </div>

      <h3 className="card-title">{training.title}</h3>
      <p className="card-description">{training.description}</p>

      <div className="card-meta">
        <div className="meta-item">
          <Clock size={16} />
          <span>{training.duration || '6 Weeks'}</span>
        </div>
        <div className="meta-item">
          <User size={16} />
          <span>{training.instructor || 'Lead Architect'}</span>
        </div>
      </div>

      <div className="card-actions">
        <button className="btn btn-card" onClick={() => onSelect(training)}>
          <CheckCircle size={16} /> Enroll / Inquire
        </button>
        {training.id && onDelete && (
          <button
            className="btn btn-icon-delete"
            title="Delete from MongoDB"
            onClick={() => onDelete(training.id)}
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
