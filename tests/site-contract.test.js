const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

function read(filePath) {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
}

const index = read('index.html');
const styles = read('css/style.css');
const homeScript = read('js/home.js');
const photosPage = read('photos.html');
const photosScript = read('js/photos.js');
const notesPage = read('notes/notes.html');
const interiorStyles = read('css/interior.css');

test('homepage exposes approved content without wearable entry', () => {
  assert.match(index, /Yuan Shengqi/);

  for (const category of ['landscape', 'city', 'people']) {
    assert.match(index, new RegExp(`data-category="${category}"`));
  }

  assert.match(index, /href="notes\/notes\.html"/);
  assert.doesNotMatch(index, /wearable\//);
  assert.doesNotMatch(index, /Choose a collection, then open the photograph to view the album\./);
  assert.doesNotMatch(index, /Selected works/);
});

test('homepage loads shared data before interaction code', () => {
  assert.ok(index.indexOf('js/photo-data.js') >= 0);
  assert.ok(index.indexOf('js/photo-data.js') < index.indexOf('js/home.js'));
  assert.match(index, /photos\.html\?category=landscape/);
  assert.match(index, /rel="icon" href="data:,"/);
});

test('homepage includes the approved type, hover, responsive, and motion styles', () => {
  assert.match(styles, /Didot/);
  assert.match(styles, /translateY\(-5px\)/);
  assert.match(styles, /box-shadow:\s*0 24px 62px/);
  assert.match(styles, /height:\s*auto;/);
  assert.match(styles, /align-content:\s*start;/);
  assert.match(styles, /prefers-reduced-motion/);
  assert.match(styles, /@media\s*\(max-width:\s*720px\)/);
});

test('homepage interaction validates category keys and updates the album URL', () => {
  assert.match(homeScript, /PhotoData\.getCategory/);
  assert.match(homeScript, /photos\.html\?category=/);
  assert.match(homeScript, /aria-pressed/);
});

test('gallery loads photo data before interaction code', () => {
  assert.ok(photosPage.indexOf('js/photo-data.js') >= 0);
  assert.ok(photosPage.indexOf('js/photo-data.js') < photosPage.indexOf('js/photos.js'));
  assert.match(photosPage, /rel="icon" href="data:,"/);
});

test('gallery reads a validated category while retaining current controls', () => {
  assert.match(photosScript, /URLSearchParams/);
  assert.match(photosScript, /PhotoData\.normalizeCategory/);
  assert.match(photosScript, /PhotoData\.getPhotos/);
  assert.match(photosScript, /ArrowLeft/);
  assert.match(photosScript, /wheelDelta/);
  assert.match(photosScript, /dataset\.slot/);
});

test('notes page uses the local monochrome editorial system', () => {
  assert.match(notesPage, /href="\.\.\/css\/interior\.css"/);
  assert.match(notesPage, /class="notes-page"/);
  assert.match(notesPage, /class="notes-list"/);
  assert.match(notesPage, /href="\.\.\/index\.html"/);
  assert.doesNotMatch(notesPage, /tailwindcss|font-awesome|fonts\.googleapis/);

  for (const title of ['计算机系统基础', '形式化方法', '操作系统', '计算机网络', '数据库系统', '毛泽东思想']) {
    assert.match(notesPage, new RegExp(title));
  }
});

test('notes page is a compact title-only directory', () => {
  assert.equal((notesPage.match(/class="note-row"/g) || []).length, 6);
  assert.doesNotMatch(notesPage, /class="note-number"/);
  assert.doesNotMatch(notesPage, /class="note-description"/);
  assert.doesNotMatch(notesPage, /class="note-kind"/);
  assert.match(interiorStyles, /\.notes-layout\s*\{[^}]*width:\s*min\(840px,\s*100%\)/s);
  assert.match(interiorStyles, /\.note-row\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)\s*18px/s);
});

test('photo page uses the same local monochrome system and retains gallery hooks', () => {
  assert.match(photosPage, /href="css\/interior\.css"/);
  assert.match(photosPage, /class="photo-page"/);
  assert.match(photosPage, /id="gallery"/);
  assert.doesNotMatch(photosPage, /fonts\.googleapis|--gold|radial-gradient/);
});

test('interior stylesheet covers both pages, interaction, responsiveness, and motion preferences', () => {
  assert.match(interiorStyles, /\.notes-layout/);
  assert.match(interiorStyles, /\.note-row/);
  assert.match(interiorStyles, /\.photo-frame:hover/);
  assert.match(interiorStyles, /\.dock-item\.is-active/);
  assert.match(interiorStyles, /@media\s*\(max-width:\s*760px\)/);
  assert.match(interiorStyles, /prefers-reduced-motion/);
});
