const toggles = document.querySelectorAll('button[aria-controls="sections"]');
const toolbarLabel = document.querySelector('.toolbar button span');
const sideToggle = document.querySelector('.side-toggle');
const menu = document.getElementById('sections');
const site = document.querySelector('.site');
const themeToggle = document.querySelector('.theme-toggle');
const root = document.documentElement;

const councilForm = document.querySelector('.council-compose');
const councilLog = document.querySelector('.council-log');
const councilInput = document.querySelector('#council-message');
const councilStorage = document.querySelector('#council-storage');

if (councilForm && councilLog && councilInput && councilStorage) {
  const key = 'diagen-council-student';
  const messages = [];

  function showMessage(text) {
    const message = document.createElement('div');
    message.className = 'council-message council-student';
    const author = document.createElement('strong');
    author.textContent = 'Ученик';
    const body = document.createElement('p');
    body.textContent = text;
    message.append(author, body);
    councilLog.append(message);
  }

  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (Array.isArray(saved)) {
      messages.push(...saved.filter(text => typeof text === 'string').slice(-100));
    }
  } catch {}
  messages.forEach(showMessage);

  councilForm.addEventListener('submit', event => {
    event.preventDefault();
    const text = councilInput.value.trim();
    if (!text) {
      councilInput.focus();
      return;
    }
    messages.push(text);
    if (messages.length > 100) messages.shift();
    try {
      localStorage.setItem(key, JSON.stringify(messages));
    } catch {
      councilStorage.textContent = 'Браузер не смог сохранить реплику. Она видна до обновления страницы.';
    }
    showMessage(text);
    councilLog.scrollTop = councilLog.scrollHeight;
    councilForm.reset();
    councilInput.focus();
  });
}

if (themeToggle) {
  const syncTheme = () => themeToggle.setAttribute('aria-pressed', String(root.dataset.theme === 'light'));
  syncTheme();
  themeToggle.addEventListener('click', () => {
    const theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = theme;
    syncTheme();
    try { localStorage.setItem('diagen-theme', theme); } catch {}
  });
}

if (menu && site && toolbarLabel && sideToggle) {
  let opener = sideToggle;

  function setMenu(open) {
    const anchor = Array.from(site.querySelectorAll('main h1, main h2, main p, main li')).find(block => {
      const bounds = block.getBoundingClientRect();
      return bounds.bottom > 32 && bounds.top < innerHeight;
    });
    const previousTop = anchor?.getBoundingClientRect().top;
    site.classList.toggle('menu-open', open);
    menu.hidden = !open;
    const label = open ? 'Закрыть меню' : 'Открыть меню';
    toolbarLabel.textContent = label.toLowerCase();
    sideToggle.setAttribute('aria-label', label);
    toggles.forEach(toggle => toggle.setAttribute('aria-expanded', String(open)));

    if (open) {
      (menu.querySelector('[aria-current]') ?? menu.querySelector('a'))?.focus({ preventScroll: true });
    }

    if (anchor && previousTop !== undefined && scrollY > 0) {
      scrollBy({ top: anchor.getBoundingClientRect().top - previousTop, behavior: 'instant' });
    }
  }

  toggles.forEach(toggle => toggle.addEventListener('click', () => {
    if (menu.hidden) opener = toggle;
    setMenu(menu.hidden);
  }));

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !menu.hidden) {
      setMenu(false);
      opener.focus({ preventScroll: true });
    }
  });

  document.addEventListener('click', event => {
    if (!menu.hidden && !menu.contains(event.target) && !themeToggle?.contains(event.target) &&
        !Array.from(toggles).some(toggle => toggle.contains(event.target))) {
      setMenu(false);
    }
  });
}
