document.querySelectorAll('.nav a, .button[href^="#"]').forEach(link => {
  link.addEventListener('click', () => {
    const target = document.querySelector(link.getAttribute('href'));
    if (target) target.scrollIntoView({ behavior: 'smooth' });
  });
});

// ==== Слайдер картинок в карточках товара ====
// Для всех товаров с несколькими фото используем этот слайдер с кликабельными
// точками внизу и выделением текущего кадра. Для одного фото точки не нужны.
function initSlider(slider) {
  const raw = slider.getAttribute('data-images') || '';
  const images = raw.split(',').map(s => s.trim()).filter(Boolean);
  if (images.length < 2) return; // если фото одно - слайдер не нужен

  let current = 0;
  const img = slider.querySelector('img');

  // Стрелки
  const prevBtn = document.createElement('button');
  prevBtn.className = 'slider-arrow slider-prev';
  prevBtn.setAttribute('aria-label', 'Предыдущее фото');
  prevBtn.innerHTML = '&#10094;';

  const nextBtn = document.createElement('button');
  nextBtn.className = 'slider-arrow slider-next';
  nextBtn.setAttribute('aria-label', 'Следующее фото');
  nextBtn.innerHTML = '&#10095;';

  // Точки-индикаторы
  const dots = document.createElement('div');
  dots.className = 'slider-dots';
  images.forEach((_, i) => {
    const dot = document.createElement('span');
    dot.className = 'slider-dot' + (i === 0 ? ' active' : '');
    dot.addEventListener('click', () => goTo(i));
    dots.appendChild(dot);
  });

  function goTo(index) {
    current = (index + images.length) % images.length;
    img.src = images[current];
    dots.querySelectorAll('.slider-dot').forEach((d, i) => {
      d.classList.toggle('active', i === current);
    });
  }

  prevBtn.addEventListener('click', (e) => { e.stopPropagation(); goTo(current - 1); });
  nextBtn.addEventListener('click', (e) => { e.stopPropagation(); goTo(current + 1); });

  slider.appendChild(prevBtn);
  slider.appendChild(nextBtn);
  slider.appendChild(dots);

  // Свайп на телефоне
  let touchStartX = null;
  slider.addEventListener('touchstart', (e) => {
    touchStartX = e.touches?.length > 1 ? null : e.changedTouches[0].screenX;
  }, { passive: true });
  slider.addEventListener('touchcancel', () => { touchStartX = null; });
  slider.addEventListener('touchend', (e) => {
    if (touchStartX === null) return;
    const touchEndX = e.changedTouches[0].screenX;
    const diff = touchEndX - touchStartX;
    touchStartX = null;
    if (Math.abs(diff) > 40) {
      if (diff < 0) goTo(current + 1); else goTo(current - 1);
    }
  });
}


// Сохраняем исходную разметку до создания стрелок и точек.
document.querySelectorAll('.work-options').forEach(group => {
  const info = group.closest('.work-info');
  const buttons = group.querySelectorAll('button');
  const original = document.getElementById(buttons[0].getAttribute('aria-controls')).cloneNode(true);
  const title = info.querySelector('h3');
  const description = title.nextElementSibling;
  const mood = info.querySelector('.mood');
  const price = group.querySelector('[data-price]') && info.querySelector('.price');
  const defaultPrice = price?.textContent;
  const initial = { title: title.textContent, description: description.textContent, mood: mood.textContent };

  // Invisible copies share the same grid cells and reflow with the active text.
  if (group.querySelector('[data-title]')) {
    info.classList.add('has-variants');
    for (const [field, element] of Object.entries({ title, description, mood })) {
      element.dataset.field = field;
      const alternatives = new Set(Array.from(buttons, b => b.dataset[field] || initial[field]));
      for (const text of alternatives) {
        const copy = element.cloneNode(false);
        copy.classList.add('size-copy');
        copy.setAttribute('aria-hidden', 'true');
        copy.textContent = text;
        info.appendChild(copy);
      }
    }
  }

  buttons.forEach(button => button.addEventListener('click', () => {
    const data = button.dataset;
    title.textContent = data.title || initial.title;
    description.textContent = data.description || initial.description;
    mood.textContent = data.mood || initial.mood;
    if (price) price.textContent = data.price || defaultPrice;
    const gallery = original.cloneNode(true);
    const img = gallery.querySelector('img');
    img.src = data.images.split(',')[0];
    if (data.title) img.alt = data.title;
    gallery.dataset.images = data.images;
    gallery.classList.toggle('slider', data.images.includes(','));
    initSlider(gallery);
    buttons.forEach(b => b.setAttribute('aria-pressed', b === button));
    document.getElementById(gallery.id).replaceWith(gallery);
    const detail = gallery.closest('dialog');
    if (detail) {
      detail.scrollTo({ top: 0, behavior: 'instant' });
    } else if (gallery.getBoundingClientRect().bottom < gallery.offsetHeight / 2 + 70) {
      gallery.scrollIntoView({ block: 'center' });
    }
  }));
});

