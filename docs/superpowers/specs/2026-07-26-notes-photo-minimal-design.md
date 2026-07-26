# Notes and Photo Minimal Design

## Goal

Bring `notes/notes.html` and `photos.html` into the same black-and-white editorial system as the homepage without changing their destinations or the gallery controls.

## Shared Visual Language

- Off-white paper background, near-black text, muted grey metadata, and hairline dividers.
- Didot/Bodoni-style serif for the site name and large page titles; the same neutral system sans-serif stack as the homepage for navigation and metadata.
- Generous whitespace, no gradients, colored icons, rounded cards, ornamental frames, or external font/style dependencies.
- Underline/translation interactions for text links and a restrained lift/shadow response for photographic content.
- Visible keyboard focus, reduced-motion support, and one-column mobile layouts.

## Notes Page

The page is an editorial index. A compact masthead links back to the homepage. Below it, a left introduction column holds the title and collection description, while the right column lists all six note collections as full-width rows separated by thin rules. Each row keeps its current destination, exposes whether it is local or external, and uses a number plus a small arrow instead of a colored icon.

## Photo Page

The existing category filtering, previous/next buttons, keyboard navigation, wheel navigation, and five nearby thumbnails remain unchanged. The black-and-gold gallery is restyled as a light exhibition page: small masthead, serif `Photos` title, unornamented image stage, square outline controls, simple counter, and a flat thumbnail strip. The active image receives the same soft hover shadow language as the homepage.

## Files

- `notes/notes.html`: semantic notes index markup and unchanged link destinations.
- `photos.html`: semantic gallery shell with all presentation moved out of the document.
- `css/interior.css`: shared tokens and page-specific Notes/Photo layouts.
- `js/photos.js`: existing gallery behavior remains the source of generated viewer markup.
- `tests/site-contract.test.js`: static contracts for local assets, semantic hooks, responsive styles, and preserved gallery behavior.

## Verification

- Run the Node test suite and JavaScript syntax checks.
- Serve locally and open `/notes/notes.html` and `/photos.html?category=landscape`.
- Confirm local assets return HTTP 200, both layouts remain usable at desktop/mobile widths, and the gallery controls still work.
