/* ============================================================
   Gallery section: spotlight panels + filterable wall + lightbox
   Inspired by inspirations/gallery.js
   ============================================================ */
(function () {
  'use strict';

  const hero = document.getElementById('gHero');
  const wall = document.getElementById('gWall');
  const filtersEl = document.getElementById('gFilters');
  const dialog = document.getElementById('glDialog');
  if (!hero || !wall || !filtersEl || !dialog) return;

  const SHOW_PLACEHOLDERS = false;

  const CATS = {
    seasonal: 'Seasonal',
    characters: 'Characters',
    special: 'Special Art'
  };

  /* ---------- Spotlight: the three seasonal key visuals ---------- */
  const SPOTLIGHT = [
    { title: 'Season One',   sub: 'Key visual · 2023', src: 'images/covers/season1.webp', focus: '50% 42%' },
    { title: 'Season Two',   sub: 'Key visual · 2025', src: 'images/covers/season2.webp', focus: '50% 28%' },
    { title: 'Season Three', sub: 'Key visual · 2026', src: 'images/covers/season3.webp', focus: '50% 24%' }
  ].map((s, i) => ({ ...s, id: 'h' + i, cat: 'seasonal', hero: true, state: 'loaded' }));

  /* ---------- The wall: offline wiki images in images/gallery/ ---------- */
  const WALL = [
    ['seasonal',   'Season 1 — 1st Main Poster',           'Key visual · Season 1',                      'images/gallery/seasonal/s1-main-poster-1.png',                 '5/7'],
    ['characters', 'Maomao',                                'Character profile visual',                   'images/gallery/characters/char-maomao.png',                    '5/7'],
    ['special',    'Tanabata Limited Visual',               'Special visual · Jinshi & Maomao',           'images/gallery/special/special-tanabata-visual.png',           '5/7'],
    ['seasonal',   'Season 2 — 1st Main Poster',            'Key visual · Season 2',                      'images/gallery/seasonal/s2-main-poster-1.png',                 '5/7'],
    ['characters', 'Jinshi',                                'Character profile visual',                   'images/gallery/characters/char-jinshi.png',                    '5/7'],
    ['seasonal',   'Season 3 — 1st Main Visual',            'Key visual · Season 3',                      'images/gallery/seasonal/s3-main-visual-1.png',                 '5/7'],
    ['special',    'Halloween Visual',                      'Special visual · Jinshi & Maomao',           'images/gallery/special/special-halloween-visual.png',          '5/7'],
    ['characters', 'Gyokuyou',                              'Character profile visual',                   'images/gallery/characters/char-gyokuyou.png',                  '5/7'],
    ['seasonal',   'Cherry Blossom Viewing',                'Traveling through the Seasons · Maomao & Jinshi','images/gallery/seasonal/seasonal-cherry-blossom-viewing.png', '5/7'],
    ['seasonal',   'Season 1 — 2nd Main Poster',            'Key visual · Season 1',                      'images/gallery/seasonal/s1-main-poster-2.png',                 '5/7'],
    ['special',    'New Year Visual',                       'Special visual · Jinshi & Maomao',           'images/gallery/special/special-new-year-visual.png',           '5/7'],
    ['characters', 'Xiaolan',                               'Character profile visual',                   'images/gallery/characters/char-xiaolan.png',                   '5/7'],
    ['seasonal',   'Maple Leaves',                          'Traveling through the Seasons · Maomao & Jinshi','images/gallery/seasonal/seasonal-maple-leaves.png',          '5/7'],
    ['seasonal',   'Season 1 — 3rd Main Poster',            'Cour 2 key visual · Season 1',               'images/gallery/seasonal/s1-main-poster-3.png',                 '5/7'],
    ['special',    'Matsuya Ginza Exhibition Poster',       'Special artwork · 2025 Exhibition',          'images/gallery/special/special-matsuya-ginza-exhibition.png',  '5/7'],
    ['characters', 'Gaoshun',                               'Character profile visual',                   'images/gallery/characters/char-gaoshun.png',                   '5/7'],
    ['seasonal',   'Lotus',                                 'Traveling through the Seasons · Maomao & Jinshi','images/gallery/seasonal/seasonal-lotus.png',                 '5/7'],
    ['seasonal',   'Season 2 — Teaser Visual',              'Teaser art · Season 2',                      'images/gallery/seasonal/s2-teaser-art.png',                    '5/7'],
    ['special',    'Season 2 Celebratory Artwork',          'Special artwork · Touco Shino',              'images/gallery/special/special-touco-shino-s2-art.png',        '1/1'],
    ['characters', 'Loulan',                                'Season 2 · Character profile',               'images/gallery/characters/char-loulan.png',                    '5/7'],
    ['seasonal',   'Season 2 — 2nd Main Poster',            'Cour 2 key visual · Season 2',               'images/gallery/seasonal/s2-main-poster-2.png',                 '5/7'],
    ['seasonal',   'Wisteria',                              'Traveling through the Seasons · Trio',       'images/gallery/seasonal/seasonal-wisteria.png',                '5/7'],
    ['special',    '1 Day Left Until Broadcast',            'Special artwork · Natsu Hyūga',              'images/gallery/special/special-countdown-1day-natsu-hyuga.png','1/1'],
    ['characters', 'Shisui',                                'Season 2 · Character profile',               'images/gallery/characters/char-shisui.png',                    '5/7'],
    ['seasonal',   'Season 1 — 1st Main Visual (Textless)', 'Textless key visual · Season 1',             'images/gallery/seasonal/s1-main-visual-1-textless.png',        '5/7'],
    ['seasonal',   'Season 2 — Moon Prince Key Visual',     'Key visual · Jinshi',                        'images/gallery/seasonal/s2-moon-prince-key-visual.png',        '5/7'],
    ['seasonal',   'Season 3 & Film Announcement Visual',   'Teaser art · Season 3',                      'images/gallery/seasonal/s3-film-teaser-art.png',               '5/7'],
    ['special',    'Maomao',                                'Season 1 · Episode 1',                       'images/gallery/special/s1-ep01-maomao.png',                    '16/9']
  ].map(([cat, title, sub, src, ratio], i) => ({
    id: 'w' + i, cat, title, sub, ratio, src, state: null
  }));

  /* ---------- helpers ---------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const byId = (id) => SPOTLIGHT.concat(WALL).find((x) => x.id === id);
  const ICON = {
    close: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    prev:  '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    next:  '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>'
  };

  let filter = 'all';

  /* ---------- spotlight panels ---------- */
  hero.innerHTML = SPOTLIGHT.map((s, i) => `
    <button type="button" class="hp ${i === 0 ? 'active' : ''}" data-id="${s.id}"
            aria-label="Open ${esc(s.title)} key visual">
      <img src="${esc(s.src)}" alt="${esc(s.title)}" style="object-position:${s.focus}" draggable="false">
      <span class="hp-shade"></span>
      <span class="hp-num" aria-hidden="true">${pad(i + 1)}</span>
      <span class="hp-vert" aria-hidden="true">${esc(s.title)}</span>
      <span class="hp-cap">
        <b>${esc(s.title)}</b>
        <i>${esc(s.sub)}</i>
        <u>View full size</u>
      </span>
    </button>`).join('');

  function setActive(btn) {
    hero.querySelectorAll('.hp').forEach((b) => b.classList.toggle('active', b === btn));
  }
  hero.addEventListener('pointerenter', (e) => {
    const b = e.target.closest && e.target.closest('.hp');
    if (b) setActive(b);
  }, true);
  hero.addEventListener('focusin', (e) => {
    const b = e.target.closest('.hp');
    if (b) setActive(b);
  });
  hero.addEventListener('click', (e) => {
    const b = e.target.closest('.hp');
    if (b) openLightbox(byId(b.dataset.id));
  });
  hero.addEventListener('error', (e) => {
    if (e.target.tagName === 'IMG') e.target.classList.add('missing');
  }, true);

  /* ---------- filters ---------- */
  filtersEl.innerHTML = ['all', ...Object.keys(CATS)].map((k) => `
    <button type="button" class="g-chip ${k === filter ? 'active' : ''}" data-f="${k}">
      ${k === 'all' ? 'All' : CATS[k]}
    </button>`).join('');

  filtersEl.addEventListener('click', (e) => {
    const c = e.target.closest('.g-chip');
    if (!c) return;
    filter = c.dataset.f;
    filtersEl.querySelectorAll('.g-chip').forEach((x) => x.classList.toggle('active', x === c));
    renderWall(true);
  });

  /* ---------- wall ---------- */
  const visible = () => WALL.filter((it) =>
    (filter === 'all' || it.cat === filter) &&
    (SHOW_PLACEHOLDERS || it.state !== 'missing'));

  function cardHTML(it, k) {
    const cls = it.state === 'loaded' ? 'loaded' : it.state === 'missing' ? 'missing' : '';
    return `
      <button type="button" class="gc ${cls}" data-id="${it.id}" style="--r:${it.ratio};--i:${Math.min(k, 12)}"
              aria-label="${esc(it.title)}, ${esc(it.sub)}">
        <span class="gc-media">
          <span class="gc-ph" aria-hidden="true"><b>${pad(k + 1)}</b><small>${esc(it.src)}</small></span>
          <img src="${esc(it.src)}" alt="${esc(it.title)}" loading="lazy" draggable="false">
          <span class="gc-cap"><i>${esc(CATS[it.cat])}</i><b>${esc(it.title)}</b><small>${esc(it.sub)}</small></span>
        </span>
      </button>`;
  }

  function renderWall(animate) {
    const items = visible();
    wall.classList.toggle('animate', !!animate);
    wall.innerHTML = items.length
      ? items.map(cardHTML).join('')
      : '<p class="g-empty">Nothing here yet.</p>';
  }

  // image load / error (these events don't bubble, so listen in capture phase)
  wall.addEventListener('load', (e) => {
    const img = e.target;
    if (img.tagName !== 'IMG') return;
    const card = img.closest('.gc');
    const it = byId(card.dataset.id);
    it.state = 'loaded';
    if (img.naturalWidth && img.naturalHeight) {
      it.ratio = `${img.naturalWidth} / ${img.naturalHeight}`;
      card.style.setProperty('--r', it.ratio);
    }
    card.classList.remove('missing');
    card.classList.add('loaded');
  }, true);

  wall.addEventListener('error', (e) => {
    const img = e.target;
    if (img.tagName !== 'IMG') return;
    const card = img.closest('.gc');
    const it = byId(card.dataset.id);
    it.state = 'missing';
    card.classList.add('missing');
    if (!SHOW_PLACEHOLDERS) card.remove();
  }, true);

  wall.addEventListener('click', (e) => {
    const card = e.target.closest('.gc.loaded');
    if (card) openLightbox(byId(card.dataset.id));
  });

  /* ---------- lightbox ---------- */
  let list = [];
  let idx = 0;

  function renderLightbox() {
    const it = list[idx];
    dialog.innerHTML = `
      <button type="button" class="gl-close" aria-label="Close">${ICON.close}</button>
      <button type="button" class="gl-nav gl-prev" aria-label="Previous picture" ${idx <= 0 ? 'disabled' : ''}>${ICON.prev}</button>
      <figure class="gl-fig">
        <div class="gl-stage"><img src="${esc(it.src)}" alt="${esc(it.title)}" draggable="false"></div>
        <figcaption>
          <span class="gl-cat">${esc(CATS[it.cat])}</span>
          <b>${esc(it.title)}</b>
          <i>${esc(it.sub)}</i>
          <span class="gl-count">${idx + 1} / ${list.length}</span>
        </figcaption>
      </figure>
      <button type="button" class="gl-nav gl-next" aria-label="Next picture" ${idx >= list.length - 1 ? 'disabled' : ''}>${ICON.next}</button>`;
  }

  function openLightbox(item) {
    if (!item) return;
    list = SPOTLIGHT.concat(visible().filter((x) => x.state === 'loaded'));
    idx = Math.max(0, list.indexOf(item));
    renderLightbox();
    if (!dialog.open) dialog.showModal();
  }

  function step(d) {
    const n = idx + d;
    if (n >= 0 && n < list.length) { idx = n; renderLightbox(); }
  }

  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.closest('.gl-close')) { dialog.close(); return; }
    if (e.target.closest('.gl-prev')) step(-1);
    if (e.target.closest('.gl-next')) step(1);
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft')  { e.preventDefault(); step(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  });

  /* ---------- init ---------- */
  renderWall(true);
})();
