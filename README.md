# Somnium: a dream of the night sky

A night sky you can fly through. One to-scale universe in the browser, from
standing in a field on Earth to looking down on the whole galaxy, built to
answer questions like *why do we only see one side of the Moon?* and *what is
the cloudy stripe in the sky?*

Named after *Somnium* ("The Dream"), Johannes Kepler's story of a journey to the
Moon, published in 1634, which describes how the sky looks from there.

**See it: <https://pkaeding.github.io/somnium/>**

```bash
npm install
npm run dev        # then open the address it prints
```

| Do | How |
|---|---|
| Look around / zoom | Drag / scroll (or arrow keys and + −) |
| Go to something | Click its label, or double-click it |
| Pause time | Space |
| Hide the panels | H |
| Link to a scene | Copy the address, e.g. `#scene=perseids` |
| Force a quality level | `?q=low`, `?q=medium` or `?q=high` |

## Working on it
```bash
npm test           # science and logic, about a second
npm run e2e        # every scene in a real browser, several minutes
npm run data       # rebuild public/data from the raw catalogues
node scripts/shots.mjs perseids   # screenshots of a scene (needs `npm run preview`)
git config core.hooksPath .githooks   # once per clone: requires a prompt log entry with code
```

## Publishing
The build is a folder of plain files with relative paths, so any static host will do.
For GitHub Pages: push to a repository, then choose **GitHub Actions** under
Settings > Pages > Source. `.github/workflows/pages.yml` tests, builds and publishes
each push to `main`. The credits panel on the page is made from `docs/CREDITS.md`;
several of the data licences require it.

- [docs/SPEC.md](docs/SPEC.md): what it is for and how it is put together
- [docs/PROGRESS.md](docs/PROGRESS.md): what is done and what is next
- [docs/CREDITS.md](docs/CREDITS.md): where the data and images come from
- [prompts/](prompts): the prompts that produced the code ([method](https://jackdanger.com/promptlog/))
