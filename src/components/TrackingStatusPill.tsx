import React from 'react';
import { TrackingStatus } from '../types';

interface TrackingStatusPillProps {
  status: TrackingStatus;
  style?: React.CSSProperties;
  onClick?: () => void;
  title?: string;
}

const LABELS: Record<TrackingStatus, string> = {
  finding: 'FINDING HAND',
  tracked: 'HAND TRACKED',
  lost: 'HAND LOST',
};

export const TrackingStatusPill: React.FC<TrackingStatusPillProps> = ({
  status,
  style,
  onClick,
  title,
}) => {
  return (
    <button
      type="button"
      className="tracking-pill"
      style={style}
      onClick={onClick}
      title={title}
    >
      <span className={`tracking-dot ${status}`} aria-hidden="true" />
      <span>{LABELS[status]}</span>
    </button>
  );
};
