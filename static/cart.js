import {api, all, signed} from './api.js';

const read = () => JSON.parse(localStorage.getItem('guestCart') || '{}');
const save = cart => localStorage.setItem('guestCart', JSON.stringify(cart));

export async function add(product, quantity=1) {
  if (signed()) return api('cart/', 'POST', {product, quantity});
  const cart = read();
  cart[product] = (cart[product] || 0) + quantity;
  if (cart[product] > 99) throw Error('Максимум 99 штук.');
  save(cart);
}

export async function change(id, quantity) {
  if (signed()) return api('cart/'+id+'/', quantity ? 'PATCH':'DELETE', {quantity});
  const cart = read();
  if (quantity) cart[id] = quantity;
  else delete cart[id];
  save(cart);
}

export async function merge() {
  const cart = read();
  for (const [id, quantity] of Object.entries(cart)) {
    await add(Number(id), quantity);
    delete cart[id];
    save(cart);
  }
}

export async function items() {
  if (signed()) return all('cart/');
  return Promise.all(Object.entries(read()).map(async ([id,quantity])=>{
    const details = await api('products/'+id+'/');
    return {id, quantity, details, subtotal:quantity * details.final_price};
  }));
}

export async function count() {
  const numbers = signed() ? (await items()).map(i=>i.quantity) : Object.values(read());
  return numbers.reduce((a,b)=>a+b,0);
}
