const viewer = document.querySelector('.room-viewer');
const scenes = [...document.querySelectorAll('.room-photos a')];
const photo = viewer.querySelector('img');
const caption = viewer.querySelector('p');
const [previous, next] = viewer.querySelectorAll('.room-controls button');
let current = 0;

function showScene(index) {
  current = (index + scenes.length) % scenes.length;
  const scene = scenes[current];
  photo.src = scene.href;
  photo.alt = scene.querySelector('img').alt;
  const name = scene.closest('section').querySelector('h2').textContent.replace('↗', '').trim();
  caption.textContent = (current + 1) + ' / ' + scenes.length + ' · ' + name;
}

scenes.forEach((scene, index) => {
  scene.addEventListener('click', event => {
    if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    showScene(index);
    viewer.showModal();
  });
});
previous.addEventListener('click', () => showScene(current - 1));
next.addEventListener('click', () => showScene(current + 1));
viewer.querySelector('.room-close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close();
});
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') previous.click();
  if (event.key === 'ArrowRight') next.click();
});
let start;
photo.addEventListener('touchstart', event => {
  start = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
photo.addEventListener('touchcancel', () => { start = null; });
photo.addEventListener('touchend', event => {
  if (!start || window.visualViewport?.scale > 1) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - start.clientX;
  const dy = end.clientY - start.clientY;
  start = null;
  if (Math.abs(dx) > Math.max(45, Math.abs(dy))) showScene(current + (dx < 0 ? 1 : -1));
});
