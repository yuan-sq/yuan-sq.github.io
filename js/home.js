(function () {
  const root = document.querySelector('[data-home]');
  const PhotoData = window.PhotoData;

  if (!root || !PhotoData) return;

  const categoryButtons = Array.from(root.querySelectorAll('[data-category]'));
  const heroLink = document.getElementById('heroLink');
  const heroImage = document.getElementById('heroImage');
  const categoryLabel = document.getElementById('categoryLabel');

  if (!categoryButtons.length || !heroLink || !heroImage || !categoryLabel) return;

  let selectionToken = 0;

  function selectCategory(key) {
    const category = PhotoData.getCategory(key);
    if (!category) return;

    selectionToken += 1;
    const token = selectionToken;

    categoryButtons.forEach((button) => {
      const isActive = button.dataset.category === key;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });

    heroLink.href = `photos.html?category=${key}`;
    heroLink.setAttribute('aria-label', `Open the ${category.label} album`);
    categoryLabel.textContent = category.label;
    heroImage.classList.add('is-changing');

    const preloader = new Image();

    preloader.onload = () => {
      if (token !== selectionToken) return;

      heroImage.src = category.representative;
      heroImage.alt = `${category.label} collection cover`;
      window.requestAnimationFrame(() => heroImage.classList.remove('is-changing'));
    };

    preloader.onerror = () => {
      if (token === selectionToken) heroImage.classList.remove('is-changing');
    };

    preloader.src = category.representative;
  }

  categoryButtons.forEach((button) => {
    button.addEventListener('click', () => selectCategory(button.dataset.category));
  });
})();
