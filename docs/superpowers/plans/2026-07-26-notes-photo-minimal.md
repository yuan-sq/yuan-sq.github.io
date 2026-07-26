# Notes and Photo Minimal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the Notes index and Photo gallery as responsive black-and-white editorial pages matching the homepage.

**Architecture:** Both pages load one new local `css/interior.css` stylesheet containing shared design tokens and page-specific layouts. Notes becomes static semantic index markup; Photo keeps `js/photos.js` and its existing generated gallery controls unchanged.

**Tech Stack:** HTML5, CSS3, vanilla JavaScript, Node.js built-in test runner.

---

### Task 1: Add page contracts

**Files:**
- Modify: `tests/site-contract.test.js`

- [ ] Add assertions that both pages load `css/interior.css`, avoid Tailwind/Font Awesome/Google Fonts, expose their semantic page hooks, and retain gallery script hooks.
- [ ] Run `node --test tests/*.test.js` and confirm the new assertions fail because the old pages still use their former styling.

### Task 2: Rebuild the Notes index

**Files:**
- Modify: `notes/notes.html`
- Create: `css/interior.css`
- Test: `tests/site-contract.test.js`

- [ ] Replace Tailwind markup and scripts with a masthead, introduction, and six-row semantic list while preserving every existing `href`, `target`, and `rel` value.
- [ ] Add shared paper/ink tokens, typography, focus states, ruled rows, arrow motion, responsive layout, and reduced-motion handling to `css/interior.css`.
- [ ] Run `node --test tests/*.test.js` and confirm the Notes contract passes.

### Task 3: Restyle the Photo gallery

**Files:**
- Modify: `photos.html`
- Modify: `css/interior.css`
- Test: `tests/site-contract.test.js`

- [ ] Remove the embedded black-and-gold CSS and external fonts from `photos.html`, then load the shared local stylesheet without changing script order or gallery IDs.
- [ ] Style the existing `.stage`, `.photo-frame`, `.nav-button`, `.photo-meta`, `.dock`, and `.dock-item` hooks as a light flat gallery with responsive controls and a soft image hover shadow.
- [ ] Run `node --test tests/*.test.js` and `node --check js/photos.js` and confirm both pass.

### Task 4: Browser verification

**Files:**
- Verify: `notes/notes.html`
- Verify: `photos.html`

- [ ] Start `python3 -m http.server 8000`, request both page URLs plus `css/interior.css`, and confirm HTTP 200 responses.
- [ ] Inspect both pages at desktop and mobile widths, exercise Photo previous/next navigation, and check the browser console for resource or JavaScript errors.
