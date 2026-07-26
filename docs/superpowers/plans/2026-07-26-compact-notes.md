# Compact Notes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the Notes page into a compact single-column directory containing only Chinese course titles and arrows.

**Architecture:** Keep the current semantic ordered list and every link destination. Simplify each row's markup in `notes/notes.html`, then narrow the Notes-only layout rules in `css/interior.css`; Photo rules remain untouched.

**Tech Stack:** HTML5, CSS3, Node.js built-in test runner.

---

### Task 1: Define the compact Notes contract

**Files:**
- Modify: `tests/site-contract.test.js`

- [ ] Add a test asserting exactly six `.note-row` links remain and `.note-number`, `.note-description`, and `.note-kind` are absent from Notes markup.
- [ ] Assert the shared stylesheet contains the compact Notes width and two-column row definition.
- [ ] Run `node --test tests/site-contract.test.js`; expect failure because metadata and the old layout are still present.

### Task 2: Simplify content and layout

**Files:**
- Modify: `notes/notes.html`
- Modify: `css/interior.css`
- Test: `tests/site-contract.test.js`

- [ ] In every `.note-row`, keep only `<span class="note-title">…</span>` and `<span class="note-arrow" aria-hidden="true">↗</span>`.
- [ ] Change `.notes-layout` to `width: min(840px, 100%)` and a block layout; change `.note-row` to a compact two-column grid with a smaller minimum height.
- [ ] Remove obsolete Notes-only rules for the former introduction and row metadata.
- [ ] Run `node --test tests/*.test.js` and expect all tests to pass.
- [ ] Run `git diff --check` and expect no whitespace errors.

### Task 3: Responsive browser verification

**Files:**
- Verify: `notes/notes.html`

- [ ] Load `/notes/notes.html` through the local server at 1440×900 and 390×844.
- [ ] Confirm six rows, no horizontal overflow, compact row heights, working links, and no console errors.
