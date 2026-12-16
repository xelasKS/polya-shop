const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ease = 'cubic-bezier(.2,.75,.18,1)';

const reveal = new IntersectionObserver(entries => {
  let index = 0;
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const card = entry.target;
    reveal.unobserve(card);
    card.style.setProperty('--delay', Math.min(index++, 4) * 65 + 'ms');
    card.classList.replace('awaiting', 'appearing');
  }
}, {rootMargin: '0px 0px 30px'});

export function watchCards() {
  reveal.disconnect();
  if (reduced.matches) return;
  document.querySelectorAll('article:not(.appearing)').forEach(card => {
    card.classList.add('awaiting');
    reveal.observe(card);
  });
}

let queued = false;
function updateHero() {
  queued = false;
  const hero = document.querySelector('.hero');
  if (!hero || reduced.matches) return;
  const progress = Math.min(1, Math.max(0, (window.scrollY - hero.offsetTop + 54) / hero.offsetHeight));
  hero.style.setProperty('--drift', 32 * progress + 'px');
  hero.style.setProperty('--zoom', 1 - .1 * progress);
  hero.style.setProperty('--text-drift', -28 * progress + 'px');
  hero.style.setProperty('--alpha', 1 - progress ** 2);
}

window.addEventListener('scroll', () => {
  if (!queued && !reduced.matches) {
    queued = true;
    requestAnimationFrame(updateHero);
  }
}, {passive:true});

reduced.addEventListener('change', () => {
  if (reduced.matches) {
    reveal.disconnect();
    document.querySelectorAll('.awaiting').forEach(el => el.classList.remove('awaiting'));
    document.querySelectorAll('.cart-flight').forEach(el => el.remove());
  } else {
    updateHero();
  }
});

export function cartFeedback(button) {
  if (reduced.matches) return;
  const bag = document.querySelector('.bag');
  const art = button.closest('article,.detail')?.querySelector('.art');
  const start = art?.getBoundingClientRect();
  const end = bag.getBoundingClientRect();
  const bounce = () => bag.animate([
    {transform:'scale(1)'}, {transform:'scale(1.32) rotate(-9deg)'},
    {transform:'scale(.96) rotate(5deg)'}, {transform:'scale(1)'}
  ], {duration:460,easing:ease});
  if (!start || start.bottom < 0 || start.top > innerHeight) return bounce();

  const flight = art.cloneNode(true);
  flight.setAttribute('aria-hidden','true');
  flight.classList.add('cart-flight');
  const size = Math.min(start.width, 136);
  const left = start.left + (start.width - size) / 2;
  const top = start.top + (start.height - size) / 2;
  Object.assign(flight.style,{left:left+'px', top:top+'px', width:size+'px', height:size+'px'});
  document.body.append(flight);
  const dx = end.left + (end.width - size) / 2 - left;
  const dy = end.top + (end.height - size) / 2 - top;
  const animation = flight.animate([
    {transform:'translate(0,0) scale(.85)', opacity:0},
    {transform:'translate(0,-30px) scale(1)', opacity:1, offset:.18},
    {transform:`translate(${dx*.52}px,${dy*.72}px) scale(.58)`,opacity:1,offset:.64},
    {transform:`translate(${dx}px,${dy}px) scale(.1)`,opacity:0}
  ],{duration:700,easing:'cubic-bezier(.35,.03,.35,1)'});
  animation.onfinish = () => {
    flight.remove();
    if (!reduced.matches) bounce();
  };
}
