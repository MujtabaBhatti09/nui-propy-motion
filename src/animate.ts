import { AnimationCurve, type ViewRef, type Animator } from 'nitro-ui-renderer';

/** Animatable values. All are applied natively on the UI thread. */
export interface MotionValues {
  /** 0–1 */
  opacity?: number;
  /** translateX (pt) */
  x?: number;
  /** translateY (pt) */
  y?: number;
  /** uniform scale */
  scale?: number;
  scaleX?: number;
  scaleY?: number;
  /** degrees */
  rotate?: number;
}

export type EasingName = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut';

export interface Transition {
  /** Seconds. Default 0.3. */
  duration?: number;
  /** Seconds. Default 0. */
  delay?: number;
  /** Curve for timing animations. Default 'easeOut'. Ignored when `spring` is set. */
  easing?: EasingName;
  /** Spring damping ratio (0–1, lower = bouncier). Enables a spring animation. */
  spring?: number;
}

export interface Controls {
  stop(): void;
  /** Resolves after duration + delay (NitroUI Animator has no completion callback). */
  finished: Promise<void>;
}

const CURVES: Record<EasingName, AnimationCurve> = {
  linear: AnimationCurve.Linear,
  easeIn: AnimationCurve.EaseIn,
  easeOut: AnimationCurve.EaseOut,
  easeInOut: AnimationCurve.EaseInOut,
};

/** Track last-applied values per view so partial updates (e.g. only x) keep y/z. */
const state = new WeakMap<ViewRef, Required<Omit<MotionValues, 'scale'>>>();

function current(view: ViewRef) {
  let s = state.get(view);
  if (!s) {
    const t = view.translation, sc = view.scale;
    s = { opacity: view.opacity, x: t.x, y: t.y, scaleX: sc.x, scaleY: sc.y, rotate: view.rotation };
    state.set(view, s);
  }
  return s;
}

/** Instantly applies values to a native view. */
export function setValues(view: ViewRef, v: MotionValues) {
  const s = current(view);
  if (v.opacity !== undefined) { s.opacity = v.opacity; view.opacity = v.opacity; }
  if (v.x !== undefined || v.y !== undefined) {
    if (v.x !== undefined) s.x = v.x;
    if (v.y !== undefined) s.y = v.y;
    view.setTranslation(s.x, s.y, 0);
  }
  if (v.scale !== undefined || v.scaleX !== undefined || v.scaleY !== undefined) {
    s.scaleX = v.scaleX ?? v.scale ?? s.scaleX;
    s.scaleY = v.scaleY ?? v.scale ?? s.scaleY;
    view.setScale(s.scaleX, s.scaleY, 1);
  }
  if (v.rotate !== undefined) { s.rotate = v.rotate; view.setRotation(v.rotate); }
}

/** Animates a native view to `to`. Returns controls with `stop()` and a `finished` promise. */
export function animateView(view: ViewRef, to: MotionValues, t: Transition = {}): Controls {
  const duration = t.duration ?? 0.3;
  const delay = t.delay ?? 0;
  const body = () => setValues(view, to);
  const animator: Animator = t.spring !== undefined
    ? view.animateSpring(duration, t.spring, body)
    : view.animate(duration, CURVES[t.easing ?? 'easeOut'], body);
  animator.startAnimation(delay || undefined);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const finished = new Promise<void>(res => { timer = setTimeout(res, (duration + delay) * 1000); });
  return {
    stop() { animator.stopAnimation(); if (timer) clearTimeout(timer); },
    finished,
  };
}

/** Runs steps one after another. */
export async function sequence(view: ViewRef, steps: (MotionValues & Transition)[]) {
  for (const { duration, delay, easing, spring, ...values } of steps) {
    await animateView(view, values, { duration, delay, easing, spring }).finished;
  }
}
