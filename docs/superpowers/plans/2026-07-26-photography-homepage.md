# Photography Homepage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a minimal photography homepage with category-driven hero imagery and category-filtered access to the existing album while leaving `wearable/` untouched and unlinked.

**Architecture:** A browser/Node-compatible `js/photo-data.js` module owns all visible photo metadata. The homepage consumes it through `js/home.js`, while the existing album consumes the same catalog through `js/photos.js` and a validated query parameter. Node's built-in test runner verifies the data and static page contracts without introducing dependencies.

**Tech Stack:** Semantic HTML5, CSS3, vanilla JavaScript, Node.js 20 built-in `node:test`, local HTTP server, browser verification.

---

## File Map

- Create `js/photo-data.js`: shared category metadata, photo records, validation, and filtering.
- Create `js/home.js`: homepage category-selection behavior and hero-link updates.
- Create `css/style.css`: complete homepage visual design and responsive behavior.
- Create `tests/photo-data.test.js`: catalog and filtering unit tests.
- Create `tests/site-contract.test.js`: homepage and album integration contract tests.
- Replace `index.html`: semantic two-column photography homepage.
- Modify `photos.html:415-423`: category-aware subtitle target and shared-data script loading.
- Modify `js/photos.js:1-13`: consume shared data and validated query state while preserving the existing carousel logic at lines 15-123.

### Task 1: Shared Photo Catalog

**Files:**
- Create: `tests/photo-data.test.js`
- Create: `js/photo-data.js`

- [ ] **Step 1: Write the failing catalog tests**

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const PhotoData = require('../js/photo-data.js');

test('catalog assigns every visible photo to one category', () => {
  assert.equal(PhotoData.getPhotos().length, 31);
  assert.equal(PhotoData.getPhotos('landscape').length, 13);
  assert.equal(PhotoData.getPhotos('city').length, 12);
  assert.equal(PhotoData.getPhotos('people').length, 6);
  assert.equal(new Set(PhotoData.getPhotos().map(photo => photo.src)).size, 31);
});

test('hidden and unsupported photo files never enter the catalog', () => {
  const sources = PhotoData.getPhotos().map(photo => photo.src);
  for (const number of ['04', '05', '06', '08', '22']) {
    assert.equal(sources.includes(`photos/album-${number}.jpg`), false);
  }
  assert.equal(sources.some(source => source.includes('n-album-')), false);
});

test('category metadata exposes the approved representative images', () => {
  assert.equal(PhotoData.getCategory('landscape').representative, 'photos/album-32.jpg');
  assert.equal(PhotoData.getCategory('city').representative, 'photos/album-35.jpg');
  assert.equal(PhotoData.getCategory('people').representative, 'photos/album-03.jpg');
});

