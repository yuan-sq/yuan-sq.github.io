(function (root, factory) {
  const api = factory();

  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }

  if (root) {
    root.PhotoData = api;
  }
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

  categoryKeys.forEach((key) => {
    definitions[key].numbers.forEach((number) => categoryByNumber.set(number, key));
  });

  const photos = Array.from(categoryByNumber.entries())
    .sort(([left], [right]) => left - right)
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
    return photos.filter((photo) => !category || photo.category === category);
  }

  return Object.freeze({
    categoryKeys: Object.freeze([...categoryKeys]),
    getCategory,
    getPhotos,
    normalizeCategory,
  });
});
