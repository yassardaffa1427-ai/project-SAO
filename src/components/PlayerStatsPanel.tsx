import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, BarChart2 } from 'lucide-react';
import { PLAYER_STATS_SAMPLE, TrackingStatus } from '../types';
import { formatPlayerDisplayName } from '../utils/geometry';

interface PlayerStatsPanelProps {
  playerName: string;
  tracking: TrackingStatus;
  hoveredTarget: string | null;
  pressedTarget: string | null;
  onBack: () => void;
}

export const PlayerStatsPanel: React.FC<PlayerStatsPanelProps> = ({
  playerName,
  tracking,
  hoveredTarget,
  pressedTarget,
  onBack,
}) => {
  const isLost = tracking === 'lost';
  const activeHover = isLost ? null : hoveredTarget;
  const activePress = isLost ? null : pressedTarget;
  const { hp, stamina, sp, exp, level, nextLevel, leftAttributes, rightAttributes } =
    PLAYER_STATS_SAMPLE;

  const hpPct = (hp.current / hp.max) * 100;
  const staminaPct = (stamina.current / stamina.max) * 100;
  const spPct = (sp.current / sp.max) * 100;
  const expPct = (exp.current / exp.max) * 100;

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
        <BarChart2 size={24} strokeWidth={2} />
      </div>

      <section className="detail-panel" aria-label="Player Stats">
        <div className="detail-header">
          <h2 className="detail-title">{formatPlayerDisplayName(playerName)}</h2>
          <span className="detail-badge">LV. &nbsp;{level}</span>
        </div>

        <div className="stats-body">
          {/* Vitals */}
          <div className="vital-rows">
            <div className="vital-row">
              <span className="vital-label">HP</span>
              <div className="vital-track">
                <div
                  className="vital-fill"
                  style={{ width: `${hpPct}%`, background: 'var(--aether-mint)' }}
                />
              </div>
              <span className="vital-value">
                {hp.current} / {hp.max}
              </span>
            </div>

            <div className="vital-row">
              <span className="vital-label">Stamina</span>
              <div className="vital-track">
                <div
                  className="vital-fill"
                  style={{ width: `${staminaPct}%`, background: 'var(--aether-gold)' }}
                />
              </div>
              <span className="vital-value">
                {stamina.current} / {stamina.max}
              </span>
            </div>

            <div className="vital-row">
              <span className="vital-label">SP</span>
              <div className="vital-track">
                <div
                  className="vital-fill"
                  style={{ width: `${spPct}%`, background: 'var(--aether-mist)' }}
                />
              </div>
              <span className="vital-value">
                {sp.current} / {sp.max}
              </span>
            </div>
          </div>

          {/* Silhouette & 6 Attributes */}
          <div className="stats-middle">
            <div className="attr-col">
              {leftAttributes.map((attr) => (
                <div className="attr-row" key={attr.key} title={attr.label}>
                  <span className="attr-key">{attr.key}</span>
                  <span className="attr-val">{attr.value}</span>
                </div>
              ))}
            </div>

            <div className="silhouette-wrap">
              <img
                src="/assets/character-silhouette.svg"
                alt="Character silhouette"
                width={192}
                height={192}
              />
            </div>

            <div className="attr-col">
              {rightAttributes.map((attr) => (
                <div className="attr-row" key={attr.key} title={attr.label}>
                  <span className="attr-key">{attr.key}</span>
                  <span className="attr-val">{attr.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="stats-rule" />

          {/* EXP */}
          <div className="exp-block">
            <div className="exp-header">
              <span className="exp-label">EXP &nbsp;/&nbsp; LV. {nextLevel}</span>
              <span className="exp-val">
                {exp.current.toLocaleString()} / {exp.max.toLocaleString()}
              </span>
            </div>
            <div className="vital-track">
              <div
                className="vital-fill"
                style={{ width: `${expPct}%`, background: 'var(--aether-gold)' }}
              />
            </div>
          </div>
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
