import { useCallback, useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { CameraMode, TrackingStatus } from '../types';

export interface StagePoint {
  x: number;
  y: number;
}

export interface HandTelemetry {
  tracking: TrackingStatus;
  x: number;
  y: number;
  isPinching: boolean;
  isTwoFingers: boolean;
  swipeProgress: number; // 0..1 visual progress while swiping down
  swipeDownTrigger: number;
  landmarks: StagePoint[] | null;
}

interface UseHandTrackingOptions {
  enabled: boolean;
  stageWidth: number;
  stageHeight: number;
  onTelemetry: (t: HandTelemetry) => void;
}

const PINCH_ENTER_RATIO = 0.34;
const PINCH_EXIT_RATIO = 0.48;
const SMOOTHING = 0.42;

/**
 * Maps normalized MediaPipe landmark (0..1) onto the live viewport stage,
 * matching CSS `object-fit: cover` + `transform: scaleX(-1)`.
 */
function mapLandmarkToStage(
  nx: number,
  ny: number,
  videoWidth: number,
  videoHeight: number,
  stageW: number,
  stageH: number
): StagePoint {
  const vw = videoWidth || 16;
  const vh = videoHeight || 9;
  const coverScale = Math.max(stageW / vw, stageH / vh);
  const renderedW = vw * coverScale;
  const renderedH = vh * coverScale;
  const offsetX = (renderedW - stageW) / 2;
  const offsetY = (renderedH - stageH) / 2;

  return {
    x: (1 - nx) * renderedW - offsetX,
    y: ny * renderedH - offsetY,
  };
}

export function useHandTracking({
  enabled,
  stageWidth,
  stageHeight,
  onTelemetry,
}: UseHandTrackingOptions) {
  const [cameraMode, setCameraMode] = useState<CameraMode>('idle');
  const [tracking, setTracking] = useState<TrackingStatus>('finding');
  const [errorText, setErrorText] = useState<string | null>(null);

  const stageSizeRef = useRef({ w: stageWidth, h: stageHeight });
  stageSizeRef.current = { w: stageWidth, h: stageHeight };

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef(-1);

  const smoothPosRef = useRef({ x: stageWidth / 2, y: stageHeight / 2 });
  const isPinchingRef = useRef(false);
  const hadHandRef = useRef(false);
  const swipeMinYRef = useRef<number | null>(null);
  const swipeMinTimeRef = useRef(0);
  const lastTwoFingerTimeRef = useRef(0);
  const swipeCooldownRef = useRef(0);
  const swipeCountRef = useRef(0);

  const onTelemetryRef = useRef(onTelemetry);
  onTelemetryRef.current = onTelemetry;

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraMode('idle');
    hadHandRef.current = false;
    isPinchingRef.current = false;
  }, []);

  const startCamera = useCallback(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraMode('unavailable');
      setErrorText('Camera is not available on this device.');
      return;
    }

    setCameraMode('requesting');
    setErrorText(null);
    setTracking('finding');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      if (!landmarkerRef.current) {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm'
        );
        landmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 1,
        });
      }

      setCameraMode('active');
    } catch (err) {
      stopCamera();
      const domErr = err as DOMException;
      if (domErr?.name === 'NotAllowedError' || domErr?.name === 'PermissionDeniedError') {
        setCameraMode('denied');
        setErrorText('Camera permission denied. You can retry or continue with mouse.');
      } else {
        setCameraMode('unavailable');
        setErrorText('Could not start camera. You can retry or continue with mouse.');
      }
    }
  }, [stopCamera]);

  useEffect(() => {
    if (!enabled) {
      stopCamera();
    }
  }, [enabled, stopCamera]);

  useEffect(() => {
    if (cameraMode !== 'active') return;

    const loop = () => {
      const video = videoRef.current;
      const landmarker = landmarkerRef.current;

      if (video && landmarker && video.readyState >= 2) {
        const now = performance.now();
        if (video.currentTime !== lastVideoTimeRef.current) {
          lastVideoTimeRef.current = video.currentTime;
          const result = landmarker.detectForVideo(video, now);
          const hand = result.landmarks?.[0];

          if (hand && hand.length >= 21) {
            hadHandRef.current = true;
            setTracking('tracked');

            const vw = video.videoWidth;
            const vh = video.videoHeight;
            const { w: sw, h: sh } = stageSizeRef.current;
            const stageLandmarks = hand.map((lm) => mapLandmarkToStage(lm.x, lm.y, vw, vh, sw, sh));
            const indexTip = stageLandmarks[8];
            const thumbTip = stageLandmarks[4];

            // Scale-invariant pinch ratio normalized by palm size (wrist 0 -> middle MCP 9)
            const palmSize = Math.max(
              Math.hypot(hand[0].x - hand[9].x, hand[0].y - hand[9].y),
              0.08
            );
            const pinchDist = Math.hypot(hand[4].x - hand[8].x, hand[4].y - hand[8].y);
            const pinchRatio = pinchDist / palmSize;

            if (!isPinchingRef.current && pinchRatio < PINCH_ENTER_RATIO) {
              isPinchingRef.current = true;
            } else if (isPinchingRef.current && pinchRatio > PINCH_EXIT_RATIO) {
              isPinchingRef.current = false;
            }

            // Use pinch midpoint while pinching so cursor stays rock-steady during drag
            const targetX = isPinchingRef.current
              ? (indexTip.x + thumbTip.x) * 0.5
              : indexTip.x;
            const targetY = isPinchingRef.current
              ? (indexTip.y + thumbTip.y) * 0.5
              : indexTip.y;

            smoothPosRef.current.x += (targetX - smoothPosRef.current.x) * SMOOTHING;
            smoothPosRef.current.y += (targetY - smoothPosRef.current.y) * SMOOTHING;

            // Robust two-finger pose (angle-invariant using wrist-to-joint distances)
            const dWrist = (idx: number) =>
              Math.hypot(hand[idx].x - hand[0].x, hand[idx].y - hand[0].y);
            const indexExtended = dWrist(8) > dWrist(6) * 1.1;
            const middleExtended = dWrist(12) > dWrist(10) * 1.1;
            const ringCurled = dWrist(16) < dWrist(12) * 0.84 || dWrist(16) < dWrist(14) * 1.05;
            const pinkyCurled = dWrist(20) < dWrist(12) * 0.82 || dWrist(20) < dWrist(18) * 1.05;
            const isTwoFingers =
              !isPinchingRef.current && indexExtended && middleExtended && ringCurled && pinkyCurled;

            const SWIPE_THRESHOLD = 0.11;
            let swipeProgress = 0;

            if (isTwoFingers) {
              lastTwoFingerTimeRef.current = now;
            }

            const withinTwoFingerGrace = isTwoFingers || now - lastTwoFingerTimeRef.current < 180;

            if (withinTwoFingerGrace && now > swipeCooldownRef.current) {
              const midY = (hand[8].y + hand[12].y) * 0.5;
              if (
                swipeMinYRef.current === null ||
                midY < swipeMinYRef.current ||
                now - swipeMinTimeRef.current > 650
              ) {
                swipeMinYRef.current = midY;
                swipeMinTimeRef.current = now;
              }
              const deltaY = midY - swipeMinYRef.current;
              swipeProgress = Math.max(0, Math.min(1, deltaY / SWIPE_THRESHOLD));

              if (deltaY >= SWIPE_THRESHOLD) {
                swipeCountRef.current += 1;
                swipeMinYRef.current = null;
                swipeCooldownRef.current = now + 950;
                swipeProgress = 1;
              }
            } else if (!withinTwoFingerGrace) {
              swipeMinYRef.current = null;
              swipeProgress = 0;
            }

            onTelemetryRef.current({
              tracking: 'tracked',
              x: smoothPosRef.current.x,
              y: smoothPosRef.current.y,
              isPinching: isPinchingRef.current,
              isTwoFingers,
              swipeProgress,
              swipeDownTrigger: swipeCountRef.current,
              landmarks: stageLandmarks,
            });
          } else {
            const nextStatus: TrackingStatus = hadHandRef.current ? 'lost' : 'finding';
            setTracking(nextStatus);
            isPinchingRef.current = false;
            swipeMinYRef.current = null;
            onTelemetryRef.current({
              tracking: nextStatus,
              x: smoothPosRef.current.x,
              y: smoothPosRef.current.y,
              isPinching: false,
              isTwoFingers: false,
              swipeProgress: 0,
              swipeDownTrigger: swipeCountRef.current,
              landmarks: null,
            });
          }
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [cameraMode]);

  useEffect(() => {
    return () => {
      stopCamera();
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
    };
  }, [stopCamera]);

  return {
    videoRef,
    cameraMode,
    tracking,
    errorText,
    startCamera,
    stopCamera,
  };
}
