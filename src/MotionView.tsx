import { useEffect, useImperativeHandle, useMemo, useRef, type ReactNode } from 'react';
import { PanGestureRecognizer, GestureRecognizerState, type ViewRef } from 'nitro-ui-renderer';
import { Box, type BoxProps } from 'nui-propy-wind';
import { animateView, setValues, sequence, type MotionValues, type Transition, type Controls } from './animate';

export type PresetName =
  | 'fadeIn' | 'fadeInUp' | 'fadeInDown' | 'fadeInLeft' | 'fadeInRight'
  | 'zoomIn' | 'zoomOut' | 'popIn' | 'slideUp' | 'slideDown' | 'slideLeft' | 'slideRight' | 'spinIn';

/** Entrance presets: [from, to, transition]. */
export const presets: Record<PresetName, [MotionValues, MotionValues, Transition]> = {
  fadeIn: [{ opacity: 0 }, { opacity: 1 }, { duration: 0.3 }],
  fadeInUp: [{ opacity: 0, y: 24 }, { opacity: 1, y: 0 }, { duration: 0.4 }],
  fadeInDown: [{ opacity: 0, y: -24 }, { opacity: 1, y: 0 }, { duration: 0.4 }],
  fadeInLeft: [{ opacity: 0, x: -24 }, { opacity: 1, x: 0 }, { duration: 0.4 }],
  fadeInRight: [{ opacity: 0, x: 24 }, { opacity: 1, x: 0 }, { duration: 0.4 }],
  zoomIn: [{ opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1 }, { duration: 0.3 }],
  zoomOut: [{ opacity: 0, scale: 1.15 }, { opacity: 1, scale: 1 }, { duration: 0.3 }],
  popIn: [{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }, { duration: 0.5, spring: 0.55 }],
  slideUp: [{ y: 400 }, { y: 0 }, { duration: 0.45, spring: 0.85 }],
  slideDown: [{ y: -400 }, { y: 0 }, { duration: 0.45, spring: 0.85 }],
  slideLeft: [{ x: 400 }, { x: 0 }, { duration: 0.45, spring: 0.85 }],
  slideRight: [{ x: -400 }, { x: 0 }, { duration: 0.45, spring: 0.85 }],
  spinIn: [{ opacity: 0, rotate: -90, scale: 0.7 }, { opacity: 1, rotate: 0, scale: 1 }, { duration: 0.5 }],
};

export interface MotionHandle {
  /** The underlying native view (undefined before mount). */
  view: ViewRef | undefined;
  animate(to: MotionValues, t?: Transition): Controls | undefined;
  set(values: MotionValues): void;
  sequence(steps: (MotionValues & Transition)[]): Promise<void>;
}

export type MotionViewProps = Omit<BoxProps, 'ref'> & {
  /** Entrance preset. `from` / `animate` / `transition` override parts of it. */
  preset?: PresetName;
  /** Values applied instantly on mount. */
  from?: MotionValues;
  /** Target values. Animates on mount and whenever they change. */
  animate?: MotionValues;
  transition?: Transition;
  /** Ping-pong between `from` and `animate` forever. */
  loop?: boolean;
  onAnimationComplete?: () => void;
  ref?: React.Ref<MotionHandle>;
  children?: ReactNode;
};

