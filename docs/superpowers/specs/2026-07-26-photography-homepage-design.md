# Photography Homepage Design

## Goal

Replace the current button-based landing page with a minimal photography homepage inspired by the supplied reference: a compact navigation column on the left and one large representative photograph on the right. Preserve the existing `wearable/` site without exposing it from the homepage.

## Confirmed Content

- Site name: `Yuan Shengqi`
- Photography categories: `Landscape`, `City`, and `People`
- Information link: `Notes`, pointing to `notes/notes.html`
- No homepage link to `wearable/`
- Default homepage category: `Landscape`

## Visual Design

The desktop page uses a white/off-white background and a two-column composition. The left column contains the site name, a `Photography` group with the three category controls, and an `Info` group with `Notes`. The right column contains one large 3:2 photograph with a discreet category caption.

The site name uses a Didot-style local font stack (`Didot`, `Bodoni 72`, then a serif fallback). Navigation and captions use a neutral system sans-serif stack. Type sizes remain small and editorial, with generous whitespace and no decorative borders or cards.

The active category is italicized and underlined. Hovering or focusing the main photograph lifts it by approximately 5px, adds a soft diffused shadow, and applies a very small image scale. Transitions last about 360ms and are disabled for users who prefer reduced motion.

On narrow screens, content becomes one column: the site name appears first, the two navigation groups appear below it, and the photograph follows at full width. The mobile photograph uses a taller crop so it remains visually prominent.

## Interaction

1. The homepage initially selects `Landscape` and shows `photos/album-32.jpg`.
2. Selecting a category updates the active navigation state, fades to its representative image, updates the caption, and changes the main image link.
3. Clicking the main image navigates to the matching URL: `photos.html?category=landscape`, `photos.html?category=city`, or `photos.html?category=people`.
4. `photos.html` reads and validates the category query parameter, then shows only the matching photographs in the existing gallery.
5. A missing or unsupported category parameter falls back to the complete visible collection rather than producing an empty page.

Representative images:

- `Landscape`: `photos/album-32.jpg`
- `City`: `photos/album-35.jpg`
- `People`: `photos/album-03.jpg`

## Photo Classification

The existing visible photographs are assigned as follows. Files already renamed with the `n-album-` prefix remain hidden from all collections.

- `Landscape`: 01, 13, 16, 17, 18, 19, 26, 27, 28, 30, 31, 32, 33
- `City`: 07, 09, 10, 11, 12, 14, 15, 20, 21, 29, 34, 35
- `People`: 02, 03, 23, 24, 25, 36

## Code Structure

- `index.html`: semantic homepage structure only.
- `css/style.css`: homepage layout, typography, responsive styles, focus states, and image hover treatment.
- `js/photo-data.js`: the single source of truth for visible photo records, category assignments, labels, and representative images.
- `js/home.js`: homepage category selection, image transition, and destination-link updates.
- `photos.html`: preserves the current album presentation while exposing category context in its subtitle.
- `js/photos.js`: preserves the existing carousel, keyboard, and wheel behavior while consuming shared photo data and applying the query filter.

The shared data file prevents the homepage and album from drifting apart when photographs are added or reclassified.

## Accessibility and Failure Handling

- Category controls are real buttons with an accessible selected state.
- The main image is a real link and receives a visible keyboard focus treatment equivalent to hover.
- The image region announces category changes without announcing purely decorative transitions.
- Images have category-aware alternative text.
- JavaScript exits safely if expected containers are absent.
- Invalid category queries fall back to all visible photographs.
- If a representative image fails, the link and navigation remain usable and the browser displays the image's alternative text.
- `prefers-reduced-motion` removes category and hover motion.

## Verification

- Run JavaScript syntax checks for all edited scripts.
- Serve the repository locally and verify the homepage at desktop and mobile widths.
- Verify each category changes the representative image and main-image destination.
- Open each category URL and verify that every displayed photo belongs to that category.
- Verify missing and invalid category parameters show the full visible collection.
- Verify keyboard navigation, focus styles, previous/next controls, and wheel navigation still work in the gallery.
- Verify `Notes` still opens `notes/notes.html`.
- Verify `index.html` contains no `wearable/` link while `wearable/index.html` remains unchanged and directly accessible.
- Check the browser console for resource and JavaScript errors.

## Out of Scope

- Redesigning the existing gallery beyond category filtering and the category subtitle.
- Adding new photographs or restoring hidden `n-album-` files.
- Editing, deleting, or relocating the `wearable/` site.
- Adding a CV, social links, contact form, or content not requested for this homepage.
