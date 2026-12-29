import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { Camera, CameraOff, Check, ChevronsDown, Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import { CursorPoint, PanelPosition, Screen, TrackingStatus } from './types';
import { clampSettingsPosition, getDefaultSettingsPosition } from './utils/geometry';
import { playUiSound } from './utils/sound';
import { EnterNameScreen } from './components/EnterNameScreen';
import { StandbyScreen } from './components/StandbyScreen';
import { SettingsPanel } from './components/SettingsPanel';
import { WorldMapPanel } from './components/WorldMapPanel';
import { PlayerStatsPanel } from './components/PlayerStatsPanel';
import { TrackingStatusPill } from './components/TrackingStatusPill';
import { CursorOverlay } from './components/CursorOverlay';
import { HandTelemetry, StagePoint, useHandTracking } from './hooks/useHandTracking';

const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8],       // Index
  [5, 9], [9, 10], [10, 11], [11, 12],  // Middle
  [9, 13], [13, 14], [14, 15], [15, 16],// Ring
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20], // Pinky & Palm
];

function drawHandSkeleton(
  ctx: CanvasRenderingContext2D,
  landmarks: StagePoint[] | null,
  isPinching: boolean,
  width: number,
  height: number
) {
  ctx.clearRect(0, 0, width, height);
  if (!landmarks || landmarks.length < 21) return;

  const accent = isPinching ? '#FFC044' : '#79E2BD';

  // Connections
  ctx.save();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = isPinching ? 'rgba(255, 192, 68, 0.85)' : 'rgba(121, 226, 189, 0.78)';
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [a, b] of HAND_CONNECTIONS) {
    ctx.moveTo(landmarks[a].x, landmarks[a].y);
    ctx.lineTo(landmarks[b].x, landmarks[b].y);
  }
  ctx.stroke();

  // Pinch bridge between thumb tip (4) and index tip (8)
  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];
  if (isPinching) {
    ctx.beginPath();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#FFC044';
    ctx.moveTo(thumbTip.x, thumbTip.y);
    ctx.lineTo(indexTip.x, indexTip.y);
    ctx.stroke();
  }

  // Joint dots
  for (let i = 0; i < landmarks.length; i++) {
    const pt = landmarks[i];
    const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
    const radius = i === 8 || i === 4 ? 6 : isTip ? 4.5 : 3.5;

    ctx.beginPath();
    ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = i === 8 || (isPinching && i === 4) ? accent : '#F6F6ED';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#101D2B';
    ctx.stroke();
  }

  // Highlight ring around tracked index fingertip
  ctx.beginPath();
  ctx.arc(indexTip.x, indexTip.y, isPinching ? 16 : 13, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = accent;
  ctx.stroke();
  ctx.restore();
}