/** Box that animates natively (UI thread) with NitroUI view.animate / animateSpring. */
export function MotionView({
  preset, from, animate, transition, loop, onAnimationComplete, ref, ...box
}: MotionViewProps) {
  const viewRef = useRef<ViewRef | undefined>(undefined);
  const p = preset ? presets[preset] : undefined;
  const fromV = { ...p?.[0], ...from };
  const toV = { ...p?.[1], ...animate };
  const tr = { ...p?.[2], ...transition };
  const key = JSON.stringify([toV, tr, loop]);
  const done = useRef(onAnimationComplete);
  done.current = onAnimationComplete;

  useImperativeHandle(ref, () => ({
    get view() { return viewRef.current; },
    animate: (to, t) => (viewRef.current ? animateView(viewRef.current, to, t) : undefined),
    set: v => { if (viewRef.current) setValues(viewRef.current, v); },
    sequence: steps => (viewRef.current ? sequence(viewRef.current, steps) : Promise.resolve()),
  }), []);

  const mounted = useRef(false);
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    if (!mounted.current) { setValues(view, fromV); mounted.current = true; }
    let cancelled = false;
    let ctl: Controls | undefined;
    const run = async () => {
      let forward = true;
      do {
        ctl = animateView(view, forward ? toV : fromV, tr);
        await ctl.finished;
        forward = !forward;
      } while (loop && !cancelled);
      if (!cancelled) done.current?.();
    };
    run();
    return () => { cancelled = true; ctl?.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <Box {...(box as BoxProps)} ref={viewRef} />;
}

/** Imperative hook: attach `ref` to any NitroUI view (or Box), then call `animate`. */
export function useMotion() {
  const ref = useRef<ViewRef | undefined>(undefined);
  return useMemo(() => ({
    ref,
    animate: (to: MotionValues, t?: Transition) => (ref.current ? animateView(ref.current, to, t) : undefined),
    set: (v: MotionValues) => { if (ref.current) setValues(ref.current, v); },
    sequence: (steps: (MotionValues & Transition)[]) => (ref.current ? sequence(ref.current, steps) : Promise.resolve()),
  }), []);
}

// ─── SwipeableBox ─────────────────────────────────────────────────────────────

export type SwipeableBoxProps = Omit<BoxProps, 'ref'> & {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  /** Distance in pt to trigger a swipe. Default 120. */
  swipeThreshold?: number;
  /** Fly off-screen on swipe instead of springing back. Default true. */
  dismissOnSwipe?: boolean;
  children?: ReactNode;
};

/** Horizontal swipe card (Tinder-style) driven by a native PanGestureRecognizer. */
export function SwipeableBox({
  onSwipeLeft, onSwipeRight, swipeThreshold = 120, dismissOnSwipe = true, gestureRecognizers, ...box
}: SwipeableBoxProps) {
  const cb = useRef({ onSwipeLeft, onSwipeRight, swipeThreshold, dismissOnSwipe });
  cb.current = { onSwipeLeft, onSwipeRight, swipeThreshold, dismissOnSwipe };

  const pan = useMemo(() => {
    const g = new PanGestureRecognizer();
    g.onPan = (r, view) => {
      const parent = view.parent ?? view;
      const { x } = r.translation(parent);
      if (r.state === GestureRecognizerState.Changed) {
        setValues(view as ViewRef, { x, rotate: x / 20 });
      } else if (r.state === GestureRecognizerState.Ended || r.state === GestureRecognizerState.Cancelled) {
        const { swipeThreshold: th, dismissOnSwipe: dismiss } = cb.current;
        const vx = r.velocity(parent).x;
        const passed = Math.abs(x) > th || Math.abs(vx) > 800;
        if (passed && r.state === GestureRecognizerState.Ended) {
          const dir = x + vx * 0.1 > 0 ? 1 : -1;
          if (dismiss) animateView(view as ViewRef, { x: dir * 600, rotate: dir * 30, opacity: 0 }, { duration: 0.25 });
          else animateView(view as ViewRef, { x: 0, rotate: 0 }, { duration: 0.4, spring: 0.6 });
          (dir > 0 ? cb.current.onSwipeRight : cb.current.onSwipeLeft)?.();
        } else {
          animateView(view as ViewRef, { x: 0, rotate: 0 }, { duration: 0.4, spring: 0.6 });
        }
      }
    };
    return g;
  }, []);

  return <Box {...(box as BoxProps)} gestureRecognizers={[pan, ...(gestureRecognizers ?? [])]} />;
}
