# Progress
Working notes so a fresh context can pick up. Newest state first.

## How to work here
- `~/.claude/skills/usage-gate/scripts/usage_gate.py --max-percent 90` before big tasks. On exit 10: commit, update this file, run `sleep <sleep_seconds>` as a background command, then continue.
- Every code commit includes a `prompts/` entry (hook enforces it). Never edit old entries.
- User said: go wild until told to stop. Do not stop to ask.

## Done
- Q1-Q15 scenes, all with unit + e2e tests. 236 unit tests, 44 e2e (about 11 min).
- Tides scene (`core/tides.ts`, `scenes/tides.ts`): equilibrium tide only, and the text says so.
- Size line-up scene (`core/lineup.ts`, `render/lineup.ts`, `scenes/sizes.ts`).
- Search box (`core/find.ts`, `ui/search.ts`) and exact-view links (`core/link.ts`).
- 26 deep-sky objects, two black holes with real light bending, 15-stop tour (`data/deepsky.ts`, `render/deepsky.ts`, `render/blackhole.ts`).
- Motion scenes under "More to explore": Moon phases, seasons, retrograde, pole star, star drift, light time (`src/scenes/motion.ts`, `src/render/lines.ts`).
- Contact-sheet review of every view at 1280x800 and a phone check.

## Known limits
- This machine's headless browser renders in software. Frame rates here mean nothing; the real iGPU has not been measured.
- Eclipse shadows are off whenever bodies are enlarged (by design).
- Phases of Phobos, Deimos, Titan and all exoplanets are arbitrary; periods and distances are real.
- Nebulae and clusters have no motion data, so they are hidden whenever the star clock is off today.
- 47 Tucanae is drawn about 60% of its true half-light size (King 1962 formula). The Magellanic Cloud magnitudes and the tilts of the Whirlpool and Large Cloud were entered from memory and have no source yet.
- quality=high was checked at 480x300 only: too slow for software rendering at full size.
- Line-up star radii: Rigel and Pollux have no source yet; Betelgeuse, Arcturus and VY CMa were matched to secondary lists only.

## Next
- Measure frame rates on a real GPU (needs the user).
- Source the remaining from-memory values listed above.
- More of the Local Group; why the Moon looks big on the horizon.
