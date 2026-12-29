import {
  LAUNCHER_OFFSET_X,
  PanelPosition,
  SETTINGS_PANEL_H,
  SETTINGS_PANEL_W,
} from '../types';

const MARGIN = 16;

export function clampSettingsPosition(
  pos: PanelPosition,
  viewportW: number,
  viewportH: number
): PanelPosition {
  const launcherMargin = viewportW < 640 ? MARGIN : MARGIN - LAUNCHER_OFFSET_X;
  const minX = Math.min(launcherMargin, Math.max(MARGIN, viewportW - SETTINGS_PANEL_W - MARGIN));
  const maxX = Math.max(minX, viewportW - SETTINGS_PANEL_W - MARGIN);
  const clampedX = Math.min(Math.max(pos.x, minX), maxX);

  const minY = MARGIN;
  const resetBarRight = Math.min(680, viewportW * 0.72);
  const resetBarHeight = 96;
  const overlapsResetBar = clampedX < resetBarRight;
  const bottomLimit = overlapsResetBar
    ? viewportH - SETTINGS_PANEL_H - resetBarHeight
    : viewportH - SETTINGS_PANEL_H - MARGIN;
  const maxY = Math.max(minY, bottomLimit);

  return {
    x: Math.round(clampedX),
    y: Math.round(Math.min(Math.max(pos.y, minY), maxY)),
  };
}

export function getDefaultSettingsPosition(viewportW: number, viewportH: number): PanelPosition {
  const idealX = viewportW < 640 ? 16 : Math.min(212, Math.max(128, Math.round(viewportW * 0.14)));
  const idealY = Math.max(76, Math.round((viewportH - SETTINGS_PANEL_H) / 2));
  return clampSettingsPosition({ x: idealX, y: idealY }, viewportW, viewportH);
}

export function formatPlayerDisplayName(rawName: string): string {
  if (!rawName) return 'PLAYER';
  return rawName.charAt(0).toUpperCase() + rawName.slice(1).toLowerCase();
}
