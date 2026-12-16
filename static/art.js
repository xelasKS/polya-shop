const photos = ['Тетрадь «Лён»','Карандаши «Лес»','Пенал «Индиго»','Скетчбук «Терра»',
                'Карандаши «Песок»','Пенал «Мох»','Ежедневник «Ночь»','Карандаши «Мак»'];
const colors = ['#273b51','#78918b','#375a41','#384877','#ad5136','#c49343','#647148','#262940','#b63332'];

export function art(p) {
  const index = photos.indexOf(p.name);
  if (index >= 0) {
    const x = (index % 4) * 100 / 3;
    const y = index < 4 ? 0 : 100;
    return '<div class="art"><div class="photo" style="background-position:'+x+'% '+y+'%"></div></div>';
  }
  const ink = colors[p.id % colors.length];
  const paper = ['#e5e9dc','#efe5d7','#e4e8ed'][p.id % 3];
  let shape = `<rect x="83" y="38" width="140" height="179" rx="7" fill="#fffbeb"/>
    <rect x="78" y="30" width="144" height="181" rx="6" fill="${ink}"/>
    <path d="M89 31V210 M203 30V211" stroke="#172015" stroke-opacity=".33" stroke-width="3"/>
    <rect x="112" y="70" width="76" height="50" fill="#fff8da"/>
    <text x="150" y="99" text-anchor="middle" font-family="Georgia" font-size="16">✳ Поля</text>`;
  if (p.category_name === 'Письмо') shape = [117,149,181].map((x,i)=>`
    <g transform="translate(${x} ${i===1?-12:4})">
    <path d="M-10 66L0 32 10 66" fill="#dcae72"/><path d="M-3 42L0 32 3 42"/>
    <rect x="-10" y="65" width="20" height="151" rx="2" fill="${ink}"/>
    <path d="M-5 66V214" stroke="white" opacity=".25" stroke-width="6"/>
    <path d="M-10 198H10" stroke="#dbc277" stroke-width="6"/></g>`).join('');
  if (p.category_name === 'Аксессуары') shape = `
    <rect x="34" y="71" width="232" height="98" rx="17" fill="${ink}"/>
    <rect x="41" y="78" width="218" height="84" rx="12" stroke="#fff9" stroke-dasharray="3" fill="none"/>
    <path d="M36 97H264" stroke="#d4b26a" stroke-width="5"/>
    <rect x="51" y="92" width="10" height="32" rx="4" fill="#d4b26a"/>
    <text x="150" y="139" text-anchor="middle" fill="white" font-family="Georgia">✳ Поля</text>`;
  return `<div class="art" style="--paper:${paper}"><svg aria-hidden="true" viewBox="0 0 300 240">
    <g transform="rotate(-13 150 120)">${shape}</g></svg></div>`;
}

const tones = [
  ['#77b9ff','#af92ff'], ['#6fcab8','#c6da9d'], ['#668cf1','#72cbe2'], ['#ff975d','#fcb5ad'],
  ['#e7ac75','#ffe8a3'], ['#a6cd88','#6dd5c8'], ['#7b86de','#8697ce'], ['#f88886','#ffbd75']
];
export function accent(product) {
  const index = photos.indexOf(product.name);
  return tones[index<0 ? product.id % tones.length : index];
}
