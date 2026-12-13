import { cp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const dist = new URL('dist/', root);
const [styles, menuScript] = await Promise.all([
  readFile(new URL('style.css', import.meta.url)),
  readFile(new URL('menu.ts', import.meta.url)),
]);
const revision = createHash('sha256').update(styles).update(menuScript).digest('hex').slice(0, 12);
const sections = {
  club: 'О клубе',
  game: 'Об Игре',
  rules: 'Правила',
  players: 'Игроки',
  disputes: 'Диспуты',
  council: 'Зал совещаний',
};

type Article = {
  number: number;
  title: string;
  titleLines?: string[];
  section: keyof typeof sections;
  image?: string;
  imageAlt?: string;
  body: (string | string[] | { heading: string } | {
    quote: string;
    source?: { label: string; href?: string };
  })[];
};

function escape(value: string) {
  return value.replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]!);
}

function wall(side: 'left' | 'right') {
  return `<div class="wall wall-${side}" aria-hidden="true"><span></span></div>`;
}

function page(title: string, content: string, back: string, current?: string) {
  const council = current === 'council';
  const links = Object.entries(sections).map(([id, label]) =>
    `<a href="${id}.html"${id === current ? ' aria-current="page"' : ''}><span>${label}</span></a>`
  ).join('');

  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(title)} — Клуб Di@gen</title>
  <script>try { if (localStorage.getItem('diagen-theme') === 'light') document.documentElement.dataset.theme = 'light'; } catch {}</script>
  <link rel="stylesheet" href="style.css?v=${revision}">
  <script type="module" src="menu.js?v=${revision}"></script>
</head>
<body>
  <div class="site${council ? ' council-site' : ''}">
    <header class="masthead${council ? ' council-masthead' : ''}">
      ${council ? '<div class="council-lintel"></div><img src="assets/council-hall.jpg" width="1536" height="1024" alt="">' : '<img src="assets/header-restored.jpg" width="1526" height="1030" alt="">'}
      <a class="brand" href="index.html" aria-label="Клуб Di@gen, главная"><img src="assets/club-name.png" width="390" height="77" alt=""></a>
      <nav class="toolbar" aria-label="Управление страницей">
        <a href="${back}"><span>вернуть назад</span></a>
        ${council ? '' : '<a class="home-arch" href="index.html" aria-label="На главную"></a>'}
        <button type="button" aria-controls="sections" aria-expanded="false"><span>открыть меню</span></button>
      </nav>
    </header>
    <div class="chamber">
      ${wall('left')}
      ${wall('right')}
      <nav id="sections" class="sections" aria-label="Разделы клуба" hidden>
        <div class="sections-panel"><div class="sections-links">${links}</div></div>
        ${wall('right')}
        <div class="sections-crown" aria-hidden="true">
          <div class="sections-crown-position">${wall('right')}</div>
        </div>
      </nav>
      <main>${content}</main>
    </div>
    <img class="footer" src="assets/footer.png" width="1428" height="139" alt="">
  </div>
  <div class="page-controls">
    <button class="theme-toggle" type="button" aria-label="Светлая тема" aria-pressed="false">
      <span aria-hidden="true">☼</span>
    </button>
    <button class="side-toggle" type="button" aria-controls="sections" aria-expanded="false" aria-label="Открыть меню">
      <span aria-hidden="true"></span>
    </button>
  </div>
