import React, { useState } from 'react';
import { X, PlusCircle } from 'lucide-react';
import axios from 'axios';
import { API_BASE } from '../config/api';

export default function AddTrainingModal({ isOpen, onClose, onTrainingAdded }) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Full Stack',
    duration: '6 Weeks',
    price: '',
    instructor: ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const payload = {
        ...formData,
        price: parseFloat(formData.price) || 0
      };
      const response = await axios.post(`${API_BASE}/trainings`, payload);
      onTrainingAdded(response.data);
      onClose();
    } catch (err) {
      console.error(err);
      setError('Failed to save training to MongoDB. Ensure Spring Boot backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-box">
        <div className="modal-header">
          <div className="modal-title">
            <PlusCircle className="modal-icon" size={22} />
            <h3>Add New Training Course</h3>
          </div>
          <button className="modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label htmlFor="title">Course Title</label>
            <input
              id="title"
              name="title"
              type="text"
              required
              placeholder="e.g. Next.js & Spring Boot Architecture"
              value={formData.title}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Course Description</label>
            <textarea
              id="description"
              name="description"
              rows={3}
              required
              placeholder="Brief summary of skills, frameworks and outcomes..."
              value={formData.description}
              onChange={handleChange}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
              >
                <option value="Full Stack">Full Stack</option>
                <option value="Backend">Backend</option>
                <option value="Database">Database</option>
                <option value="DevOps">DevOps</option>
                <option value="Cloud">Cloud</option>
                <option value="AI / ML">AI / ML</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="duration">Duration</label>
              <input
                id="duration"
                name="duration"
                type="text"
                required
                placeholder="e.g. 6 Weeks"
                value={formData.duration}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="price">Price ($)</label>
              <input
                id="price"
                name="price"
                type="number"
                min="0"
                step="0.01"
                required
                placeholder="299"
                value={formData.price}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="instructor">Instructor</label>
              <input
                id="instructor"
                name="instructor"
                type="text"
                required
                placeholder="e.g. Alex Morgan"
                value={formData.instructor}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving to MongoDB...' : 'Save to MongoDB'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

