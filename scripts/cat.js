const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const eyes = document.querySelector('.cat .eyes');
const lines = document.querySelectorAll('.run pre span');
const out = document.querySelector('.run output');

if (eyes && !calm) {
  // The cat watches the pointer
  addEventListener('pointermove', (e) => {
    const box = eyes.getBoundingClientRect();
    const dx = e.clientX - box.x, dy = e.clientY - box.y;
    const d = Math.hypot(dx, dy) || 1;
    eyes.setAttribute('transform', `translate(${(dx / d) * 2.5} ${(dy / d) * 2})`);
  });
}

if (lines.length && out && !calm) {
  const order = [6, 0, 1, 4, 6];
  let step = 0;
  out.textContent = '';
  setInterval(() => {
    lines.forEach((line, i) => line.classList.toggle('on', i === order[step]));
    out.textContent = step === order.length - 1 ? '120' : '';
    step = (step + 1) % order.length;
  }, 1200);
}
