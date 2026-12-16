const noMotion = matchMedia('(prefers-reduced-motion: reduce)');
const header = document.querySelector('header');
function setDepth() {
  header.classList.toggle('scrolled', scrollY > 32);
}
setDepth();
addEventListener('scroll', setDepth, {passive:true});

function targets(event) {
  return [event.target.closest('nav,article,.book-controls,.glass-panel'),
          event.target.closest('button,.pill')].filter(Boolean);
}
document.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || noMotion.matches) return;
  for (const el of targets(event)) {
    const rect = el.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    el.style.setProperty('--mx', x*100+'%');
    el.style.setProperty('--my', y*100+'%');
    if (el.matches('article')) {
      el.style.setProperty('--rx', (0.5-y)*8+'deg');
      el.style.setProperty('--ry', (x-0.5)*10+'deg');
      el.style.setProperty('--sx', (0.5-x)*20+'px');
    } else if (el.matches('button,.pill')) {
      el.style.setProperty('--tx', (x-0.5)*6+'px');
      el.style.setProperty('--ty', (y-0.5)*5+'px');
    }
  }
});

export function confirmAdd(button) {
  if (!button.dataset.label) button.dataset.label = button.textContent;
  button.classList.add('added');
  button.setAttribute('aria-label','Добавлено в корзину');
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 12 5 5L20 6"/></svg>';
  clearTimeout(button.resetAnimation);
  button.resetAnimation = setTimeout(()=>{
    button.classList.remove('added');
    button.removeAttribute('aria-label');
    button.textContent = button.dataset.label;
  },1300);
}

// Начинаем движение из реального положения фотографии до смены маршрута.
let origin;
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#product/"]');
  if (!link || event.metaKey || event.ctrlKey) return;
  const image = link.querySelector('.art');
  if (image) origin = {rect:image.getBoundingClientRect(), hash:link.hash, time:performance.now()};
},true);

export function openPhoto() {
  const target = document.querySelector('.detail .art');
  if (!target) return;
  target.tabIndex = 0;
  target.role = 'button';
  target.setAttribute('aria-label','Развернуть фотографию');
  const viewer = document.querySelector('#viewer');
  target.onclick = () => {
    viewer.querySelector('.large-photo').replaceChildren(target.firstElementChild.cloneNode(true));
    viewer.showModal();
  };
  target.onkeydown = event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      target.click();
    }
  };
  const source = origin;
  origin = null;
  if (noMotion.matches || source?.hash !== location.hash || performance.now()-source.time>3000) return;
  const dest = target.getBoundingClientRect();
  const clone = target.cloneNode(true);
  clone.removeAttribute('tabindex');
  clone.setAttribute('aria-hidden','true');
  clone.className = 'art zoom-photo';
  document.body.append(clone);
  const side = Math.min(innerWidth * .95, innerHeight * .95);
  const frame = (x,y,w) => ({transform:'translate('+x+'px,'+y+'px) scale('+w/side+')'});
  const from = source.rect;
  clone.style.width = side+'px';
  target.style.visibility = 'hidden';
  const flight = clone.animate([
    frame(from.left,from.top,from.width),
    {...frame((innerWidth-side)/2,(innerHeight-side)/2,side),offset:.51},
    frame(dest.left,dest.top,dest.width)
  ],{duration:800,easing:'cubic-bezier(.33,0,.18,1)'});
  const done = () => {clone.remove(); target.style.visibility='';};
  flight.onfinish = flight.oncancel = done;
  addEventListener('hashchange',()=>flight.cancel(),{once:true});
}