export default function App() {
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1440,
    height: typeof window !== 'undefined' ? window.innerHeight : 810,
  }));
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [screen, setScreen] = useState<Screen>('name');
  const [playerName, setPlayerName] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [cursorTrail, setCursorTrail] = useState(false);
  const [settingsPos, setSettingsPos] = useState<PanelPosition>(() =>
    getDefaultSettingsPosition(
      typeof window !== 'undefined' ? window.innerWidth : 1440,
      typeof window !== 'undefined' ? window.innerHeight : 810
    )
  );
  const [hasMovedPanel, setHasMovedPanel] = useState(false);

  const [demoTracking, setDemoTracking] = useState<TrackingStatus>('tracked');

  const [cursor, setCursor] = useState({ x: 488, y: 310, visible: false, isPinching: false });
  const [twoFingerUi, setTwoFingerUi] = useState({ active: false, progress: 0 });
  const [trail, setTrail] = useState<CursorPoint[]>([]);
  const [hoveredTarget, setHoveredTarget] = useState<string | null>(null);
  const [pressedTarget, setPressedTarget] = useState<string | null>(null);
  const [isMoving, setIsMoving] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const skeletonCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragOffsetRef = useRef<PanelPosition>({ x: 0, y: 0 });
  const isMovingRef = useRef(false);
  const prevPinchRef = useRef(false);
  const requireOpenBeforePinchRef = useRef(false);
  const lastHoveredRef = useRef<{ target: string | null; time: number }>({ target: null, time: 0 });
  const lastSwipeCountRef = useRef(0);
  const screenRef = useRef<Screen>('name');
  screenRef.current = screen;

  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;

  const settingsPosRef = useRef(settingsPos);
  settingsPosRef.current = settingsPos;

  // Full-screen responsive viewport tracking
  useEffect(() => {
    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setViewport({ width: w, height: h });
      setSettingsPos((prev) => clampSettingsPosition(prev, w, h));
    };
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    window.addEventListener('resize', onResize);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('resize', onResize);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  // Push cursor trail points periodically while enabled
  const appendTrail = useCallback(
    (x: number, y: number) => {
      if (!cursorTrail) return;
      const now = performance.now();
      setTrail((prev) => [...prev.filter((p) => now - p.timestamp < 320), { x, y, timestamp: now }]);
    },
    [cursorTrail]
  );

  useEffect(() => {
    if (!cursorTrail) {
      setTrail([]);
    }
  }, [cursorTrail]);

  // Actions
  const openSettings = useCallback(() => {
    setScreen('settings');
    setPressedTarget(null);
    playUiSound('open', soundEnabled);
  }, [soundEnabled]);

  const closeSettings = useCallback(() => {
    setIsMoving(false);
    isMovingRef.current = false;
    setScreen('standby');
    setPressedTarget(null);
    playUiSound('close', soundEnabled);
  }, [soundEnabled]);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      playUiSound(next ? 'toggleOn' : 'toggleOff', true);
      return next;
    });
  }, []);

  const toggleTrail = useCallback(() => {
    setCursorTrail((prev) => {
      const next = !prev;
      playUiSound(next ? 'toggleOn' : 'toggleOff', soundEnabled);
      return next;
    });
  }, [soundEnabled]);

  const openMap = useCallback(() => {
    setIsMoving(false);
    isMovingRef.current = false;
    setScreen('map');
    setPressedTarget(null);
    playUiSound('select', soundEnabled);
  }, [soundEnabled]);

  const openStats = useCallback(() => {
    setIsMoving(false);
    isMovingRef.current = false;
    setScreen('stats');
    setPressedTarget(null);
    playUiSound('select', soundEnabled);
  }, [soundEnabled]);

  const backToSettings = useCallback(() => {
    setScreen('settings');
    setPressedTarget(null);
    playUiSound('close', soundEnabled);
  }, [soundEnabled]);

  const resetPosition = useCallback(() => {
    const { width, height } = viewportRef.current;
    setSettingsPos(getDefaultSettingsPosition(width, height));
    setHasMovedPanel(false);
    playUiSound('drop', soundEnabled);
  }, [soundEnabled]);

  const triggerTarget = useCallback(
    (target: string) => {
      switch (target) {
        case 'open-settings':
          openSettings();
          break;
        case 'toggle-sound':
          toggleSound();
          break;
        case 'toggle-trail':
          toggleTrail();
          break;
        case 'open-map':
          openMap();
          break;
        case 'open-stats':
          openStats();
          break;
        case 'close-menu':
          closeSettings();
          break;
        case 'back-to-settings':
        case 'back-to-settings-launcher':
          backToSettings();
          break;
        case 'reset-pos':
          resetPosition();
          break;
        default:
          break;
      }
    },
    [openSettings, toggleSound, toggleTrail, openMap, openStats, closeSettings, backToSettings, resetPosition]
  );

  // Hit test directly in live viewport coordinates
  const hitTestStagePoint = useCallback((clientX: number, clientY: number): string | null => {
    const el = document.elementFromPoint(clientX, clientY);
    const targetEl = el?.closest('[data-hud-target]') as HTMLElement | null;
    return targetEl?.dataset.hudTarget ?? null;
  }, []);

  // Hand tracking telemetry handler
  const handleTelemetry = useCallback(
    (t: HandTelemetry) => {
      const ctx = skeletonCanvasRef.current?.getContext('2d');
      if (ctx) {
        drawHandSkeleton(ctx, t.landmarks, t.isPinching, viewportRef.current.width, viewportRef.current.height);
      }

      if (t.tracking === 'lost' || t.tracking === 'finding') {
        if (isMovingRef.current) {
          isMovingRef.current = false;
          setIsMoving(false);
        }
        setHoveredTarget(null);
        setPressedTarget(null);
        setTwoFingerUi({ active: false, progress: 0 });
        setCursor((c) => ({ ...c, visible: false, isPinching: false }));
        requireOpenBeforePinchRef.current = true;
        prevPinchRef.current = false;
        return;
      }

      if (screenRef.current === 'standby') {
        setTwoFingerUi({ active: t.isTwoFingers, progress: t.swipeProgress });
      }

      // Swipe down opens Settings from Standby (single trigger per swipe)
      if (t.swipeDownTrigger !== lastSwipeCountRef.current) {
        lastSwipeCountRef.current = t.swipeDownTrigger;
        if (screenRef.current === 'standby') {
          setTwoFingerUi({ active: false, progress: 0 });
          openSettings();
        }
      }

      setCursor({ x: t.x, y: t.y, visible: screenRef.current !== 'name', isPinching: t.isPinching });
      appendTrail(t.x, t.y);

      // Recovery guard: after tracking returns, wait until hand is open before accepting pinch
      if (requireOpenBeforePinchRef.current) {
        if (!t.isPinching) {
          requireOpenBeforePinchRef.current = false;
        }
        prevPinchRef.current = t.isPinching;
        return;
      }

      const wasPinching = prevPinchRef.current;
      prevPinchRef.current = t.isPinching;

      // Active hand drag
      if (isMovingRef.current) {
        if (t.isPinching) {
          const { width, height } = viewportRef.current;
          setHasMovedPanel(true);
          setSettingsPos(
            clampSettingsPosition(
              {
                x: t.x - dragOffsetRef.current.x,
                y: t.y - dragOffsetRef.current.y,
              },
              width,
              height
            )
          );
          return;
        } else {
          // Released
          isMovingRef.current = false;
          setIsMoving(false);
          playUiSound('drop', soundEnabled);
          return;
        }
      }

      const target = hitTestStagePoint(t.x, t.y);
      const now = performance.now();
      if (target) {
        lastHoveredRef.current = { target, time: now };
      }
      setHoveredTarget(target);

      // Use 200ms grace memory so slight fingertip dip while closing pinch never misses the target
      const effectiveTarget =
        target ?? (now - lastHoveredRef.current.time < 200 ? lastHoveredRef.current.target : null);

      if (t.isPinching && !wasPinching && effectiveTarget) {
        if (effectiveTarget === 'move-handle' && screenRef.current === 'settings') {
          isMovingRef.current = true;
          setIsMoving(true);
          dragOffsetRef.current = {
            x: t.x - settingsPosRef.current.x,
            y: t.y - settingsPosRef.current.y,
          };
          playUiSound('select', soundEnabled);
        } else {
          setPressedTarget(effectiveTarget);
          triggerTarget(effectiveTarget);
        }
      } else if (!t.isPinching && wasPinching) {
        setPressedTarget(null);
      }
    },
    [appendTrail, hitTestStagePoint, openSettings, soundEnabled, triggerTarget]
  );

  const { videoRef, cameraMode, tracking: camTracking, errorText, startCamera, stopCamera } =
    useHandTracking({
      enabled: true,
      stageWidth: viewport.width,
      stageHeight: viewport.height,
      onTelemetry: handleTelemetry,
    });

  // Start live camera preview automatically on mount
  useEffect(() => {
    startCamera();
  }, [startCamera]);

  // Clear skeleton canvas whenever camera stops
  useEffect(() => {
    if (cameraMode !== 'active') {
      const ctx = skeletonCanvasRef.current?.getContext('2d');
      ctx?.clearRect(0, 0, viewportRef.current.width, viewportRef.current.height);
    }
  }, [cameraMode]);

  const activeTracking: TrackingStatus = cameraMode === 'active' ? camTracking : demoTracking;

  // Mouse pointer drag for Settings panel
  const handleStartMouseDrag = (e: React.PointerEvent) => {
    if (activeTracking === 'lost') return;
    if (e.button !== 0) return;

    isMovingRef.current = true;
    setIsMoving(true);
    dragOffsetRef.current = {
      x: e.clientX - settingsPosRef.current.x,
      y: e.clientY - settingsPosRef.current.y,
    };
    playUiSound('select', soundEnabled);
  };

  // Global mouse move & up inside stage
  const handlePointerMove = (e: React.PointerEvent) => {
    if (cameraMode === 'active') return;
    const sx = e.clientX;
    const sy = e.clientY;

    if (activeTracking === 'lost') {
      setCursor((c) => ({ ...c, visible: false }));
      setHoveredTarget(null);
      return;
    }

    if (screen !== 'name') {
      setCursor((c) => ({ ...c, x: sx, y: sy, visible: true }));
      appendTrail(sx, sy);
    }

    if (isMovingRef.current) {
      setHasMovedPanel(true);
      setSettingsPos(
        clampSettingsPosition(
          {
            x: sx - dragOffsetRef.current.x,
            y: sy - dragOffsetRef.current.y,
          },
          viewportRef.current.width,
          viewportRef.current.height
        )
      );
      return;
    }

    const target = hitTestStagePoint(sx, sy);
    setHoveredTarget(target);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (cameraMode === 'active' || activeTracking === 'lost') return;
    if (e.button !== 0) return;
    setCursor((c) => ({ ...c, isPinching: true }));
    if (hoveredTarget && hoveredTarget !== 'move-handle') {
      setPressedTarget(hoveredTarget);
    }
  };

  const handlePointerUp = () => {
    if (cameraMode === 'active') return;
    setCursor((c) => ({ ...c, isPinching: false }));
    setPressedTarget(null);
    if (isMovingRef.current) {
      isMovingRef.current = false;
      setIsMoving(false);
      playUiSound('drop', soundEnabled);
    }
  };

  const handlePointerLeave = () => {
    if (cameraMode === 'active') return;
    setCursor((c) => ({ ...c, visible: false, isPinching: false }));
    setHoveredTarget(null);
    setPressedTarget(null);
    if (isMovingRef.current) {
      isMovingRef.current = false;
      setIsMoving(false);
    }
  };

  const handleConfirmName = (confirmedName: string) => {
    setPlayerName(confirmedName);
    setScreen('standby');
    if (cameraMode === 'idle' || cameraMode === 'denied' || cameraMode === 'unavailable') {
      startCamera();
    }
  };

  const toggleDemoLost = () => {
    if (cameraMode === 'active') return;
    setDemoTracking((prev) => {
      const next = prev === 'lost' ? 'tracked' : 'lost';
      if (next === 'lost' && isMovingRef.current) {
        isMovingRef.current = false;
        setIsMoving(false);
      }
      if (next === 'lost') {
        setHoveredTarget(null);
        setPressedTarget(null);
        playUiSound('error', soundEnabled);
      } else {
        playUiSound('open', soundEnabled);
      }
      return next;
    });
  };

  const showMoveBar = screen === 'settings' && activeTracking !== 'lost' && (isMoving || hasMovedPanel);
  const showTopLeftPill = screen !== 'name' && !showMoveBar;

  return (
    <div className="viewport-shell">
      <div
        ref={stageRef}
        className="stage-frame"
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
      >
        {/* Dark fallback backdrop when camera is off/loading */}
        <div className="camera-stage-bg" aria-hidden="true" />

        {/* Real-time mirrored webcam preview filling 100% of the viewport */}
        <video
          ref={videoRef}
          className="camera-live-video"
          playsInline
          muted
          style={{ opacity: cameraMode === 'active' ? 1 : 0 }}
        />

        {/* Real-time hand skeleton & landmark tracking overlay */}
        <canvas
          ref={skeletonCanvasRef}
          className="hand-skeleton-canvas"
          width={viewport.width}
          height={viewport.height}
        />

        {cameraMode !== 'active' && (
          <div className="camera-placeholder-hint">
            <strong>
              {cameraMode === 'requesting' ? 'INITIALIZING CAMERA...' : 'CAMERA PREVIEW OFF'}
            </strong>
            <span>
              {errorText ??
                'Allow camera access to view live hand tracking, or use mouse control.'}
            </span>
          </div>
        )}

        {/* Camera utility controls */}
        <div className="camera-utility">
          {cameraMode === 'active' ? (
            <button
              type="button"
              className="cam-btn active"
              onClick={stopCamera}
              title="Stop camera and switch to mouse control"
            >
              <Camera size={14} />
              <span>Stop Cam</span>
            </button>
          ) : cameraMode === 'requesting' ? (
            <span className="cam-btn">Starting camera...</span>
          ) : (
            <button
              type="button"
              className={`cam-btn ${cameraMode === 'denied' || cameraMode === 'unavailable' ? 'warn' : ''}`}
              onClick={startCamera}
              title={errorText ?? 'Enable webcam hand tracking'}
            >
              {cameraMode === 'denied' || cameraMode === 'unavailable' ? (
                <RotateCcw size={14} />
              ) : (
                <CameraOff size={14} />
              )}
              <span>
                {cameraMode === 'denied' || cameraMode === 'unavailable'
                  ? 'Retry Camera'
                  : 'Enable Camera'}
              </span>
            </button>
          )}
          <button
            type="button"
            className="cam-btn"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>

        {/* Top-left Tracking Status Pill */}
        {showTopLeftPill && (
          <TrackingStatusPill
            status={activeTracking}
            style={{ left: 32, top: 24 }}
            onClick={toggleDemoLost}
            title={
              cameraMode === 'active'
                ? 'Live webcam hand tracking'
                : 'Click to simulate Hand Lost / Resume'
            }
          />
        )}

        {/* Active Screens */}
        <AnimatePresence mode="wait">
          {screen === 'name' && (
            <EnterNameScreen
              key="name"
              initialName={playerName}
              soundEnabled={soundEnabled}
              onConfirm={handleConfirmName}
            />
          )}

          {screen === 'standby' && (
            <StandbyScreen
              key="standby"
              tracking={activeTracking}
              hoveredTarget={hoveredTarget}
              isTwoFingers={twoFingerUi.active}
              swipeProgress={twoFingerUi.progress}
              onOpenSettings={openSettings}
            />
          )}

          {screen === 'settings' && (
            <SettingsPanel
              key="settings"
              position={settingsPos}
              tracking={activeTracking}
              soundEnabled={soundEnabled}
              cursorTrail={cursorTrail}
              hoveredTarget={hoveredTarget}
              pressedTarget={pressedTarget}
              isMoving={isMoving}
              onToggleSound={toggleSound}
              onToggleTrail={toggleTrail}
              onOpenMap={openMap}
              onOpenStats={openStats}
              onCloseMenu={closeSettings}
              onStartMouseDrag={handleStartMouseDrag}
            />
          )}

          {screen === 'map' && (
            <WorldMapPanel
              key="map"
              tracking={activeTracking}
              hoveredTarget={hoveredTarget}
              pressedTarget={pressedTarget}
              onBack={backToSettings}
            />
          )}

          {screen === 'stats' && (
            <PlayerStatsPanel
              key="stats"
              playerName={playerName}
              tracking={activeTracking}
              hoveredTarget={hoveredTarget}
              pressedTarget={pressedTarget}
              onBack={backToSettings}
            />
          )}
        </AnimatePresence>

        {/* Bottom Contextual Bar */}
        {screen !== 'name' && screen !== 'standby' && activeTracking === 'lost' && (
          <div className="tracking-lost-banner" role="alert">
            <span className="tracking-dot lost" aria-hidden="true" />
            <span>Show your hand to the camera to resume.</span>
          </div>
        )}

        {screen !== 'name' && screen !== 'standby' && activeTracking === 'finding' && (
          <div className="tracking-lost-banner" role="status">
            <span className="tracking-dot finding" aria-hidden="true" />
            <span>Raise your hand in front of the camera to begin.</span>
          </div>
        )}

        {showMoveBar && (
          <>
            <div className="move-bottom-bar">
              <div className="move-bottom-text">
                {isMoving
                  ? 'Drag the panel to position it. Release to place it.'
                  : 'Panel position saved for this session.'}
              </div>
              <button
                type="button"
                data-hud-target="reset-pos"
                className="move-reset-btn"
                onClick={resetPosition}
              >
                Reset
              </button>
            </div>
            <TrackingStatusPill
              status={activeTracking}
              style={{ right: 32, bottom: 36 }}
              onClick={toggleDemoLost}
            />
          </>
        )}

        {screen === 'settings' && activeTracking === 'tracked' && !showMoveBar && (
          <div className="controls-hint-bar">
            <span className="hint-item">
              <span className="hint-icon">
                <ChevronsDown size={20} strokeWidth={2.2} />
              </span>
              Swipe to open
            </span>
            <span className="hint-item">
              <span className="hint-icon">
                <span
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: '50%',
                    border: '2px solid var(--aether-gold)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <span
                    style={{
                      width: 4,
                      height: 4,
                      borderRadius: '50%',
                      background: 'var(--aether-gold)',
                    }}
                  />
                </span>
              </span>
              Point to aim
            </span>
            <span className="hint-item">
              <span className="hint-icon">
                <Check size={18} strokeWidth={2.6} />
              </span>
              Pinch to select
            </span>
          </div>
        )}

        {/* Cursor & Trail Overlay */}
        <CursorOverlay
          x={cursor.x}
          y={cursor.y}
          visible={screen !== 'name' && activeTracking === 'tracked' && cursor.visible && cameraMode === 'active'}
          isPinching={cursor.isPinching}
          showTrail={cursorTrail}
          trail={trail}
        />

        {/* Mouse-mode Trail (only when Cursor trail switch is ON) */}
        {cameraMode !== 'active' && cursorTrail && screen !== 'name' && activeTracking === 'tracked' && (
          <div className="cursor-layer" aria-hidden="true">
            {trail.map((pt, idx) => {
              const age = performance.now() - pt.timestamp;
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
                    opacity: life * 0.42,
                  }}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
