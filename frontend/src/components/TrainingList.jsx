import React from 'react';
import TrainingCard from './TrainingCard';
import { BookOpen, Database, Plus } from 'lucide-react';

const SAMPLE_TRAININGS = [
  {
    id: 'sample-1',
    title: 'Full-Stack Spring Boot & React Mastery',
    description: 'Master microservices, Spring Data MongoDB, security, and responsive React frontend development.',
    category: 'Full Stack',
    duration: '8 Weeks',
    price: 499,
    instructor: 'Alex Martin'
  },
  {
    id: 'sample-2',
    title: 'MongoDB Data Modeling & High Availability',
    description: 'Learn aggregation pipelines, replication sets, sharding, and real-time enterprise persistence.',
    category: 'Database',
    duration: '4 Weeks',
    price: 299,
    instructor: 'Sarah Jenkins'
  },
  {
    id: 'sample-3',
    title: 'Enterprise Java 21 & Cloud Architecture',
    description: 'Modern Java features, virtual threads, Jakarta EE, and automated notification services.',
    category: 'Java / Backend',
    duration: '6 Weeks',
    price: 399,
    instructor: 'David Vance'
  }
];

export default function TrainingList({
  trainings,
  onSelectTraining,
  onDeleteTraining,
  onOpenAddModal,
  isConnectedToDb
}) {
  const displayList = trainings && trainings.length > 0 ? trainings : SAMPLE_TRAININGS;
  const isSample = !trainings || trainings.length === 0;

  return (
    <section id="trainings" className="trainings-section">
      <div className="section-header">
        <div className="section-title-wrap">
          <BookOpen className="section-icon" />
          <h2>Available Training Programs</h2>
        </div>
        <p className="section-subtitle">
          Explore our expert-led modules. Live data synchronizes directly with your Spring Boot MongoDB backend.
        </p>

        <div className="header-controls">
          <button className="btn btn-primary btn-add" onClick={onOpenAddModal}>
            <Plus size={18} /> Add Training Program
          </button>
        </div>

        {isSample && (
          <div className="notice-banner">
            <Database size={16} />
            <span>Displaying featured sample courses. Start the Spring Boot backend to sync live records from MongoDB!</span>
          </div>
        )}
      </div>

      <div className="trainings-grid">
        {displayList.map((item) => (
          <TrainingCard
            key={item.id || item.title}
            training={item}
            onSelect={onSelectTraining}
            onDelete={onDeleteTraining}
          />
        ))}
      </div>
    </section>
  );
}
