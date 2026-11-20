import React from 'react';
import { Search, Download, X } from 'lucide-react';
import { TIME_SLOTS } from '../constants/timeSlots';

const QUICK_TABS = [
  { key: 'all', label: 'All' },
  { key: 'new', label: 'New' },
  { key: 'due', label: 'Due Now' },
  { key: 'scheduledToday', label: 'Scheduled Today' },
  { key: 'interested', label: 'Interested' },
  { key: 'moderately_interested', label: 'Moderate' },
  { key: 'not_interested', label: 'Not Interested' }
];

const STATUS_OPTIONS = [
  { value: 'new', label: 'New' },
  { value: 'interested', label: 'Interested' },
  { value: 'moderately_interested', label: 'Moderately Interested' },
  { value: 'not_interested', label: 'Not Interested' }
];

export default function EnquiryFilters({
  filters,
  counts = {},
  activeTab,
  onTabSelect,
  onFilterChange,
  onClearFilters,
  onExportCsv
}) {
  const toggleStatus = (val) => {
    const current = filters.status || [];
    const next = current.includes(val)
      ? current.filter((s) => s !== val)
      : [...current, val];
    onFilterChange({ status: next, page: 0 });
  };

  return (
    <div className="enq-filters-panel glossy-card">
      {/* Quick Tabs */}
      <div className="enq-quick-tabs" role="tablist" aria-label="Quick enquiry filters">
        {QUICK_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            className={`filter-pill-btn ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => onTabSelect(tab.key)}
          >
            {tab.label} ({counts[tab.key] ?? 0})
          </button>
        ))}
      </div>

      {/* Search + Sort + Export */}
      <div className="enq-filter-bar-top">
        <div className="enq-search-wrap">
          <Search size={15} className="admin-search-icon" aria-hidden="true" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onFilterChange({ search: e.target.value, page: 0 })}
            placeholder="Search name, mobile, email..."
            className="admin-search-input enq-search-input"
            aria-label="Search enquiries"
          />
        </div>

        <div className="enq-bar-actions">
          <select
            value={filters.sort}
            onChange={(e) => onFilterChange({ sort: e.target.value, page: 0 })}
            className="enq-filter-select"
            aria-label="Sort enquiries"
          >
            <option value="newest">Sort: Newest first</option>
            <option value="oldest">Sort: Oldest first</option>
            <option value="upcoming">Sort: Upcoming follow-up</option>
          </select>

          <button type="button" className="enq-btn-secondary" onClick={onExportCsv}>
            <Download size={15} aria-hidden="true" />
            <span>Export CSV</span>
          </button>

          <button type="button" className="enq-btn-secondary" onClick={onClearFilters}>
            <X size={15} aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Multi-select Status + Combinable Dropdowns */}
      <div className="enq-filter-controls-grid">
        <div className="enq-status-pills-group">
          <span className="enq-filter-mini-label">Status:</span>
          {STATUS_OPTIONS.map((opt) => {
            const selected = (filters.status || []).includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                className={`enq-chip-toggle ${selected ? 'selected' : ''}`}
                onClick={() => toggleStatus(opt.value)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <select
          value={filters.stage}
          onChange={(e) => onFilterChange({ stage: e.target.value, page: 0 })}
          className="enq-filter-select"
          aria-label="Filter by stage"
        >
          <option value="">Stage: All</option>
          <option value="open">Open</option>
          <option value="scheduled">Scheduled</option>
          <option value="due">Due Now</option>
          <option value="closed">Closed</option>
        </select>

        <select
          value={filters.batch}
          onChange={(e) => onFilterChange({ batch: e.target.value, page: 0 })}
          className="enq-filter-select"
          aria-label="Filter by batch"
        >
          <option value="">Batch: All</option>
          <option value="online">Online</option>
          <option value="offline">Offline</option>
        </select>

        <select
          value={filters.followUpDate}
          onChange={(e) => onFilterChange({ followUpDate: e.target.value, followUpFrom: '', followUpTo: '', page: 0 })}
          className="enq-filter-select"
          aria-label="Filter by follow-up date preset"
        >
          <option value="">Follow-up Date: Any</option>
          <option value="today">Today</option>
          <option value="tomorrow">Tomorrow</option>
          <option value="week">This Week</option>
        </select>

        <select
          value={filters.followUpSlot}
          onChange={(e) => onFilterChange({ followUpSlot: e.target.value, page: 0 })}
          className="enq-filter-select"
          aria-label="Filter by follow-up slot"
        >
          <option value="">Follow-up Slot: Any</option>
          {TIME_SLOTS.map((s) => (
            <option key={s.key} value={s.key}>{s.label}</option>
          ))}
        </select>
      </div>

      {/* Custom Date Ranges */}
      <div className="enq-date-ranges-row">
        <div className="enq-range-pair">
          <span className="enq-filter-mini-label">Follow-up Range:</span>
          <input
            type="date"
            value={filters.followUpFrom}
            onChange={(e) => onFilterChange({ followUpFrom: e.target.value, followUpDate: '', page: 0 })}
            className="enq-filter-date"
            aria-label="Follow-up from date"
          />
          <span>to</span>
          <input
            type="date"
            value={filters.followUpTo}
            onChange={(e) => onFilterChange({ followUpTo: e.target.value, followUpDate: '', page: 0 })}
            className="enq-filter-date"
            aria-label="Follow-up to date"
          />
        </div>

        <div className="enq-range-pair">
          <span className="enq-filter-mini-label">Enquiry Date:</span>
          <input
            type="date"
            value={filters.enquiryFrom}
            onChange={(e) => onFilterChange({ enquiryFrom: e.target.value, page: 0 })}
            className="enq-filter-date"
            aria-label="Enquiry from date"
          />
          <span>to</span>
          <input
            type="date"
            value={filters.enquiryTo}
            onChange={(e) => onFilterChange({ enquiryTo: e.target.value, page: 0 })}
            className="enq-filter-date"
            aria-label="Enquiry to date"
          />
        </div>
      </div>
    </div>
  );
}