test('missing and invalid categories fall back to all visible photos', () => {
  assert.equal(PhotoData.normalizeCategory(), null);
  assert.equal(PhotoData.normalizeCategory('unknown'), null);
  assert.equal(PhotoData.getPhotos('unknown').length, 31);
});
```

- [ ] **Step 2: Run the tests and confirm the expected failure**

Run: `node --test tests/photo-data.test.js`

Expected: FAIL with `Cannot find module '../js/photo-data.js'`.

- [ ] **Step 3: Implement the shared catalog**

```js
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.PhotoData = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const definitions = {
    landscape: {
      label: 'Landscape',
      representative: 'photos/album-32.jpg',
      numbers: [1, 13, 16, 17, 18, 19, 26, 27, 28, 30, 31, 32, 33],
    },
    city: {
      label: 'City',
      representative: 'photos/album-35.jpg',
      numbers: [7, 9, 10, 11, 12, 14, 15, 20, 21, 29, 34, 35],
    },
    people: {
      label: 'People',
      representative: 'photos/album-03.jpg',
      numbers: [2, 3, 23, 24, 25, 36],
    },
  };

  const categoryKeys = Object.keys(definitions);
  const categoryByNumber = new Map();
  categoryKeys.forEach(key => definitions[key].numbers.forEach(number => categoryByNumber.set(number, key)));

  const photos = Array.from(categoryByNumber.entries())
    .sort(([a], [b]) => a - b)
    .map(([number, category]) => {
      const padded = String(number).padStart(2, '0');
      return Object.freeze({
        number,
        category,
        src: `photos/album-${padded}.jpg`,
        title: `${definitions[category].label} photo ${padded}`,
      });
    });

  function normalizeCategory(value) {
    return categoryKeys.includes(value) ? value : null;
  }

  function getCategory(value) {
    const key = normalizeCategory(value);
    return key ? Object.freeze({ key, ...definitions[key] }) : null;
  }

  function getPhotos(value) {
    const category = normalizeCategory(value);
    return photos.filter(photo => !category || photo.category === category);
  }

  return Object.freeze({ categoryKeys, getCategory, getPhotos, normalizeCategory });
});
```

- [ ] **Step 4: Run the catalog tests**

Run: `node --test tests/photo-data.test.js`

Expected: 4 tests pass, 0 fail.

### Task 2: Photography Homepage

**Files:**
- Create: `tests/site-contract.test.js`
- Replace: `index.html:1-16`
- Create: `css/style.css`
- Create: `js/home.js`

- [ ] **Step 1: Write failing homepage contract tests**

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const index = fs.readFileSync('index.html', 'utf8');
const styles = fs.readFileSync('css/style.css', 'utf8');
const homeScript = fs.readFileSync('js/home.js', 'utf8');

test('homepage exposes approved content without wearable entry', () => {
  assert.match(index, /Yuan Shengqi/);
  for (const category of ['landscape', 'city', 'people']) {
    assert.match(index, new RegExp(`data-category="${category}"`));
  }
  assert.match(index, /href="notes\/notes\.html"/);
  assert.doesNotMatch(index, /wearable\//);
});

test('homepage loads shared data before interaction code', () => {
  assert.ok(index.indexOf('js/photo-data.js') < index.indexOf('js/home.js'));
  assert.match(index, /photos\.html\?category=landscape/);
});

test('homepage includes the approved type, hover, responsive, and motion styles', () => {
  assert.match(styles, /Didot/);
  assert.match(styles, /translateY\(-5px\)/);
  assert.match(styles, /box-shadow:\s*0 24px 62px/);
  assert.match(styles, /prefers-reduced-motion/);
  assert.match(styles, /@media\s*\(max-width:\s*720px\)/);
});

test('homepage interaction validates category keys and updates the album URL', () => {
  assert.match(homeScript, /PhotoData\.getCategory/);
  assert.match(homeScript, /photos\.html\?category=/);
  assert.match(homeScript, /aria-pressed/);
});
```

- [ ] **Step 2: Run the homepage contract tests and confirm failure**

Run: `node --test tests/site-contract.test.js`

Expected: FAIL because `css/style.css` and `js/home.js` do not exist.

- [ ] **Step 3: Replace `index.html` with semantic homepage markup**

The markup must contain a `main.home`, an `aside.sidebar`, three `button.category-button` elements with `data-category`, a real `Notes` link, an `a.hero-link` initially targeting `photos.html?category=landscape`, an `img#heroImage`, and scripts in this order:

```html
<script src="js/photo-data.js"></script>
<script src="js/home.js"></script>
```

Do not include any `wearable/` reference.

- [ ] **Step 4: Add the complete approved visual system in `css/style.css`**

Implement the approved two-column desktop grid, Didot-style site name, small system-sans navigation, 3:2 desktop hero, 4:5 mobile hero, active italic underline, focus-visible styling, and the exact hover treatment:

```css
.hero-link:hover,
.hero-link:focus-visible {
  transform: translateY(-5px);
  box-shadow: 0 24px 62px rgba(24, 31, 43, .18);
}

.hero-link:hover .hero-image,
.hero-link:focus-visible .hero-image {
  transform: scale(1.018);
}

@media (prefers-reduced-motion: reduce) {
  .hero-link,
  .hero-image { transition: none; }
}
```

- [ ] **Step 5: Implement guarded homepage interaction in `js/home.js`**

Use `PhotoData.getCategory(key)` before changing state. Update `aria-pressed`, active classes, image alt/src, caption text, and `photos.html?category=${key}`. Use an incrementing selection token around image preloading so a slower prior request cannot overwrite a later category selection. On preload failure, remove the transition class without changing the current working image.

