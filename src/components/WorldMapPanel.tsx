import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Map as MapIcon } from 'lucide-react';
import { TrackingStatus } from '../types';

interface WorldMapPanelProps {
  tracking: TrackingStatus;
  hoveredTarget: string | null;
  pressedTarget: string | null;
  onBack: () => void;
}

export const WorldMapPanel: React.FC<WorldMapPanelProps> = ({
  tracking,
  hoveredTarget,
  pressedTarget,
  onBack,
}) => {
  const isLost = tracking === 'lost';
  const activeHover = isLost ? null : hoveredTarget;
  const activePress = isLost ? null : pressedTarget;

  return (
    <motion.div
      className="detail-group"
      style={{ left: 212, top: 116 }}
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -10 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <button
        type="button"
        className="settings-launcher-detail"
        onClick={() => { if (!isLost) onBack(); }}
        disabled={isLost}
        aria-label="Back to Settings"
        data-hud-target="back-to-settings-launcher"
      >
        <img src="/assets/icon-gear.svg" alt="" width={32} height={32} />
      </button>

      <div className="section-badge-detail" aria-hidden="true">
        <MapIcon size={24} strokeWidth={2} />
      </div>

      <section className="detail-panel" aria-label="World Map">
        <div className="detail-header">
          <h2 className="detail-title">World Map</h2>
          <span className="detail-badge">ZONE 01</span>
        </div>

        <div className="map-canvas">
          <img
            src="/assets/map-contours.svg"
            alt="Skyreach Isles contour map with dashed route connecting West Gate, Harbor, and Citadel"
            className="map-contours-img"
            width={480}
            height={366}
          />
          <span className="map-north">N</span>
          <span className="map-tag" style={{ left: 60, top: 85 }}>
            West Gate
          </span>
          <span className="map-tag" style={{ left: 253, top: 62 }}>
            Citadel
          </span>
          <span className="map-tag" style={{ left: 264, top: 257 }}>
            Harbor
          </span>
          <span className="map-tag you" style={{ left: 220, top: 170 }}>
            YOU
          </span>
        </div>

        <div className="map-region-row">
          <span className="map-region-name">Skyreach Isles</span>
          <span className="map-region-tag">CURRENT REGION</span>
        </div>

        <button
          type="button"
          data-hud-target="back-to-settings"
          className={`menu-close-row ${activePress === 'back-to-settings' ? 'pressed' : activeHover === 'back-to-settings' ? 'focused' : ''}`}
          onClick={() => { if (!isLost) onBack(); }}
          disabled={isLost}
        >
          <ArrowLeft size={20} strokeWidth={2.2} />
          <span className="menu-close-label">Back to Settings</span>
          <span className="menu-pinch-tag">PINCH</span>
        </button>
      </section>
    </motion.div>
  );
};
