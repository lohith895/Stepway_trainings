import React, { useState, useEffect } from 'react';
import {
  Phone,
  Mail,
  MessageCircle,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  XCircle,
  Clock,
  AlertTriangle,
  Lock,
  Trash2,
  Save,
  Check
} from 'lucide-react';
import FollowUpPicker from './FollowUpPicker';
import {
  TIME_SLOTS,
  formatDisplayDate,
  formatIstDateTime,
  getSlotLabel
} from '../constants/timeSlots';

const STATUS_LABELS = {
  new: 'New',
  interested: 'Interested',
  moderately_interested: 'Moderately Interested',
  not_interested: 'Not Interested'
};

const STAGE_LABELS = {
  open: 'Open',
  scheduled: 'Scheduled',
  due: 'Due Now',
  closed: 'Closed'
};

function formatCountdown(targetIso, nowMs) {
  if (!targetIso) return '';
  const diff = new Date(targetIso).getTime() - nowMs;
  if (Number.isNaN(diff)) return '';
  if (diff <= 0) return 'Due now';
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  if (days > 0) return `${days}d ${hrs}h left`;
  if (hrs > 0) return `${hrs}h ${mins}m left`;
  return `${Math.max(1, mins)}m left`;
}

export default function EnquiryCard({
  enquiry,
  busy = false,
  onStatusChange,
  onScheduleFollowUp,
  onCancelFollowUp,
  onReopen,
  onDelete,
  onUpdateRemarks
}) {
  const [rescheduling, setRescheduling] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [remarks, setRemarks] = useState(enquiry.remarks || enquiry.notes || '');
  const [remarksDirty, setRemarksDirty] = useState(false);
  const [isSavingRemark, setIsSavingRemark] = useState(false);
  const [remarksSaved, setRemarksSaved] = useState(false);

  useEffect(() => {
    setRemarks(enquiry.remarks || enquiry.notes || '');
    setRemarksDirty(false);
  }, [enquiry.remarks, enquiry.notes]);

  const handleSaveRemarks = async () => {
    if (!onUpdateRemarks) return;
    try {
      setIsSavingRemark(true);
      await onUpdateRemarks(enquiry.id, remarks.trim());
      setRemarksDirty(false);
      setRemarksSaved(true);
      setTimeout(() => setRemarksSaved(false), 2500);
    } catch {
      // error handled at screen level
    } finally {
      setIsSavingRemark(false);
    }
  };

  const isScheduled = enquiry.stage === 'scheduled';
  const isDue = enquiry.stage === 'due';
  const isClosed = enquiry.stage === 'closed';
  const isModerateOpen = enquiry.stage === 'open' && enquiry.status === 'moderately_interested';

  useEffect(() => {
    if (!isScheduled || !enquiry.followUp?.startAt) return;
    const id = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(id);
  }, [isScheduled, enquiry.followUp?.startAt]);

  const followUpDateDisplay = enquiry.followUp?.date ? formatDisplayDate(enquiry.followUp.date) : '';
  const followUpSlotLabel = enquiry.followUp?.slot ? getSlotLabel(enquiry.followUp.slot) : '';
  const slotStartLabel = enquiry.followUp?.slot
    ? (TIME_SLOTS.find((s) => s.key === enquiry.followUp.slot)?.label?.split('–')[0]?.trim() || '')
    : '';
  const lockTooltip = isScheduled
    ? `Locked until ${slotStartLabel}, ${followUpDateDisplay}`
    : isClosed
      ? 'Closed — click Reopen to modify'
      : '';

  const interestDisabled = busy || isScheduled || isClosed;
  const followUpDisabled = busy || isClosed;

  const historyItems = [
    ...(enquiry.statusHistory || []).map((h) => ({
      at: h.changedAt,
      kind: 'status',
      text: `Status: ${STATUS_LABELS[h.from] || h.from} → ${STATUS_LABELS[h.to] || h.to}`,
      by: h.changedBy
    })),
    ...(enquiry.followUpHistory || []).map((h) => ({
      at: h.at,
      kind: 'followup',
      text: `Follow-up ${h.action}${h.date ? `: ${formatDisplayDate(h.date)}` : ''}${h.slot ? ` (${getSlotLabel(h.slot)})` : ''}`,
      by: h.by
    }))
  ].sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0));

  return (
    <article className={`enq-card glossy-card stage-${enquiry.stage}`}>
      <div className="enq-card-head">
        <div className="enq-card-title-wrap">
          <h3 className="enq-card-name">{enquiry.name}</h3>
          <div className="enq-badges-row">
            <span className={`enq-badge batch-${enquiry.batch}`}>
              {enquiry.batch === 'offline' ? 'Offline' : 'Online'}
            </span>
            <span className={`enq-badge status-${enquiry.status}`}>
              {STATUS_LABELS[enquiry.status] || enquiry.status}
            </span>
            <span className={`enq-badge stage-${enquiry.stage}`}>
              {isDue && <AlertTriangle size={12} aria-hidden="true" />}
              {STAGE_LABELS[enquiry.stage] || enquiry.stage}
            </span>
            {enquiry.submissionCount > 1 && (
              <span className="enq-badge repeat-badge" title="Repeated enquiry within 24h">
                ×{enquiry.submissionCount}
              </span>
            )}
          </div>
        </div>
        <div className="enq-card-head-meta">
          <span className="enq-created-ist">
            {formatIstDateTime(enquiry.lastSubmittedAt || enquiry.createdAt)}
          </span>
          <button
            type="button"
            className="enq-card-delete-btn"
            onClick={() => onDelete?.(enquiry.id, enquiry.name)}
            disabled={busy}
            title={`Delete enquiry for ${enquiry.name}`}
            aria-label={`Delete enquiry for ${enquiry.name}`}
          >
            <Trash2 size={13} aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      <div className="enq-contact-links">
        <a href={`tel:+91${enquiry.mobile}`} className="enq-contact-chip">
          <Phone size={13} aria-hidden="true" />
          <span>+91 {enquiry.mobile}</span>
        </a>
        <a
          href={`https://wa.me/91${enquiry.mobile}`}
          target="_blank"
          rel="noopener noreferrer"
          className="enq-contact-chip enq-wa-chip"
        >
          <MessageCircle size={13} aria-hidden="true" />
          <span>WhatsApp</span>
        </a>
        <a href={`mailto:${enquiry.email}`} className="enq-contact-chip">
          <Mail size={13} aria-hidden="true" />
          <span className="enq-email-text">{enquiry.email}</span>
        </a>
      </div>

      {isScheduled && enquiry.followUp && (
        <div className="enq-scheduled-banner">
          <div className="enq-scheduled-info">
            <CalendarClock size={16} aria-hidden="true" />
            <span>
              <strong>Follow-up:</strong> {followUpDateDisplay}, {followUpSlotLabel}
            </span>
          </div>
          <span className="enq-countdown-pill">
            <Clock size={12} aria-hidden="true" />
            {formatCountdown(enquiry.followUp.startAt, nowMs)}
          </span>
        </div>
      )}

      {isDue && enquiry.followUp && (
        <div className="enq-due-banner">
          <AlertTriangle size={15} aria-hidden="true" />
          <span>
            Follow-up due ({followUpDateDisplay}, {followUpSlotLabel}) — WhatsApp reminder sent.
          </span>
        </div>
      )}

      {/* Interest Dropdown */}
      <div className="enq-control-group">
        <label className="enq-control-label" htmlFor={`interest-${enquiry.id}`}>
          <span>Interest Status</span>
          {interestDisabled && (
            <span className="enq-lock-hint" title={lockTooltip}>
              <Lock size={12} aria-hidden="true" />
              <span>{isScheduled ? lockTooltip : 'Closed'}</span>
            </span>
          )}
        </label>
        <select
          id={`interest-${enquiry.id}`}
          value={enquiry.status}
          disabled={interestDisabled}
          title={lockTooltip}
          onChange={(e) => onStatusChange(enquiry.id, e.target.value)}
          className="enq-select"
        >
          <option value="new" disabled>New (Unreviewed)</option>
          <option value="interested">Interested</option>
          <option value="moderately_interested">Moderately Interested</option>
          <option value="not_interested">Not Interested</option>
        </select>
        {isModerateOpen && (
          <p className="enq-hint-text">Schedule a follow-up date &amp; time slot below.</p>
        )}
      </div>

      {/* Remarks / Description Box */}
      <div className="enq-control-group enq-remarks-group">
        <label className="enq-control-label" htmlFor={`remarks-${enquiry.id}`}>
          <span>Remarks</span>
          {remarksSaved && (
            <span className="enq-remarks-saved-text">
              <Check size={12} aria-hidden="true" /> Saved
            </span>
          )}
        </label>
        <div className="enq-remarks-box-wrap">
          <textarea
            id={`remarks-${enquiry.id}`}
            rows={2}
            className="enq-textarea"
            placeholder="Write remarks or notes here..."
            value={remarks}
            disabled={busy || isSavingRemark}
            onChange={(e) => {
              setRemarks(e.target.value);
              setRemarksDirty(true);
              setRemarksSaved(false);
            }}
          />
          <div className="enq-remarks-footer">
            <button
              type="button"
              className="enq-btn-save-remark"
              disabled={busy || isSavingRemark || (!remarksDirty && !remarks)}
              onClick={handleSaveRemarks}
            >
              <Save size={13} aria-hidden="true" />
              <span>{isSavingRemark ? 'Saving...' : 'Update Remark'}</span>
            </button>
            {remarksDirty && (
              <button
                type="button"
                className="enq-btn-cancel-remark"
                disabled={busy || isSavingRemark}
                onClick={() => {
                  setRemarks(enquiry.remarks || enquiry.notes || '');
                  setRemarksDirty(false);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Follow-up Controls */}
      <div className="enq-control-group">
        {isClosed ? (
          <div className="enq-closed-row">
            <span className="enq-closed-note">Follow-up controls locked (Closed)</span>
            <button
              type="button"
              className="enq-btn-reopen"
              disabled={busy}
              onClick={() => onReopen(enquiry.id)}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Reopen</span>
            </button>
          </div>
        ) : isScheduled && !rescheduling ? (
          <div className="enq-scheduled-actions">
            <button
              type="button"
              className="enq-btn-secondary"
              disabled={busy}
              onClick={() => setRescheduling(true)}
            >
              <CalendarClock size={14} aria-hidden="true" />
              <span>Reschedule</span>
            </button>
            <button
              type="button"
              className="enq-btn-danger-outline"
              disabled={busy}
              onClick={() => onCancelFollowUp(enquiry.id)}
            >
              <XCircle size={14} aria-hidden="true" />
              <span>Cancel follow-up</span>
            </button>
          </div>
        ) : (
          <FollowUpPicker
            initialDate={enquiry.followUp?.date || ''}
            initialSlot={enquiry.followUp?.slot || ''}
            disabled={followUpDisabled}
            saving={busy}
            submitLabel={rescheduling ? 'Save Reschedule' : 'Schedule'}
            onSchedule={async (payload) => {
              await onScheduleFollowUp(enquiry.id, payload);
              setRescheduling(false);
            }}
            onCancelEdit={rescheduling ? () => setRescheduling(false) : undefined}
          />
        )}
      </div>

      {/* Collapsible History */}
      {historyItems.length > 0 && (
        <div className="enq-history-wrap">
          <button
            type="button"
            className="enq-history-toggle"
            onClick={() => setHistoryOpen((prev) => !prev)}
            aria-expanded={historyOpen}
          >
            <span>Activity History ({historyItems.length})</span>
            {historyOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
          {historyOpen && (
            <ul className="enq-history-list">
              {historyItems.map((item, idx) => (
                <li key={`${item.kind}-${idx}`}>
                  <span className="enq-history-text">{item.text}</span>
                  <span className="enq-history-meta">
                    {formatIstDateTime(item.at)}{item.by ? ` • ${item.by}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </article>
  );
}
