import React from 'react';
import { Lock, RotateCw, ArrowLeft, ArrowRight, MoreVertical } from 'lucide-react';

export default function BrowserFrame({ url = 'https://portal.stepwaytrainings.in/account', onBack, onForward, onRefresh, children }) {
  return (
    <div className="browser-window-shell">
      {/* Browser Bar */}
      <div className="browser-top-bar">
        <div className="browser-traffic-lights">
          <span className="traffic-dot red" />
          <span className="traffic-dot yellow" />
          <span className="traffic-dot green" />
        </div>

        <div className="browser-nav-arrows">
          <button type="button" className="nav-arrow-btn" onClick={onBack} title="Back">
            <ArrowLeft size={13} />
          </button>
          <button type="button" className="nav-arrow-btn" onClick={onForward} title="Forward">
            <ArrowRight size={13} />
          </button>
        </div>

        <div className="browser-address-bar">
          <Lock size={12} className="url-lock-icon" />
          <span className="url-text">{url}</span>
        </div>

        <div className="browser-actions-right">
          <button type="button" className="url-action-btn" onClick={onRefresh} title="Reload">
            <RotateCw size={12} />
          </button>
          <button type="button" className="url-action-btn" title="Options">
            <MoreVertical size={13} />
          </button>
        </div>
      </div>

      {/* Browser Content */}
      <div className="browser-viewport">
        {children}
      </div>
    </div>
  );
}

