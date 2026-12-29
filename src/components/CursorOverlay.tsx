import React from 'react';
import { Check } from 'lucide-react';
import { CursorPoint } from '../types';

interface CursorOverlayProps {
  x: number;
  y: number;
  visible: boolean;
  isPinching: boolean;
  showTrail: boolean;
  trail: CursorPoint[];
}

export const CursorOverlay: React.FC<CursorOverlayProps> = ({
  x,
  y,
  visible,
  isPinching,
  showTrail,
  trail,
}) => {
  if (!visible) return null;
  const now = performance.now();

  return (
    <div className="cursor-layer" aria-hidden="true">
      {showTrail &&
        trail.map((pt, idx) => {
          const age = now - pt.timestamp;
          const life = Math.max(0, 1 - age / 320);
          if (life <= 0) return null;
          const size = 6 + life * 14;
          return (
            <div
              key={`${pt.timestamp}-${idx}`}
              className="cursor-trail-dot"
              style={{
                left: pt.x,
                top: pt.y,
                width: size,
                height: size,
                opacity: life * 0.45,
              }}
            />
          );
        })}

      <div
        className={`hand-cursor ${isPinching ? 'pinch' : 'point'}`}
        style={{ left: x, top: y }}
      >
        {isPinching ? (
          <Check size={20} strokeWidth={2.8} color="#FFC044" />
        ) : (
          <div className="hand-cursor-core" />
        )}
      </div>
    </div>
  );
};
