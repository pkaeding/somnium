# Progress
Working notes so a fresh context can pick up. Newest state first.

## How to work here
- `~/.claude/skills/usage-gate/scripts/usage_gate.py --max-percent 90` before big tasks. On exit 10: commit, update this file, run `sleep <sleep_seconds>` as a background command, then continue.
- Every code commit includes a `prompts/` entry (hook enforces it). Never edit old entries.
- User said: go wild until told to stop. Do not stop to ask.

## Done
- Q1-Q15 scenes, all with unit + e2e tests. 100 unit tests, 24 e2e.
- Motion scenes under "More to explore": Moon phases, seasons, retrograde, pole star, star drift, light time (`src/scenes/motion.ts`, `src/render/lines.ts`).
- Contact-sheet review of every view at 1280x800 and a phone check.

## Known limits
- This machine's headless browser renders in software. Frame rates here mean nothing; the real iGPU has not been measured.
- Eclipse shadows are off whenever bodies are enlarged (by design).
- Phases of Phobos, Deimos, Titan and all exoplanets are arbitrary; periods and distances are real.

## Next
- Deep-sky objects, black hole, other galaxies (feature branch).
- Search box; look at quality=high; share link to exact view.
