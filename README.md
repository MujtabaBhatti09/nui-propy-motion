# nui-propy-motion

Native animations for [NitroUI](https://nitro-ui.com). They run on the UI thread through NitroUI's `view.animate` and `view.animateSpring`, so you don't need Reanimated. Every prop from [`nui-propy-wind`](https://github.com/MujtabaBhatti09/nui-propy-wind) works on the animated views too.

It is the NitroUI version of [`rn-propy-motion`](https://github.com/MujtabaBhatti09/rn-propy-motion).


> **New to NitroUI?** NitroUI is new (December 2026). Read the official docs first:
> [Docs](https://nitro-ui.com/docs) · [Installation](https://nitro-ui.com/docs/installation) · [Layout](https://nitro-ui.com/docs/layout) · [Gestures](https://nitro-ui.com/docs/gestures) · [Animations](https://nitro-ui.com/docs/animations)

```bash
bun add nui-propy-motion nui-propy-wind
```

Peer dependencies: `nitro-ui-renderer >= 0.6`, `nui-propy-wind`, `react >= 19`.

## MotionView

```tsx
import { MotionView } from 'nui-propy-motion';

// Entrance preset
<MotionView preset="fadeInUp" p="4" bg="white" rounded="xl">…</MotionView>

// Explicit from → animate (re-animates whenever `animate` changes)
<MotionView from={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: open ? 1 : 0.9 }}
            transition={{ duration: 0.35, spring: 0.7 }} />

// Infinite ping-pong
<MotionView from={{ scale: 1 }} animate={{ scale: 1.08 }} loop transition={{ duration: 0.8, easing: 'easeInOut' }} />
```

| Prop | Type | Description |
|---|---|---|
| `preset` | `fadeIn` `fadeInUp` `fadeInDown` `fadeInLeft` `fadeInRight` `zoomIn` `zoomOut` `popIn` `slideUp` `slideDown` `slideLeft` `slideRight` `spinIn` | Entrance animation |
| `from` | `MotionValues` | Applied instantly on mount |
| `animate` | `MotionValues` | Target values; animates on mount and on change |
| `transition` | `{ duration?, delay?, easing?, spring? }` | Seconds. `easing` is `linear`, `easeIn`, `easeOut` or `easeInOut`. `spring` is a damping ratio from 0 to 1. |
| `loop` | `boolean` | Alternate between `from` and `animate` forever |
| `onAnimationComplete` | `() => void` | Fires after the animation (and after the last loop, if any) |
| `ref` | `MotionHandle` | `{ view, animate(to, t), set(v), sequence(steps) }` |
| …Box props | | Every `nui-propy-wind` utility prop |

`MotionValues` = `{ opacity, x, y, scale, scaleX, scaleY, rotate }`. `rotate` is in degrees.

## useMotion (imperative)

```tsx
import { useMotion } from 'nui-propy-motion';
import { Box, Pressable } from 'nui-propy-wind';

function Shake() {
  const m = useMotion();
  return (
    <Pressable onPress={() => m.sequence([
      { x: -10, duration: 0.05 }, { x: 10, duration: 0.05 }, { x: -6, duration: 0.05 }, { x: 0, duration: 0.05 },
    ])}>
      <Box ref={m.ref} p="4" bg="red.500" rounded="lg" />
    </Pressable>
  );
}
```

## SwipeableBox

```tsx
<SwipeableBox onSwipeLeft={reject} onSwipeRight={accept} swipeThreshold={120} w="80" h="96" bg="white" rounded="2xl" shadow="lg">
  …
</SwipeableBox>
```

It uses a native `PanGestureRecognizer`. The card follows your finger and tilts. A swipe triggers when the drag passes the threshold or is fast enough. The card then flies off, or with `dismissOnSwipe={false}` springs back.

## Low-level API

- `animateView(view, to, transition)` returns `{ stop(), finished: Promise }`.
- `setValues(view, values)` applies values instantly.
- `sequence(view, steps)` runs animations in order.
- `presets` is the preset table, which you can extend or read.

`view` is a NitroUI native view, from a `ref` or from a gesture callback's second argument.

## Notes

- NitroUI's `Animator` has no completion callback, so `finished` and `onAnimationComplete` run on a timer of duration + delay.
- Animatable values are limited to what NitroUI animates natively: opacity and transforms. To animate layout such as width or height, change state, or animate `scale`.

## License

MIT © Mujtaba Bhatti
