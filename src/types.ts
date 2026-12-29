export type Screen = 'name' | 'standby' | 'settings' | 'map' | 'stats';

export type TrackingStatus = 'finding' | 'tracked' | 'lost';

export type CameraMode = 'idle' | 'requesting' | 'active' | 'denied' | 'unavailable';

export interface PanelPosition {
  x: number;
  y: number;
}

export interface CursorPoint {
  x: number;
  y: number;
  timestamp: number;
}

export interface HandFrameState {
  tracking: TrackingStatus;
  cursorX: number; // in 1440x810 stage coordinates
  cursorY: number;
  isPinching: boolean;
  isPointing: boolean;
  isTwoFingers: boolean;
  source: 'camera' | 'mouse';
}

export const STAGE_WIDTH = 1440;
export const STAGE_HEIGHT = 810;

export const DEFAULT_SETTINGS_POS: PanelPosition = { x: 212, y: 152 };
export const SETTINGS_PANEL_W = 416;
export const SETTINGS_PANEL_H = 508;
export const LAUNCHER_OFFSET_X = -108; // 104 - 212
export const LAUNCHER_OFFSET_Y = 120;  // 272 - 152
export const LAUNCHER_SIZE = 80;

export const DETAIL_PANEL_W = 480;
export const DETAIL_PANEL_H = 576;

export const PLAYER_STATS_SAMPLE = {
  level: 12,
  nextLevel: 13,
  hp: { current: 184, max: 200 },
  stamina: { current: 160, max: 200 },
  sp: { current: 115, max: 150 },
  exp: { current: 720, max: 1000 },
  leftAttributes: [
    { key: 'ATK', label: 'Serangan', value: 30 },
    { key: 'STR', label: 'Kekuatan', value: 18 },
    { key: 'VIT', label: 'Vitalitas', value: 16 },
  ],
  rightAttributes: [
    { key: 'DEF', label: 'Pertahanan', value: 29 },
    { key: 'AGI', label: 'Kelincahan', value: 21 },
    { key: 'DEX', label: 'Ketangkasan', value: 14 },
  ],
};
