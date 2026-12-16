import {accent} from './art.js';

let firstVisit = true;

// Движение привязано к пройденному расстоянию, без перехвата колеса мыши.
export function directBook(region, items, reduced, onPage) {
  const track = document.createElement('div');
  track.className = 'story';
  region.replaceWith(track);
  track.append(region);
  const volume = region.querySelector('.volume');
  const aura = document.createElement('div');
  aura.className = 'aura';
  region.prepend(aura);
  const opening = firstVisit && !reduced.matches && window.scrollY < 90;
  firstVisit = false;
  if (opening) {
    const cover = document.createElement('div');
    cover.className='jacket';
    cover.setAttribute('aria-hidden','true');
    cover.innerHTML = '<div class="cover-front"><img src="/static/mark.svg" alt=""><strong>Поля</strong></div><div class="cover-back"></div>';
    volume.append(cover);
    region.classList.add('opening');
    const finish = () => {
      cover.remove();
      region.classList.remove('opening');
    };
    cover.addEventListener('animationend', event=>{
      if(event.target===cover) finish();
    });
    region.addEventListener('pointerdown',finish,{once:true});
    setTimeout(finish,2700);
  }

  let position = 0, pending, step;
  function setup() {
    step = Math.max(200,Math.min(innerHeight*.39,380));
    const travel = reduced.matches || innerHeight<570 ? 0 : step*(items.length-1);
    track.style.setProperty('--pan',travel+'px');
    region.classList.toggle('pinned', travel>0);
    if (!travel) region.style.removeProperty('--exit');
  }
  function scroll() {
    pending=null;
    if(!region.classList.contains('pinned') || document.querySelector('dialog[open]')) return;
    const distance = Math.max(0,-track.getBoundingClientRect().top);
    const stop = (items.length-1)*step;
    const next = Math.max(0,Math.min(items.length-1,Math.floor(distance/step+.55)));
    const fade = Math.min(1,Math.max(0,(distance-stop)/region.offsetHeight));
    region.style.setProperty('--exit',fade);
    if (next!==position) {
      position=next;
      if (distance <= stop + region.offsetHeight) onPage(next);
    }
  }
  const queue = () => {if(pending==null) pending=requestAnimationFrame(scroll);};
  const resize = () => {setup();queue();};
  setup();
  addEventListener('scroll',queue,{passive:true});
  addEventListener('resize',resize);
  reduced.addEventListener('change',resize);
  return {
    tint(i) {
      const [a,b] = accent(items[i]);
      region.style.setProperty('--aura-one',a);
      region.style.setProperty('--aura-two',b);
    },
    destroy() {
      removeEventListener('scroll',queue);
      removeEventListener('resize',resize);
      reduced.removeEventListener('change',resize);
      cancelAnimationFrame(pending);
    }
  };
}
