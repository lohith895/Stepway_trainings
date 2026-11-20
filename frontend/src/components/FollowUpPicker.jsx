import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Check } from 'lucide-react';
import {
  TIME_SLOTS,
  getIstTodayStr,
  getDefaultFollowUpDate,
  isSlotPastForDate,
  formatDisplayDate
} from '../constants/timeSlots';

export default function FollowUpPicker({
  initialDate = '',
  initialSlot = '',
  disabled = false,
  saving = false,
  submitLabel = 'Schedule',
  onSchedule,
  onCancelEdit
}) {
  const minDate = getIstTodayStr();
  const [date, setDate] = useState(() => initialDate || getDefaultFollowUpDate());
  const [slot, setSlot] = useState(() => {
    if (initialSlot && !isSlotPastForDate(initialDate || getDefaultFollowUpDate(), initialSlot)) {
      return initialSlot;
    }
    const firstValid = TIME_SLOTS.find((s) => !isSlotPastForDate(initialDate || getDefaultFollowUpDate(), s.start));
    return firstValid ? firstValid.key : TIME_SLOTS[0].key;
  });

  useEffect(() => {
    if (initialDate) {
      setDate(initialDate);
    }
  }, [initialDate]);

  useEffect(() => {
    if (isSlotPastForDate(date, slot)) {
      const nextValid = TIME_SLOTS.find((s) => !isSlotPastForDate(date, s.start));
      if (nextValid) {
        setSlot(nextValid.key);
      }
    }
  }, [date, slot]);

  const allPastForDate = TIME_SLOTS.every((s) => isSlotPastForDate(date, s.start));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (disabled || saving || !date || !slot || isSlotPastForDate(date, TIME_SLOTS.find((s) => s.key === slot)?.start)) {
      return;
    }
    onSchedule({ date, slot });
  };

  return (
    <form onSubmit={handleSubmit} className="enq-followup-picker">
      <div className="enq-picker-row">
        <div className="enq-picker-field">
          <label className="enq-picker-label">
            <Calendar size={13} aria-hidden="true" />
            <span>Date ({formatDisplayDate(date)})</span>
          </label>
          <input
            type="date"
            min={minDate}
            value={date}
            disabled={disabled || saving}
            onChange={(e) => setDate(e.target.value)}
            className="enq-picker-input"
            aria-label="Follow-up date"
          />
        </div>

        <div className="enq-picker-field">
          <label className="enq-picker-label">
            <Clock size={13} aria-hidden="true" />
            <span>Time Slot (IST)</span>
          </label>
          <select
            value={slot}
            disabled={disabled || saving || allPastForDate}
            onChange={(e) => setSlot(e.target.value)}
            className="enq-picker-input"
            aria-label="Follow-up time slot"
          >
            {TIME_SLOTS.map((s) => {
              const past = isSlotPastForDate(date, s.start);
              return (
                <option key={s.key} value={s.key} disabled={past}>
                  {s.label}{past ? ' (Passed)' : ''}
                </option>
              );
            })}
          </select>
        </div>
      </div>

      <div className="enq-picker-actions">
        <button
          type="submit"
          className="enq-btn-schedule"
          disabled={disabled || saving || allPastForDate}
        >
          <Check size={14} aria-hidden="true" />
          <span>{saving ? 'Saving...' : submitLabel}</span>
        </button>
        {onCancelEdit && (
          <button
            type="button"
            className="enq-btn-secondary"
            disabled={saving}
            onClick={onCancelEdit}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
