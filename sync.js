const TOKEN_KEY = 'games-github-token';
const owner = location.hostname.split('.')[0];
const repo = location.pathname.split('/')[1] || location.hostname;
const API = `https://api.github.com/repos/${owner}/${repo}/contents/games.json`;
let token = localStorage.getItem(TOKEN_KEY);
let sha = null;
let queue = Promise.resolve();

const style = document.createElement('style');
style.textContent = `body.readonly #add, body.readonly #import,
  body.readonly .card .row button:not(:first-child) { display:none; }`;
document.head.append(style);
document.body.classList.add('readonly');

const loginBtn = button('', () => {
  if (token) {
    localStorage.removeItem(TOKEN_KEY);
    location.reload();
    return;
  }
  const value = prompt('Вставьте ключ GitHub:');
  if (value && value.trim()) {
    localStorage.setItem(TOKEN_KEY, value.trim());
    location.reload();
  }
});
loginBtn.textContent = token ? 'Выйти' : 'Войти для редактирования';
document.querySelector('.bar').append(loginBtn);

const status = el('p');
status.setAttribute('role', 'status');
document.querySelector('.bar').after(status);

async function api(options = {}) {
  const res = await fetch(API, {
    cache: 'no-store',
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`
    }
  });
  if (!res.ok) throw new Error(`код ${res.status}`);
  return res.json();
}

function encode(text) {
  let binary = '';
  new TextEncoder().encode(text).forEach(b => binary += String.fromCharCode(b));
  return btoa(binary);
}

function decode(base64) {
  const binary = atob(base64.replace(/\s/g, ''));
  return new TextDecoder().decode(Uint8Array.from(binary, c => c.charCodeAt(0)));
}

// Заменяет сохранение в браузере сохранением на GitHub
save = function () {
  render();
  const text = JSON.stringify(games, null, 2);
  status.textContent = 'Сохраняю…';
  queue = queue.then(async () => {
    const data = await api({
      method: 'PUT',
      body: JSON.stringify({ message: 'Обновить игры', content: encode(text), sha })
    });
    sha = data.content.sha;
    status.textContent = 'Сохранено';
  }).catch(e => {
    status.textContent = `Не сохранено (${e.message}). Скачайте копию и обновите страницу.`;
  });
};

async function start() {
  if (token) {
    try {
      const data = await api();
      games = JSON.parse(decode(data.content));
      sha = data.sha;
      document.body.classList.remove('readonly');
      render();
      return;
    } catch (e) {
      status.textContent = `Вход не удался (${e.message}). Доступен только просмотр.`;
    }
  }
  try {
    const res = await fetch('games.json', { cache: 'no-store' });
    if (!res.ok) throw new Error();
    games = await res.json();
    render();
  } catch {
    status.textContent = 'Не удалось загрузить список игр.';
  }
}

start();
