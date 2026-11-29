# Credits Fish Building Exit (The Act of Killing Homage)

## Summary
Replaced the floating exit door in the credits `coworkers` cut with a torn-off, zero-gravity concrete fish building inspired by *The Act of Killing*, paired with a subtle magenta-plum space sky and a cleaner exit sign without the `All CC0` label.

## Key Changes
- **New fish building exit** (`src/render/scene/orbit/credits/fish-exit.ts`):
  - Renders the weathered dark-green concrete fish building floating in zero-g with dangling broken concrete pillars and rebar.
  - Uses ThorVG gradients, clipping masks, and screen blending for the red dorsal fin, clipped golden-amber scale band, yellow lit windows that brighten as commuters enter, hollow teal glass eye, and round concrete mouth tunnel with a subtle warm tungsten entry pulse.
  - Splits rendering into `drawFishExitBack` and `drawFishExitFront` so commuters and the card reader slip cleanly inside the tunnel mouth before dropping from `FISH_DROP` toward Earth's night-side cities.
  - Keeps the floating `Home (Earth)` / `집 (지구)` exit sign while removing the `All CC0` subtitle.
- **Magenta space sky** (`src/render/scene/orbit/credits/scenery.ts`):
  - Updated `space()` to a deep magenta-plum to midnight-blue gradient with a soft screen-blended magenta nebula glow and lavender-tinted stars.
- **Coworkers cut integration** (`src/render/scene/orbit/credits/coworkers.ts`):
  - Routed commuters and the card reader to `fishMouthPoint(u)` and descended them from `FISH_DROP`.
  - Adjusted `PERSON` and `CHAIR` positions so they drift cleanly beside the floating fish building without overlapping it.
- **i18n & tests** (`src/i18n.ts`, `tests/ending-credits.test.mjs`):
  - Removed the unused `credits.allCc0` translation key.
  - Updated ending credits tests to assert `credits.home` is displayed and `CC0` is absent on the exit sign.

## Verification
- `npm run typecheck` — passed
- `npm run lint` — passed (`0` errors, `0` warnings)
- `npm test` — all tests passed
- `npm run build` — production bundle built cleanly
