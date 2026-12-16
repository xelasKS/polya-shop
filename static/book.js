import {directBook} from './cinema.js';
import {art} from './art.js';

let dispose;
export function closeBook() {
  dispose?.();
  dispose = null;
}

export function mountBook(root, selection, esc, price) {
  closeBook();
  const {bestsellers, picks} = selection;
  const items = [...bestsellers, ...picks];
  if (!items.length) return;

  const region = document.createElement('section');
  region.className = 'showcase';
  region.setAttribute('aria-label', 'Витрина товаров');
  region.setAttribute('aria-roledescription', 'Карусель');
  region.innerHTML = `
    <h1>${bestsellers.length ? 'Хиты продаж' : 'Выбор магазина'}</h1>
    <div class="volume">
      <a class="spread" href="#home"></a>
    </div>
    <div class="book-controls" ${items.length < 2 ? 'hidden' : ''}>
      <button class="back" aria-label="Предыдущий товар">‹</button>
      <div class="markers">${items.map((item,i)=>`<button aria-label="${i+1}. ${esc(item.name)}"></button>`).join('')}</div>
      <button class="next" aria-label="Следующий товар">›</button>
      <button class="playback"></button>
    </div>
    <a class="browse" href="#catalog">Весь каталог <span>›</span></a>`;
  root.prepend(region);
  const volume = region.querySelector('.volume');
  const spread = region.querySelector('.spread');
  const dots = [...region.querySelectorAll('.markers button')];
  const playback = region.querySelector('.playback');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0, playing = !reduced.matches, visible = false, hovering = false;
  let timer, animation, touch, queuedIndex;
  const scene = directBook(region,items,reduced,target=>{
    if (animation) queuedIndex=target;
    else turn(target-index,true);
  });

  function pages(i) {
    const item = items[i];
    const label = i < bestsellers.length ? '№ '+(i+1)+' по продажам' : item.category_name;
    return [
      `<div class="paper copy"><div class="rank">${esc(label)}</div>
        <h2>${esc(item.name)}</h2><p>${esc(item.description)}</p>
        <div class="book-price">${price(item)}</div><span class="view-link">Подробнее ›</span>
      </div>`,
      `<div class="paper picture">${art(item)}<span class="folio">${String(i+1).padStart(2,'0')} / ${String(items.length).padStart(2,'0')}</span></div>`
    ];
  }

  function paint() {
    scene.tint(index);
    spread.innerHTML = pages(index).join('');
    spread.href = '#product/' + items[index].id;
    spread.setAttribute('aria-label', items[index].name + ', подробнее');
    dots.forEach((dot,i)=>dot.setAttribute('aria-current', String(index === i)));
  }

  function schedule() {
    clearTimeout(timer);
    if (items.length > 1 && playing && visible && !hovering && !document.hidden && !document.querySelector('dialog[open]') &&
        !region.querySelector(':focus-visible') && !animation) {
      timer = setTimeout(()=>turn(1), 4800);
    }
  }

  function turn(delta, scrolling=false) {
    if (animation || !delta || items.length < 2) return;
    clearTimeout(timer);
    const next = (index + delta + items.length) % items.length;
    scene.tint(next);
    if (scrolling && region.classList.contains('opening')) {
      volume.querySelector('.jacket')?.remove();
      region.classList.remove('opening');
    }
    if (reduced.matches) {
      index = next;
      paint();
      schedule();
      return;
    }
    // Одна сторона листа принадлежит текущему развороту, оборот — следующему.
    const previous = pages(index);
    const upcoming = pages(next);
    const forward = delta > 0;
    const leaf = document.createElement('div');
    leaf.className = 'leaf ' + (forward ? 'forward' : 'reverse');
    leaf.setAttribute('aria-hidden','true');
    leaf.innerHTML = forward ? previous[1]+upcoming[0] : previous[0]+upcoming[1];
    spread.innerHTML = forward ? previous[0]+upcoming[1] : upcoming[0]+previous[1];
    volume.append(leaf);
    const angle = forward ? -180 : 180;
    animation = leaf.animate([
      {transform:'rotateY(0deg)'},
      {transform:`rotateY(${angle*.45}deg) skewY(${forward?-1:1}deg)`},
      {transform:`rotateY(${angle}deg)`}
    ], {duration:scrolling ? 620 : 900, easing:'cubic-bezier(.42,0,.22,1)', fill:'forwards'});
    animation.onfinish = () => {
      index = next;
      paint();
      leaf.remove();
      animation = null;
      schedule();
      if (queuedIndex != null) {
        const target = queuedIndex;
        queuedIndex = null;
        turn(target-index,true);
      }
    };
  }

  function updatePlayback() {
    playback.setAttribute('aria-label', playing ? 'Приостановить перелистывание' : 'Включить перелистывание');
    playback.textContent = playing ? 'Ⅱ' : '▶';
    schedule();
  }
  region.querySelector('.back').onclick = () => turn(-1);
  region.querySelector('.next').onclick = () => turn(1);
  dots.forEach((dot,i)=>dot.onclick = () => turn(i-index));
  playback.onclick = () => {
    playing = !playing;
    playback.blur();
    updatePlayback();
  };
  spread.onclick = event => { if (animation) event.preventDefault(); };
  region.onkeydown = event => {
    if (['ArrowLeft','ArrowRight'].includes(event.key)) {
      event.preventDefault();
      turn(event.key === 'ArrowRight' ? 1 : -1);
    }
  };
  volume.onpointerenter = event => { hovering = event.pointerType === 'mouse'; schedule(); };
  volume.onpointerleave = () => { hovering = false; schedule(); };
  volume.ontouchstart = event => { touch = event.touches[0]; clearTimeout(timer); };
  volume.ontouchend = event => {
    const end = event.changedTouches[0];
    const dx = end.clientX - touch.clientX;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(end.clientY - touch.clientY)) {
      turn(dx < 0 ? 1 : -1);
    }
    schedule();
  };
  volume.ontouchcancel = schedule;
  region.addEventListener('focusin', schedule);
  region.addEventListener('focusout', () => queueMicrotask(schedule));
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .25;
    schedule();
  }, {threshold:.25});
  observer.observe(region);
  const preference = () => {playing = !reduced.matches; updatePlayback();};
  reduced.addEventListener('change', preference);
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('close', schedule,true);
  dispose = () => {
    visible = false;
    clearTimeout(timer);
    scene.destroy();
    observer.disconnect();
    animation?.cancel();
    reduced.removeEventListener('change', preference);
    document.removeEventListener('visibilitychange', schedule);
    document.removeEventListener('close', schedule,true);
  };
  paint();
  updatePlayback();
}
