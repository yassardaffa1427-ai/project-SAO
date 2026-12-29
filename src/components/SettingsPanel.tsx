import React from 'react';
import { motion } from 'motion/react';
import {
  Check,
  ChevronRight,
  Map as MapIcon,
  BarChart2,
  MousePointer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { PanelPosition, TrackingStatus } from '../types';

interface SettingsPanelProps {
  position: PanelPosition;
  tracking: TrackingStatus;
  soundEnabled: boolean;
  cursorTrail: boolean;
  hoveredTarget: string | null;
  pressedTarget: string | null;
  isMoving: boolean;
  onToggleSound: () => void;
  onToggleTrail: () => void;
  onOpenMap: () => void;
  onOpenStats: () => void;
  onCloseMenu: () => void;
  onStartMouseDrag: (e: React.PointerEvent) => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  position,
  tracking,
  soundEnabled,
  cursorTrail,
  hoveredTarget,
  pressedTarget,
  isMoving,
  onToggleSound,
  onToggleTrail,
  onOpenMap,
  onOpenStats,
  onCloseMenu,
  onStartMouseDrag,
}) => {
  const isLost = tracking === 'lost';
  const activeHover = isLost ? null : hoveredTarget;
  const activePress = isLost ? null : pressedTarget;

  const isMoveHovered = activeHover === 'move-handle' && !isMoving;
  const moveLabel = isMoving ? 'RELEASE' : isMoveHovered ? 'PINCH + HOLD' : 'MOVE';

  return (
    <motion.div
      className="settings-group"
      style={{ left: position.x, top: position.y }}
      initial={{ opacity: 0, scale: 0.96, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 10 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Attached launcher & anchor triangle move with the panel */}
      <button
        type="button"
        className="settings-launcher"
        aria-label="Settings active"
        onClick={() => { if (!isLost) onCloseMenu(); }}
        disabled={isLost}
        title="Close Settings"
      >
        <img src="/assets/icon-gear.svg" alt="" width={32} height={32} />
      </button>
      <div className="settings-anchor" aria-hidden="true" />

      <div className={`settings-panel ${isMoving ? 'is-moving' : ''}`} role="dialog" aria-label="Settings menu">
        {/* Header + Move handle (entire header accepts Move hover & pinch) */}
        <div
          className={`settings-header ${isMoveHovered ? 'header-hovered' : ''} ${isMoving ? 'header-moving' : ''}`}
          data-hud-target="move-handle"
          onPointerDown={onStartMouseDrag}
        >
          <div>
            <div className="settings-eyebrow">SYSTEM &nbsp;/&nbsp; 01</div>
            <h2 className="settings-title">Settings</h2>
          </div>

          {!isLost ? (
            <button
              type="button"
              data-hud-target="move-handle"
              className={`move-handle ${isMoveHovered ? 'hovered' : ''} ${isMoving ? 'moving' : ''}`}
              aria-label={moveLabel}
              onPointerDown={(e) => {
                e.stopPropagation();
                onStartMouseDrag(e);
              }}
            >
              <span className="grip-dots" aria-hidden="true">
                <span className="grip-dot" />
                <span className="grip-dot" />
                <span className="grip-dot" />
                <span className="grip-dot" />
                <span className="grip-dot" />
                <span className="grip-dot" />
              </span>
              <span>{moveLabel}</span>
            </button>
          ) : (
            <img
              src="/assets/icon-gear.svg"
              alt=""
              width={32}
              height={32}
              style={{ filter: 'brightness(0) invert(1)', opacity: 0.9 }}
            />
          )}
        </div>

        {/* Sound effects toggle */}
        <button
          type="button"
          data-hud-target="toggle-sound"
          className={`menu-row ${activePress === 'toggle-sound' ? 'pressed' : activeHover === 'toggle-sound' ? 'focused' : ''}`}
          onClick={() => { if (!isLost) onToggleSound(); }}
          disabled={isLost}
          aria-pressed={soundEnabled}
        >
          <span className="row-icon-circle">
            {soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </span>
          <span className="row-label">Sound effects</span>
          <span className={`aether-switch ${soundEnabled ? 'on' : ''}`}>
            {soundEnabled && (
              <span className="aether-switch-check">
                <Check size={14} strokeWidth={3} />
              </span>
            )}
            <span className="aether-switch-thumb" />
          </span>
        </button>

        {/* Cursor trail toggle */}
        <button
          type="button"
          data-hud-target="toggle-trail"
          className={`menu-row ${activePress === 'toggle-trail' ? 'pressed' : activeHover === 'toggle-trail' ? 'focused' : ''}`}
          onClick={() => { if (!isLost) onToggleTrail(); }}
          disabled={isLost}
          aria-pressed={cursorTrail}
        >
          <span className="row-icon-circle">
            <MousePointer size={18} />
          </span>
          <span className="row-label">Cursor trail</span>
          <span className={`aether-switch ${cursorTrail ? 'on' : ''}`}>
            {cursorTrail && (
              <span className="aether-switch-check">
                <Check size={14} strokeWidth={3} />
              </span>
            )}
            <span className="aether-switch-thumb" />
          </span>
        </button>

        {/* Map */}
        <button
          type="button"
          data-hud-target="open-map"
          className={`menu-row ${activePress === 'open-map' ? 'pressed' : activeHover === 'open-map' ? 'focused' : ''}`}
          onClick={() => { if (!isLost) onOpenMap(); }}
          disabled={isLost}
        >
          <span className="row-icon-circle">
            <MapIcon size={19} />
          </span>
          <span className="row-label">Map</span>
          <ChevronRight size={22} className="row-chevron" />
        </button>

        {/* Player Stats */}
        <button
          type="button"
          data-hud-target="open-stats"
          className={`menu-row ${activePress === 'open-stats' ? 'pressed' : activeHover === 'open-stats' ? 'focused' : ''}`}
          onClick={() => { if (!isLost) onOpenStats(); }}
          disabled={isLost}
        >
          <span className="row-icon-circle">
            <BarChart2 size={19} />
          </span>
          <span className="row-label">Player Stats</span>
          <ChevronRight size={22} className="row-chevron" />
        </button>

        {/* Close menu */}
        <button
          type="button"
          data-hud-target="close-menu"
          className={`menu-close-row ${activePress === 'close-menu' ? 'pressed' : activeHover === 'close-menu' ? 'focused' : ''}`}
          onClick={() => { if (!isLost) onCloseMenu(); }}
          disabled={isLost}
        >
          <X size={20} strokeWidth={2.2} />
          <span className="menu-close-label">Close menu</span>
          <span className="menu-pinch-tag">PINCH</span>
        </button>
      </div>
    </motion.div>
  );
};
