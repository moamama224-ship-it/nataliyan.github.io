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
  let touchStartX = 0;
  slider.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
  });
  slider.addEventListener('touchend', (e) => {
    const touchEndX = e.changedTouches[0].screenX;
    const diff = touchEndX - touchStartX;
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

  function selectVariant(button, reveal) {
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
    if (reveal) initSlider(gallery);
    buttons.forEach(b => b.setAttribute('aria-pressed', b === button));
    document.getElementById(gallery.id).replaceWith(gallery);
    if (reveal && gallery.getBoundingClientRect().bottom < gallery.offsetHeight / 2 + 70) {
      gallery.scrollIntoView({ block: 'center' });
    }
  }
  buttons.forEach(button => button.addEventListener('click', () => selectVariant(button, true)));
  if (location.hash === '#' + group.closest('article').id) {
    const variant = new URLSearchParams(location.search).get('variant');
    const chosen = Array.from(buttons).find(b => b.dataset.variant === variant);
    if (chosen) selectVariant(chosen, false);
  }
});

document.querySelectorAll('.work-image.slider').forEach(initSlider);
