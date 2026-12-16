const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const root = document.documentElement;

function setTheme(dark) {
  root.dataset.theme = dark ? 'dark' : 'light';
  const button = document.querySelector('#theme');
  if (button) {
    const label = dark ? 'Включить светлую тему' : 'Включить тёмную тему';
    button.title = label;
    button.setAttribute('aria-label', label);
  }
}

function followSystem() {
  const saved = localStorage.getItem('polya.theme');
  setTheme(saved ? saved === 'dark' : systemTheme.matches);
}

followSystem();
systemTheme.addEventListener('change', followSystem);
window.addEventListener('storage', followSystem);
document.addEventListener('DOMContentLoaded', () => {
  followSystem();
  document.querySelector('#theme').onclick = () => {
    const dark = root.dataset.theme !== 'dark';
    localStorage.setItem('polya.theme', dark ? 'dark' : 'light');
    const change = () => setTheme(dark);
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(change);
    } else change();
  };
});
