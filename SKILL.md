---
name: nui-propy-motion
description: Animate NitroUI views natively (UI thread) with MotionView presets, from/animate transitions, springs, loops, useMotion sequences and SwipeableBox. Use when a project depends on nui-propy-motion or needs animation in NitroUI (there is no Reanimated in NitroUI).
---

# nui-propy-motion: agent guide

## Rules

- **Never import Reanimated or Animated in NitroUI.** Use this package.
- **Only these values animate:** `opacity`, `x`, `y`, `scale`, `scaleX`, `scaleY` and `rotate` (degrees). Width, height and colour don't animate.
- **Durations are in SECONDS** (0.3), not ms.
- `spring` is a damping ratio from 0 to 1 (0.5 is bouncy, 0.9 is smooth). Setting it switches to a spring animation.
- `MotionView` accepts every `nui-propy-wind` utility prop (`p`, `bg`, `rounded`, etc.).

## Recipes

```tsx
import { MotionView, useMotion, SwipeableBox } from 'nui-propy-motion';

<MotionView preset="fadeInUp" transition={{ delay: i * 0.05 }}>…</MotionView>          // staggered list item
<MotionView animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>▼</MotionView>  // chevron
<MotionView from={{ opacity: 0.4 }} animate={{ opacity: 1 }} loop transition={{ duration: 0.8 }} /> // pulse / skeleton

// Bottom sheet: an overlay plus a slide-up panel (NitroUI has no Modal)
{open && (
  <Box absolute inset="0">
    <MotionView preset="fadeIn" absolute inset="0" bg="#00000066" />
    <MotionView preset="slideUp" absolute bottom="0" w="100%" bg="white" roundedT="3xl" p="6">…</MotionView>
  </Box>
)}

// Imperative
const m = useMotion();
<Box ref={m.ref} />;  m.animate({ scale: 1.1 }, { spring: 0.5 });  await m.sequence([{ x: 10, duration: 0.05 }, { x: 0, duration: 0.05 }]);
```

Presets: `fadeIn fadeInUp fadeInDown fadeInLeft fadeInRight zoomIn zoomOut popIn slideUp slideDown slideLeft slideRight spinIn`.

For exit animations, call `ref.current.animate({ opacity: 0 }).finished.then(() => setOpen(false))` and only unmount after that.

Official NitroUI docs (check here for any API not covered above): https://nitro-ui.com/docs
