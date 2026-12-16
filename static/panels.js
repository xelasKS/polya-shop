import {api, all, signed} from './api.js';
import {art} from './art.js';
import * as cart from './cart.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const drawer = document.querySelector('#drawer');
const search = document.querySelector('#spotlight');
const input = search.querySelector('input');
const list = search.querySelector('.matches');
let inventory = [], active = 0, busy = false, previousTotal = 0;

function show(dialog) {
  if (!dialog.open) dialog.showModal();
}
function dismiss(dialog) {
  if (!dialog.open) return;
  if (reduced.matches || dialog === search) return dialog.close();
  const out = dialog.animate([{translate:'0'},{translate:'110%'}],{duration:220,easing:'ease-in'});
  out.onfinish = () => dialog.close();
}
for (const dialog of [drawer,search]) {
  dialog.querySelector('.close').onclick = () => dismiss(dialog);
  dialog.addEventListener('click',event=>{
    if (event.target.closest('a')) dialog.close();
    const r = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX<r.left || event.clientX>r.right ||
        event.clientY<r.top || event.clientY>r.bottom)) dismiss(dialog);
  });
}
export function closePanels() {
  drawer.close();
  search.close();
}

export function setupPanels({esc,rub,header}) {
  function highlight(i) {
    const links = list.querySelectorAll('a');
    if (!links.length) return;
    active = (i+links.length)%links.length;
    links.forEach((a,n)=>a.classList.toggle('chosen',n===active));
    links[active].scrollIntoView({block:'nearest', behavior:'instant'});
    input.setAttribute('aria-activedescendant',links[active].id);
  }

  const normalize = text => text.toLowerCase().replaceAll('ё','е').replace(/[«»]/g,'');
  function results() {
    const words = normalize(input.value.trim()).split(/\s+/);
    const found = inventory.filter(p=>{
      const text = normalize(p.name+' '+p.category_name+' '+p.description);
      return words.every(word=>text.includes(word));
    });
    input.removeAttribute('aria-activedescendant');
    list.innerHTML = found.map((p,i)=>`<a id="hit-${i}" href="#product/${p.id}">
      ${art(p)}<span>${esc(p.name)}<small>${esc(p.category_name)}</small></span>
      <b>${rub(p.final_price)}</b></a>`).join('') || '<p>Ничего не найдено. Попробуйте другое название.</p>';
    highlight(0);
  }

  async function openSearch() {
    if (document.querySelector('dialog[open]')) return;
    input.value = '';
    inventory = [];
    list.textContent = 'Загружаем каталог…';
    show(search);
    input.focus();
    try {
      inventory = await all('products/');
      if (search.open) results();
    } catch(e) { list.textContent=e.message; }
  }
  input.oninput = results;
  input.onkeydown = event => {
    if (event.key==='ArrowDown' || event.key==='ArrowUp') {
      event.preventDefault();
      highlight(active + (event.key==='ArrowDown'?1:-1));
    }
    if (event.key==='Enter') {
      event.preventDefault();
      list.querySelector('.chosen')?.click();
    }
  };
  document.querySelector('#find').onclick = openSearch;
  document.addEventListener('keydown', event=>{
    if ((event.ctrlKey || event.metaKey) && event.code === 'KeyK') {
      event.preventDefault();
      if (search.open) search.close();
      else openSearch();
    }
  });

  const area = drawer.querySelector('.contents');
  const error = drawer.querySelector('.error');
  const total = drawer.querySelector('output');
  const form = drawer.querySelector('form');
  let frame;
  function sum(value,animate) {
    cancelAnimationFrame(frame);
    const start = performance.now(), from = previousTotal;
    previousTotal = value;
    function tick(now) {
      const k = animate && !reduced.matches ? Math.min(1,(now-start)/360) : 1;
      total.textContent = rub(Math.round(from+(value-from)*(1-(1-k)**3)));
      if(k<1) frame = requestAnimationFrame(tick);
    }
    tick(start);
  }
  async function fill(animate=false) {
    const items = await cart.items();
    area.innerHTML = items.map(i=>`<div class="bag-line">
      <a href="#product/${i.details.id}" aria-label="${esc(i.details.name)}">${art(i.details)}</a>
      <div><a href="#product/${i.details.id}">${esc(i.details.name)}</a>
      <div class="stepper">
        <button data-item="${i.id}" data-qty="${i.quantity-1}" aria-label="Уменьшить количество">−</button>
        <span>${i.quantity}</span>
        <button data-item="${i.id}" data-qty="${i.quantity+1}" aria-label="Увеличить количество" ${i.quantity>=99?'disabled':''}>+</button>
      </div></div>
      <div class="line-price"><b>${rub(i.subtotal)}</b>
      <button data-item="${i.id}" data-qty="0" class="remove">Удалить</button></div>
    </div>`).join('') || '<div class="empty"><h3>В корзине пока пусто</h3><a class="pill" href="#catalog">В каталог</a></div>';
    drawer.querySelector('.summary').hidden = !items.length;
    form.hidden = !signed();
    drawer.querySelector('.signin').hidden = signed();
    sum(items.reduce((s,i)=>s+i.subtotal,0), animate);
  }
  async function openCart() {
    if(busy) return;
    busy=true;
    form.reset();
    area.textContent='Загружаем корзину…';
    error.textContent='';
    drawer.querySelector('.summary').hidden=true;
    drawer.querySelector('.success').hidden=true;
    drawer.querySelector('.shopping').hidden=false;
    show(drawer);
    drawer.scrollTop=0;
    try {await fill();}
    catch(e){area.textContent=e.message;}
    finally {busy=false;}
  }
  document.querySelector('.bag').onclick = event=>{
    event.preventDefault();
    openCart();
  };
  area.onclick=async event=>{
    const button=event.target.closest('[data-item]');
    if (!button || busy) return;
    busy=true;
    error.textContent='';
    try {
      await cart.change(button.dataset.item,Number(button.dataset.qty));
      await fill(true);
      await header();
    } catch(e){error.textContent=e.message;}
    finally{busy=false;}
  };
  form.onsubmit=async event=>{
    event.preventDefault();
    if (busy) return;
    busy=true;
    const button=form.querySelector('button');
    button.disabled=true;
    error.textContent='';
    try {
      const order=await api('orders/','POST',Object.fromEntries(new FormData(form)));
      drawer.querySelector('.shopping').hidden=true;
      const success=drawer.querySelector('.success');
      success.querySelector('p').textContent='Заказ № '+order.id+' на сумму '+rub(order.total);
      success.hidden=false;
      drawer.scrollTop=0;
      if (location.hash==='#profile') window.dispatchEvent(new Event('polya:profile'));
      await header();
    } catch(e){error.textContent=e.message;}
    finally {busy=false;button.disabled=false;}
  };
  return openCart;
}