- [ ] **Step 6: Run homepage tests**

Run: `node --test tests/site-contract.test.js`

Expected: 4 tests pass, 0 fail.

### Task 3: Category-Aware Existing Gallery

**Files:**
- Modify: `tests/site-contract.test.js`
- Modify: `photos.html:415-423`
- Modify: `js/photos.js:1-13`

- [ ] **Step 1: Add failing gallery integration tests**

Add tests that assert:

```js
const photosPage = fs.readFileSync('photos.html', 'utf8');
const photosScript = fs.readFileSync('js/photos.js', 'utf8');

test('gallery loads photo data first and provides a subtitle target', () => {
  assert.ok(photosPage.indexOf('js/photo-data.js') < photosPage.indexOf('js/photos.js'));
  assert.match(photosPage, /id="albumSubtitle"/);
});

test('gallery reads a validated category while retaining current controls', () => {
  assert.match(photosScript, /URLSearchParams/);
  assert.match(photosScript, /PhotoData\.normalizeCategory/);
  assert.match(photosScript, /PhotoData\.getPhotos/);
  assert.match(photosScript, /ArrowLeft/);
  assert.match(photosScript, /wheelDelta/);
  assert.match(photosScript, /data-slot/);
});
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `node --test tests/site-contract.test.js`

Expected: the two new gallery tests fail because the shared script, subtitle ID, and query parsing are absent.

- [ ] **Step 3: Add category context to `photos.html`**

Change the subtitle to `<p id="albumSubtitle" class="subtitle">Personal Album</p>` and load `js/photo-data.js` immediately before `js/photos.js`. Do not change the user's current gallery and dock styles.

- [ ] **Step 4: Replace only the catalog initialization in `js/photos.js`**

```js
const requestedCategory = new URLSearchParams(window.location.search).get('category');
const activeCategory = window.PhotoData.normalizeCategory(requestedCategory);
const photos = window.PhotoData.getPhotos(activeCategory);
const dockWindowSize = 5;

const albumSubtitle = document.getElementById('albumSubtitle');
const categoryMeta = window.PhotoData.getCategory(activeCategory);
if (albumSubtitle && categoryMeta) albumSubtitle.textContent = `${categoryMeta.label} Album`;
```

Keep the existing stage rendering, dock positions, click handlers, keyboard navigation, and wheel navigation unchanged.

- [ ] **Step 5: Run the complete Node test suite**

Run: `node --test tests/*.test.js`

Expected: 10 tests pass, 0 fail.

### Task 4: Runtime and Visual Verification

**Files:**
- Verify: `index.html`, `photos.html`, `wearable/index.html`

- [ ] **Step 1: Run syntax and whitespace checks**

Run:

```bash
node --check js/photo-data.js
node --check js/home.js
node --check js/photos.js
git diff --check
```

Expected: all commands exit 0 with no output.

- [ ] **Step 2: Serve the repository locally**

Run: `python3 -m http.server 8765`

Expected: server listens at `http://localhost:8765`.

- [ ] **Step 3: Verify desktop and mobile homepage behavior in a browser**

At desktop width, confirm the two-column layout, Didot-style name, category switching, 3:2 hero, image hover lift/shadow, Notes link, and main-image URLs. At mobile width, confirm the name and navigation precede a full-width 4:5 hero without horizontal overflow.

- [ ] **Step 4: Verify gallery filtering and regressions**

Open `photos.html?category=landscape`, `city`, and `people`; confirm counts 13, 12, and 6. Confirm invalid/no category shows 31. Exercise previous/next buttons, arrow keys, dock clicks, and wheel navigation.

- [ ] **Step 5: Verify the wearable constraint and console health**

Confirm `index.html` contains no wearable link, `wearable/index.html` still returns HTTP 200, and the homepage/gallery browser consoles contain no JavaScript or missing-resource errors.

- [ ] **Step 6: Review the final diff without committing overlapping user work**

Run: `git status --short && git diff -- index.html css/style.css js/photo-data.js js/home.js photos.html js/photos.js tests`

Expected: only the intended homepage/category changes plus the user's pre-existing edits to `photos.html` and `js/photos.js`; do not stage or commit those overlapping user changes unless explicitly requested.
