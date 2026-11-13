import React from 'react';
import logoImg from '../assets/stepway_logo.png';

export default function StepwayLogo({ className = '', height = 75 }) {
  return (
    <div
      className={`stepway-logo-container ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 0,
      }}
    >
      <img
        src={logoImg}
        alt="STEPWAY TRAININGS"
        style={{
          height: `${height}px`,
          width: 'auto',
          maxWidth: '100%',
          objectFit: 'contain',
          userSelect: 'none',
          display: 'block',
        }}
      />
    </div>
  );
}
