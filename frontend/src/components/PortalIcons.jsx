import React from 'react';

export function GstIcon({ size = 32, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <rect x="6" y="4" width="28" height="32" rx="4" stroke="#2e7d32" strokeWidth="2.5" fill="#f0fdf4" />
      <path d="M 12 12 H 28 M 12 18 H 28" stroke="#2e7d32" strokeWidth="2" strokeLinecap="round" />
      <rect x="9" y="22" width="22" height="11" rx="2" fill="#2e7d32" />
      <text x="20" y="30.5" fontFamily="system-ui, sans-serif" fontSize="8" fontWeight="800" fill="#ffffff" textAnchor="middle">
        GST
      </text>
    </svg>
  );
}

export function IncomeTaxIcon({ size = 32, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <rect x="7" y="4" width="26" height="32" rx="4" stroke="#2e7d32" strokeWidth="2.5" fill="#f0fdf4" />
      <rect x="11" y="8" width="18" height="7" rx="1.5" fill="#dcfce7" stroke="#2e7d32" strokeWidth="1.5" />
      <circle cx="14" cy="20" r="1.5" fill="#2e7d32" />
      <circle cx="20" cy="20" r="1.5" fill="#2e7d32" />
      <circle cx="26" cy="20" r="1.5" fill="#2e7d32" />
      <circle cx="14" cy="26" r="1.5" fill="#2e7d32" />
      <circle cx="20" cy="26" r="1.5" fill="#2e7d32" />
      <circle cx="26" cy="26" r="1.5" fill="#2e7d32" />
      <circle cx="14" cy="31" r="1.5" fill="#2e7d32" />
      <circle cx="20" cy="31" r="1.5" fill="#2e7d32" />
      <circle cx="26" cy="31" r="1.5" fill="#2e7d32" />
    </svg>
  );
}

export function EWayBillIcon({ size = 32, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 44 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      {/* Speed lines */}
      <path d="M 4 12 H 10 M 2 17 H 8 M 5 22 H 10" stroke="#2e7d32" strokeWidth="2" strokeLinecap="round" />
      {/* Truck Body */}
      <path d="M 12 10 H 26 V 26 H 12 Z" stroke="#2e7d32" strokeWidth="2.5" fill="#f0fdf4" />
      {/* Truck Cabin */}
      <path d="M 26 15 H 34 L 38 20 V 26 H 26 Z" stroke="#2e7d32" strokeWidth="2.5" fill="#f0fdf4" />
      {/* Wheels */}
      <circle cx="18" cy="28" r="3.5" stroke="#2e7d32" strokeWidth="2.5" fill="#ffffff" />
      <circle cx="32" cy="28" r="3.5" stroke="#2e7d32" strokeWidth="2.5" fill="#ffffff" />
    </svg>
  );
}

