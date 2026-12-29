import {
  LAUNCHER_OFFSET_X,
  PanelPosition,
  SETTINGS_PANEL_H,
  SETTINGS_PANEL_W,
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from '../types';

const MARGIN = 16;
const RESET_BAR_RIGHT_X = 708;
const RESET_BAR_TOP_Y = 698;

export function clampSettingsPosition(pos: PanelPosition): PanelPosition {
  const minX = MARGIN - LAUNCHER_OFFSET_X; // launcher stays inside left margin
  const maxX = STAGE_WIDTH - SETTINGS_PANEL_W - MARGIN;
  const clampedX = Math.min(Math.max(pos.x, minX), maxX);

  const minY = MARGIN;
  // Keep Reset bar uncovered when panel overlaps its horizontal span
  const overlapsResetBar = clampedX < RESET_BAR_RIGHT_X;
  const bottomLimit = overlapsResetBar
    ? RESET_BAR_TOP_Y - SETTINGS_PANEL_H
    : STAGE_HEIGHT - SETTINGS_PANEL_H - MARGIN;
  const maxY = Math.max(minY, bottomLimit);

  return {
    x: Math.round(clampedX),
    y: Math.round(Math.min(Math.max(pos.y, minY), maxY)),
  };
}

export function formatPlayerDisplayName(rawName: string): string {
  if (!rawName) return 'PLAYER';
  return rawName.charAt(0).toUpperCase() + rawName.slice(1).toLowerCase();
}
