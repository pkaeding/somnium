---
session: "d74a464d"
timestamp: "2026-12-22T03:39:27Z"
model: claude-opus-5-6
sequence: 3
---

[Continuation of session — see sequence 1 for full chain]

## Assistant

## Key decisions

**Render in kilometres, compute in AU**: three.js' logarithmic depth is linear
below one unit, so with AU as the unit everything near a planet would z-fight.
Positions are subtracted from the eye in doubles, then handed over in km.

**Orbits rebuilt around the eye each frame**: a fixed 512-point ellipse misses
Earth by thousands of km up close. Points bunch at the planet so the line always
meets it.

**Bake the Milky Way while still, march it live while moving**: same shader both
ways, so flying out of the disc is seamless and looking around stays cheap.

**Analytic eclipse shadows**: the surface shader compares the Sun's disc and the
occluder's disc in angle space. Shadow maps cannot resolve a 100 km umbra from a
light 150 million km away. Shadows switch off when bodies are enlarged, since
enlarged bodies would show an eclipse every month.

**Software rendering in tests**: this machine's headless browser has no GPU
access, so screenshots are valid but frame rates measured here mean nothing.
