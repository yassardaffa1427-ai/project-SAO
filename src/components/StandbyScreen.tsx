import React from 'react';
import { motion } from 'motion/react';
import { ChevronsDown } from 'lucide-react';
import { TrackingStatus } from '../types';

interface StandbyScreenProps {
  tracking: TrackingStatus;
  hoveredTarget: string | null;
  isTwoFingers: boolean;
  swipeProgress: number;
  onOpenSettings: () => void;
}

export const StandbyScreen: React.FC<StandbyScreenProps> = ({
  tracking,
  hoveredTarget,
  isTwoFingers,
  swipeProgress,
  onOpenSettings,
}) => {
  const isBlocked = tracking === 'lost';
  const subtitle =
    tracking === 'finding'
      ? 'Raise your hand in front of the camera'
      : tracking === 'lost'
        ? 'Show your hand to the camera to resume.'
        : isTwoFingers
          ? 'Two fingers detected — swipe down now'
          : 'Swipe down with two fingers';

  return (
    <motion.button
      type="button"
      data-hud-target="open-settings"
      className={`standby-prompt ${
        !isBlocked && (hoveredTarget === 'open-settings' || isTwoFingers) ? 'hovered' : ''
      }`}
      onClick={() => {
        if (!isBlocked) onOpenSettings();
      }}
      disabled={isBlocked}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
    >
      <ChevronsDown size={30} strokeWidth={2.2} className="standby-prompt-icon" />
      <div style={{ flex: 1 }}>
        <div className="standby-prompt-title">Open settings</div>
        <div className="standby-prompt-sub">{subtitle}</div>
      </div>

      {!isBlocked && swipeProgress > 0.02 && (
        <div
          className="standby-swipe-bar"
          style={{ width: `${Math.round(swipeProgress * 100)}%` }}
          aria-hidden="true"
        />
      )}
    </motion.button>
  );
};