</body>
</html>`;
}

function councilRoom() {
  return `<section class="council-room" aria-labelledby="council-title">
    <div class="council-conversation">
      <h1 id="council-title">Зал совещаний</h1>
      <div class="council-log" role="log" aria-label="Сообщения зала">
        <div class="council-message">
          <strong>Брат Артемий</strong>
          <p>Если верно, что добродетель есть знание о добродетели, а Сократ знает только то, что ничего не знает, то обладает ли сам Сократ добродетелью?</p>
        </div>
        <div class="council-message">
          <strong>Брат Димоний</strong>
          <p>Исходя из сказанного, можно допустить, что Сократ, по его же словам, не знает ничего, а значит, не знает, что есть добродетель. А значит, не обладает добродетелью?</p>
        </div>
      </div>
      <form class="council-compose">
        <label for="council-message">Реплика Ученика</label>
        <textarea id="council-message" rows="3" maxlength="1200" required aria-describedby="council-storage"></textarea>
        <button type="submit">Отправить</button>
        <small id="council-storage">Демонстрация. Реплики сохраняются в этом браузере.</small>
      </form>
    </div>
    <aside class="council-participants" aria-label="Роли в зале">
      <figure><img src="assets/council-master.jpg" width="320" height="320" alt=""><figcaption>Мастер</figcaption></figure>
      <figure><img src="assets/council-student.jpg" width="320" height="320" alt=""><figcaption>Ученик</figcaption></figure>
    </aside>
  </section>`;
}

function articlePage(article: Article) {
  const title = (article.titleLines ?? [article.title]).map(escape).join('<br>');
  const body = article.body.map(block => {
    if (typeof block === 'string') return `<p>${escape(block)}</p>`;
    if (Array.isArray(block)) return `<ul>${block.map(item => `<li>${escape(item)}</li>`).join('')}</ul>`;
    if ('heading' in block) return `<h2>${escape(block.heading)}</h2>`;

    const source = block.source;
    const href = source?.href;
    const citation = source
      ? ` <cite class="quote-source">${href && /^(https?:\/\/|#)/i.test(href)
        ? `<a href="${escape(href)}">${escape(source.label)}</a>`
        : escape(source.label)}</cite>`
      : '';
    return `<blockquote><p>${escape(block.quote)}${citation}</p></blockquote>`;
  }).join('');

  return page(article.title, `<article>
    <header class="article-header${article.image ? '' : ' text-only'}">
      <h1><span>Статья ${article.number}</span><img src="assets/bat-engraved.png" width="520" height="230" alt="">${title}</h1>
      ${article.image ? `<img class="cover" src="assets/${encodeURIComponent(article.image)}" alt="${escape(article.imageAlt ?? '')}">` : ''}
    </header>
    <div class="article-body">${body}</div>
  </article>`, `${article.section}.html`);
}

const contentDir = new URL('content/', root);
const filenames = (await readdir(contentDir)).filter(name => name.endsWith('.json'));
const articles = await Promise.all(filenames.map(async filename => {
  const text = await readFile(new URL(encodeURIComponent(filename), contentDir), 'utf8');
  return JSON.parse(text.replace(/^\uFEFF/, '')) as Article;
}));
articles.sort((left, right) => right.number - left.number);
const homeArticle = articles.find(article => article.number === 14) ?? articles[0];
if (new Set(articles.map(article => article.number)).size !== articles.length) {
  throw new Error('Номера статей должны быть уникальными.');
}

await mkdir(dist, { recursive: true });
await Promise.all([
  cp(new URL('assets/', root), new URL('assets/', dist), { recursive: true }),
  writeFile(new URL('style.css', dist), styles),
  writeFile(new URL('menu.js', dist), menuScript),
  ...articles.map(article => writeFile(new URL(`article-${article.number}.html`, dist), articlePage(article))),
  ...Object.entries(sections).map(([id, title]) => {
    if (id === 'council') {
      return writeFile(new URL('council.html', dist), page(title, councilRoom(), 'index.html', id));
    }
    const links = articles.filter(article => article.section === id).map(article =>
      `<li><a href="article-${article.number}.html">Статья ${article.number}. ${escape(article.title)}</a></li>`
    ).join('');
    return writeFile(new URL(`${id}.html`, dist), page(title,
      `<section class="section-index"><h1>${title}</h1>${links ? `<ul>${links}</ul>` : ''}</section>`,
      'index.html', id));
  }),
  writeFile(new URL('index.html', dist), homeArticle ? articlePage(homeArticle) : page('Правила', '', 'rules.html')),
]);

