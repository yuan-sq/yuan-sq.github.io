const requestedCategory = new URLSearchParams(window.location.search).get('category');
const activeCategory = window.PhotoData.normalizeCategory(requestedCategory);
const photos = window.PhotoData.getPhotos(activeCategory);
const dockWindowSize = 5;

const albumSubtitle = document.getElementById('albumSubtitle');
const categoryMeta = window.PhotoData.getCategory(activeCategory);

if (albumSubtitle && categoryMeta) {
  albumSubtitle.textContent = `${categoryMeta.label} Album`;
}

(function () {
  const gallery = document.getElementById('gallery');
  if (!gallery) return;

  let current = 0;

  gallery.innerHTML = `
    <section class="stage" aria-label="Photo viewer">
      <button class="nav-button nav-button--prev" type="button" aria-label="Previous photo">
        <span aria-hidden="true">‹</span>
      </button>
      <figure class="photo-frame">
        <img id="activePhoto" src="" alt="">
      </figure>
      <button class="nav-button nav-button--next" type="button" aria-label="Next photo">
        <span aria-hidden="true">›</span>
      </button>
    </section>
    <div class="photo-meta">
      <span id="photoCounter"></span>
    </div>
    <div class="dock" role="list" aria-label="Photo thumbnails"></div>
  `;

  const activePhoto = document.getElementById('activePhoto');
  const photoCounter = document.getElementById('photoCounter');
  const dock = gallery.querySelector('.dock');
  const previousButton = gallery.querySelector('.nav-button--prev');
  const nextButton = gallery.querySelector('.nav-button--next');
  let wheelDelta = 0;
  let wheelLocked = false;

  function showPhoto(index) {
    current = (index + photos.length) % photos.length;
    const photo = photos[current];

    activePhoto.classList.remove('is-loaded');
    activePhoto.onload = () => activePhoto.classList.add('is-loaded');
    activePhoto.src = photo.src;
    activePhoto.alt = photo.title;
    photoCounter.textContent = `${current + 1} / ${photos.length}`;

    renderDock();
  }

  function getNearbyItems() {
    const visibleCount = Math.min(dockWindowSize, photos.length);
    const before = Math.floor(visibleCount / 2);
    const start = current - before;

    return Array.from({ length: visibleCount }, (_, offset) => {
      return {
        photoIndex: (start + offset + photos.length) % photos.length,
        slot: offset - before,
      };
    });
  }

  function renderDock() {
    dock.innerHTML = '';

    getNearbyItems().forEach(({ photoIndex, slot }) => {
      const photo = photos[photoIndex];
      const button = document.createElement('button');
      button.className = 'dock-item';
      button.type = 'button';
      button.setAttribute('role', 'listitem');
      button.setAttribute('aria-label', `Show ${photo.title}`);
      button.setAttribute('aria-current', photoIndex === current ? 'true' : 'false');
      button.dataset.slot = String(slot);
      button.classList.toggle('is-active', photoIndex === current);
      button.innerHTML = `<img src="${photo.src}" alt="">`;
      button.addEventListener('click', () => showPhoto(photoIndex));
      dock.appendChild(button);
    });
  }

  function move(step) {
    dock.classList.remove('is-stepping');
    dock.dataset.direction = step > 0 ? 'next' : 'prev';
    window.requestAnimationFrame(() => dock.classList.add('is-stepping'));
    showPhoto(current + step);
  }

  previousButton.addEventListener('click', () => move(-1));
  nextButton.addEventListener('click', () => move(1));

  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') move(-1);
    if (event.key === 'ArrowRight') move(1);
  });

  dock.addEventListener('wheel', (event) => {
    event.preventDefault();
    wheelDelta += Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;

    if (wheelLocked || Math.abs(wheelDelta) < 24) return;

    wheelLocked = true;
    move(wheelDelta > 0 ? 1 : -1);
    wheelDelta = 0;

    window.setTimeout(() => {
      wheelLocked = false;
    }, 160);
  }, { passive: false });

  showPhoto(0);
})();
