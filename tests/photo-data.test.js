const test = require('node:test');
const assert = require('node:assert/strict');
const PhotoData = require('../js/photo-data.js');

test('catalog assigns every visible photo to one category', () => {
  assert.equal(PhotoData.getPhotos().length, 31);
  assert.equal(PhotoData.getPhotos('landscape').length, 13);
  assert.equal(PhotoData.getPhotos('city').length, 12);
  assert.equal(PhotoData.getPhotos('people').length, 6);
  assert.equal(new Set(PhotoData.getPhotos().map((photo) => photo.src)).size, 31);
});

test('hidden and unsupported photo files never enter the catalog', () => {
  const sources = PhotoData.getPhotos().map((photo) => photo.src);

  for (const number of ['04', '05', '06', '08', '22']) {
    assert.equal(sources.includes(`photos/album-${number}.jpg`), false);
  }

  assert.equal(sources.some((source) => source.includes('n-album-')), false);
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
