import React, { useState, useRef, useEffect } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { formatIstDateTime } from '../constants/timeSlots';

export default function NotificationBell({
  notifications = [],
  unreadCount = 0,
  onMarkRead,
  onOpenEnquiries
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  return (
    <div className="enq-bell-wrap" ref={wrapRef}>
      <button
        type="button"
        className="enq-bell-btn"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
      >
        <Bell size={18} />
        {unreadCount > 0 && <span className="enq-bell-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>}
      </button>

      {open && (
        <div className="enq-bell-dropdown glossy-card">
          <div className="enq-bell-header">
            <span>Notifications</span>
            {unreadCount > 0 && (
              <button
                type="button"
                className="enq-bell-mark-all"
                onClick={() => onMarkRead('all')}
              >
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>
          <div className="enq-bell-list">
            {notifications.length === 0 ? (
              <p className="enq-bell-empty">No notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  className={`enq-bell-item ${n.read ? '' : 'unread'}`}
                  onClick={() => {
                    if (!n.read) onMarkRead(n.id);
                    setOpen(false);
                    if (onOpenEnquiries) onOpenEnquiries();
                  }}
                >
                  <span className="enq-bell-type">{n.type === 'FOLLOWUP_DUE' ? 'Follow-up Due' : 'New Enquiry'}</span>
                  <span className="enq-bell-msg">{n.message}</span>
                  <span className="enq-bell-time">{formatIstDateTime(n.createdAt)}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
