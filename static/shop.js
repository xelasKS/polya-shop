import {confirmAdd, openPhoto} from './surface.js';
import {mountBook, closeBook} from './book.js';
import {api, all, signed, logout} from './api.js';
import {watchCards, cartFeedback} from './motion.js';
import * as cart from './cart.js';
import {art} from './art.js';

const app = document.querySelector('#app');
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const rub = n => n.toLocaleString('ru-RU')+' ₽';
const price = p => `<b>${rub(p.final_price)}</b> ${p.discount?'<del>'+rub(p.price)+'</del>':''}`;
const field = (name,label,type='text') => `<input required type="${type}" name="${name}" placeholder="${label}" aria-label="${label}">`;
let timer;
function notify(message) {
  const box = document.querySelector('#notice');
  box.textContent = message;
  box.hidden = false;
  box.getAnimations().forEach(animation=>{animation.currentTime=0;});
  clearTimeout(timer);
  timer = setTimeout(()=>box.hidden=true,4000);
}
async function header() {
  document.querySelector('#profile').textContent = signed()?'Кабинет':'Войти';
  document.querySelector('#count').textContent = await cart.count() || '';
}
function cards(products) {
  return '<div class="grid">'+products.map(p=>`<article>
    <a href="#product/${p.id}" class="card-link">${art(p)}
    ${p.discount?'<span class="badge">−'+p.discount+'%</span>':''}
    <div class="row meta"><small>${esc(p.category_name)}</small><small>${p.rating?'★ '+p.rating.toFixed(1):''}</small></div>
    <h3>${esc(p.name)}</h3></a>
    <div class="row"><span>${price(p)}</span><button data-add="${p.id}">В корзину</button></div>
    </article>`).join('')+'</div>';
}
async function home(landing) {
  const [categories,promos,selection] = await Promise.all([
    all('categories/'), all('promotions/?active=1'), landing ? api('bestsellers/') : null
  ]);
  const featured = promos[0];
  const title = featured?.title || 'Поля для идей';
  const split = title.lastIndexOf(' ') + 1;
  const deadline = featured && new Date(featured.ends_at).toLocaleDateString('ru-RU',{month:'long',day:'numeric'});
  app.innerHTML = `<section class="hero">
    <div class="intro">
      <h1>${esc(title.slice(0,split))}<span>${esc(title.slice(split))}</span></h1>
      <p>${featured?'Скидка '+featured.percent+'% до '+deadline:'Блокноты, карандаши и аксессуары'}</p>
      <button type="button" data-promo="${featured?.id || ''}">${featured?'Смотреть подборку':'К покупкам'}</button>
    </div>
    <img src="/static/hero.png" width="1536" height="1024" alt="Три блокнота в синих обложках и карандаш" fetchpriority="high">
  </section>
  <section id="catalog">
    <div class="row"><h2>Каталог</h2>
    <button class="filter-toggle" type="button" aria-expanded="false" aria-controls="filters">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4m5 0h9M3 17h10m5 0h3"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/></svg>Фильтры</button></div>
    <div class="tabs">
      <button type="button" data-category="" aria-pressed="true">Все товары</button>
      ${categories.map(c=>`<button type="button" data-category="${c.id}">${esc(c.name)}</button>`).join('')}
      ${promos.map(p=>`<button type="button" data-promo="${p.id}">${esc(p.title)} −${p.percent}%</button>`).join('')}
    </div>
    <form id="filters" hidden>
      <input type="hidden" name="category"><input type="hidden" name="promotion">
      <input type="number" min="0" name="min_price" aria-label="Цена от" placeholder="От, ₽">
      <input type="number" min="0" name="max_price" aria-label="Цена до" placeholder="До, ₽">
      <select name="min_rating" aria-label="Рейтинг"><option value="">Все оценки</option><option value="4">★ от 4</option><option value="3">★ от 3</option></select>
      <button>Применить</button><button class="soft" type="button" data-reset>Сбросить</button>
    </form>
    <section id="results" aria-live="polite"></section>
  </section>`;
  if (selection) mountBook(app, selection, esc, price);
  const form = document.querySelector('#filters');
  const toggle = document.querySelector('.filter-toggle');
  toggle.onclick = () => {
    form.hidden = !form.hidden;
    toggle.setAttribute('aria-expanded', String(!form.hidden));
  };
  await filter(1);
}
function selectTab(category='', promotion='') {
  const form = document.querySelector('#filters');
  form.elements.category.value = category;
  form.elements.promotion.value = promotion;
  for (const tab of document.querySelectorAll('.tabs button')) {
    const active = promotion ? tab.dataset.promo === promotion : tab.dataset.category === category;
    tab.setAttribute('aria-pressed',String(active));
  }
}
async function filter(page) {
  const query = new URLSearchParams(new FormData(document.querySelector('#filters')));
  const data = await api('products/?'+query+'&page='+page);
  document.querySelector('#results').innerHTML = (data.count?cards(data.results):'<p>Товаров не найдено</p>')+
    `<div class="actions">${data.previous?'<button data-page="'+(page-1)+'">Назад</button>':''}
    ${data.next?'<button data-page="'+(page+1)+'">Далее</button>':''}</div>`;
  watchCards();
}
async function product(id) {
  if (!/^\d+$/.test(id)) throw Error('Неверный номер товара');
  const p = await api('products/'+id+'/');
  const reviews = await all('reviews/?product='+id);
  if (signed()) await api('history/', 'POST', {product:id});
  app.innerHTML = `<a href="#catalog">← Каталог</a><section class="detail">${art(p)}<div>
    <small>${esc(p.category_name)}</small><h1>${esc(p.name)}</h1><p>${esc(p.description)}</p>
    <p>${price(p)}</p><button data-add="${id}">В корзину</button></div></section>
    <h2>Отзывы · ${reviews.length}</h2>${reviews.map(r=>`<p class="line"><b>${esc(r.author)}</b> · ★ ${r.stars}<br>${esc(r.text)}</p>`).join('')}
    ${signed()?`<form class="stack" id="review"><input type="hidden" name="product" value="${id}">
    <select name="stars" aria-label="Оценка">${[5,4,3,2,1].map(s=>'<option value="'+s+'">'+s+' ★</option>').join('')}</select>
    <textarea name="text" required placeholder="Ваш отзыв"></textarea><button>Отправить</button></form>`:'<a href="#profile">Войдите, чтобы оставить отзыв →</a>'}`;
}
async function basket() {
  const entries = await cart.items();
  app.innerHTML = '<h1>Корзина</h1>'+(entries.length?entries.map(i=>`
    <div class="row line"><a class="cart-product" href="#product/${i.details.id}">${art(i.details)}${esc(i.details.name)}</a><div class="actions">
    <button class="soft" data-item="${i.id}" data-qty="${i.quantity-1}">−</button>${i.quantity}
    <button class="soft" data-item="${i.id}" data-qty="${i.quantity+1}">+</button>
    <b>${rub(i.subtotal)}</b><button class="soft" data-item="${i.id}" data-qty="0">Удалить</button></div></div>`).join('')+
    '<h2>Итого '+rub(entries.reduce((sum,i)=>sum+i.subtotal,0))+'</h2>'+
    (signed()?`<form id="order" class="stack">${field('recipient','Получатель')}${field('phone','Телефон','tel')}
    ${field('address','Адрес доставки')}<button>Оформить заказ</button></form>`:'<a class="pill" href="#profile">Войти для оформления</a>'):
    '<p>Здесь пока пусто. <a href="#catalog">Открыть каталог →</a></p>');
}
async function profile() {
  if (!signed()) {
    const login = field('username','Логин')+field('password','Пароль','password');
    app.innerHTML = `<div class="columns"><form class="stack" id="login"><h2>Вход</h2>${login}<button>Войти</button></form>
      <form class="stack" id="register"><h2>Регистрация</h2>${field('first_name','Имя')}${field('last_name','Фамилия')}${login}
      <small>От 8 символов, не только цифры</small><button>Создать аккаунт</button></form></div>`;
    return;
  }
  const [me,history,rec,orders] = await Promise.all([api('auth/me/'),all('history/'),api('recommendations/'),all('orders/')]);
  app.innerHTML = `<div class="row"><h1>${esc(me.first_name || me.username)} ${esc(me.last_name)}</h1><button data-logout>Выйти</button></div>
    <details><summary>Сменить пароль</summary><form id="password" class="stack">${field('old_password','Текущий пароль','password')}${field('new_password','Новый пароль','password')}<button>Сохранить</button></form></details>
    <h2>Мои заказы</h2>${orders.map(o=>`<details class="line"><summary>№ ${o.id} · ${new Date(o.created_at).toLocaleDateString('ru')} · ${rub(o.total)}</summary>
    ${o.lines.map(l=>'<p>'+esc(l.name)+' × '+l.quantity+' · '+rub(l.unit_price)+'/шт.</p>').join('')}</details>`).join('')||'Заказов пока нет'}
    ${rec.length?'<h2>Вам может понравиться</h2>'+cards(rec):''}
    <h2>Вы смотрели</h2>${history.length?cards(history.map(v=>v.details)):'Откройте товар, чтобы увидеть его здесь.'}`;
}
async function render() {
  closeBook();
  try {
    const [page,id] = location.hash.slice(1).split('/');
    await header();
    if (page==='product') await product(id);
    else if (page==='cart') await basket();
    else if (page==='profile') await profile();
    else await home(page !== 'catalog');
    if (page === 'profile') watchCards();
    if (page === 'catalog') document.querySelector('#catalog').scrollIntoView({behavior:'instant'});
    else window.scrollTo({top:0,behavior:'instant'});
    if (page === 'product') openPhoto();
  } catch(e) {
    app.innerHTML = '<p>'+esc(e.message)+'</p><a href="#catalog">К каталогу →</a>';
  }
}
app.addEventListener('click',async event=>{
  const button = event.target.closest('button[type="button"],button[data-add],button[data-item],button[data-logout],button[data-promo],button[data-page]');
  if (!button) return;
  const d = button.dataset;
  button.disabled = true;
  try {
    if (d.add) {await cart.add(+d.add); cartFeedback(button); confirmAdd(button); await header(); notify('Товар добавлен в корзину');}
    if (d.item) {await cart.change(d.item,+d.qty); await basket(); await header();}
    if ('logout' in d) {logout(); await render();}
    if (d.page) {await filter(+d.page); document.querySelector('#catalog').scrollIntoView();}
    if ('reset' in d || 'promo' in d || 'category' in d) {
      const form = document.querySelector('#filters');
      if ('reset' in d || button.closest('.hero')) form.reset();
      selectTab(d.category, d.promo);
      await filter(1);
      if (button.closest('.hero')) document.querySelector('#catalog').scrollIntoView();
      const tab = document.querySelector('.tabs [aria-pressed=true]');
      if (tab) tab.parentElement.scrollLeft = tab.offsetLeft - tab.parentElement.offsetLeft;
    }
  } catch(e) {notify(e.message);} finally {button.disabled=false;}
});
app.addEventListener('submit',async event=>{
  event.preventDefault();
  const form = event.target;
  const data = Object.fromEntries(new FormData(form));
  const button = form.querySelector('button');
  button.disabled=true;
  try {
    if (form.id==='filters') return await filter(1);
    if (form.id==='register' || form.id==='login') {
      if (form.id==='register') await api('auth/register/','POST',data);
      const tokens = await api('auth/login/','POST',{username:data.username,password:data.password});
      sessionStorage.access=tokens.access;
      sessionStorage.refresh=tokens.refresh;
      try {await cart.merge();} catch(e) {notify('Часть корзины не перенесена. '+e.message);}
      if (await cart.count()) {location.hash='cart'; return;}
    }
    if (form.id==='review') await api('reviews/','POST',data);
    if (form.id==='password') {await api('auth/password/','POST',data); logout(); notify('Пароль изменён. Войдите снова.');}
    if (form.id==='order') {
      const order = await api('orders/','POST',data);
      notify('Заказ № '+order.id+' оформлен');
      location.hash='profile';
      return;
    }
    await render();
  } catch(e) {notify(e.message);} finally {button.disabled=false;}
});
document.querySelectorAll('nav a,footer a').forEach(link => link.addEventListener('click',() => {
  if (link.hash !== location.hash) return;
  if (link.hash === '#catalog') document.querySelector('#catalog')?.scrollIntoView();
  else window.scrollTo({top:0});
}));
const viewer = document.querySelector('#viewer');
viewer.onclick = () => viewer.close();
window.addEventListener('hashchange',()=>{viewer.close(); render();});
render();