document.querySelectorAll('.work-image.slider').forEach(initSlider);

// Полная карточка в диалоге остаётся тем же элементом со всеми обработчиками.
function enableCatalogViews() {
  const section = document.getElementById('works');
  const list = section.querySelector('.works');
  const dialog = document.querySelector('.work-detail');
  if (!dialog?.showModal) return;
  const controls = section.querySelector('.view-switch');
  const [single, grid] = controls.querySelectorAll('button');
  const previews = document.createElement('div');
  previews.className = 'work-previews';
  list.after(previews);
  const items = Array.from(list.children, card => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'work-preview';
    button.setAttribute('aria-haspopup', 'dialog');
    const image = new Image();
    image.loading = 'lazy';
    image.alt = '';
    button.append(image);
    const fields = ['number', 'name', 'price'].map(key => {
      const field = document.createElement('span');
      field.className = 'preview-' + key;
      button.append(field);
      return field;
    });
    function update() {
      const gallery = card.querySelector('.work-image');
      image.src = gallery.dataset.images?.split(',')[0] || gallery.querySelector('img').src;
      ['.work-number', 'h3', '.price'].forEach((selector, i) => {
        fields[i].textContent = card.querySelector(selector).textContent;
      });
    }
    button.addEventListener('click', () => {
      const previousTop = button.getBoundingClientRect().top;
      const previousWidth = innerWidth;
      const marker = document.createComment('work');
      card.replaceWith(marker);
      dialog.append(card);
      dialog.returnValue = '';
      dialog.showModal();
      dialog.scrollTop = 0;
      dialog.addEventListener('close', () => {
        marker.replaceWith(card);
        update();
        if (dialog.returnValue === 'contact') return;
        button.focus({ preventScroll: true });
        const bounds = button.getBoundingClientRect();
        if (innerWidth === previousWidth) {
          window.scrollBy({ top: bounds.top - previousTop, behavior: 'instant' });
        } else {
          button.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
      }, { once: true });
    });
    previews.append(button);
    return update;
  });

  function switchView(compact) {
    if (compact) items.forEach(update => update());
    section.classList.toggle('is-grid', compact);
    single.setAttribute('aria-pressed', !compact);
    grid.setAttribute('aria-pressed', compact);
  }
  single.addEventListener('click', () => switchView(false));
  grid.addEventListener('click', () => switchView(true));
  dialog.querySelector('.back-to-grid').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target.closest('a[href="#contact"]')) dialog.close('contact');
    if (event.target === dialog) dialog.close();
  }, true);
  window.addEventListener('hashchange', () => {
    const target = document.getElementById(location.hash.slice(1));
    if (target && list.contains(target) && section.classList.contains('is-grid')) {
      switchView(false);
      target.scrollIntoView({ block: 'center' });
    }
  });
  controls.hidden = false;
}
enableCatalogViews();
