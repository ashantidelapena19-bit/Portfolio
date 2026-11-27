document.addEventListener('DOMContentLoaded', () => {
  const navbar = document.querySelector('.navbar');
  const navLinks = document.querySelectorAll('.navbar-links a');
  const sections = document.querySelectorAll('section[id]');

  let lastScrollY = window.scrollY;
  const scrollThreshold = 10; // minimum movement to trigger hide/show

  function updateNavbar() {
    const currentScrollY = window.scrollY;

    // 1. Scrolled styling (elevation & backdrop)
    if (currentScrollY > 30) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }

    // 2. Hide on scroll down, show on scroll up
    if (currentScrollY <= 0) {
      // At the very top: always show navbar
      navbar.classList.remove('hidden');
      lastScrollY = 0;
    } else if (Math.abs(currentScrollY - lastScrollY) > scrollThreshold) {
      if (currentScrollY > lastScrollY && currentScrollY > navbar.offsetHeight) {
        // Scrolling DOWN past navbar height -> hide
        navbar.classList.add('hidden');
      } else {
        // Scrolling UP -> reveal
        navbar.classList.remove('hidden');
      }
      lastScrollY = currentScrollY;
    }

    // 3. Scrollspy - Highlight active nav item based on section in viewport
    const scrollPosition = currentScrollY + navbar.offsetHeight + 60;
    let currentSectionId = '';

    // Check if user has reached bottom of page
    if (window.innerHeight + Math.ceil(currentScrollY) >= document.documentElement.scrollHeight - 50) {
      if (sections.length > 0) {
        currentSectionId = sections[sections.length - 1].getAttribute('id');
      }
    } else {
      sections.forEach(section => {
        const top = section.offsetTop;
        const height = section.offsetHeight;
        if (scrollPosition >= top && scrollPosition < top + height) {
          currentSectionId = section.getAttribute('id');
        }
      });
    }

    // Update active class on links
    navLinks.forEach(link => {
      const href = link.getAttribute('href');
      if (href === `#${currentSectionId}`) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  }

  // Ensure navbar shows when clicking any nav link
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      navbar.classList.remove('hidden');
    });
  });

  // 4. Flip card interaction (click / keyboard toggle)
  const flipCard = document.querySelector('.flip-card');
  if (flipCard) {
    flipCard.addEventListener('click', () => {
      flipCard.classList.toggle('flipped');
    });
    flipCard.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        flipCard.classList.toggle('flipped');
      }
    });
  }

  window.addEventListener('scroll', updateNavbar, { passive: true });
  updateNavbar(); // initial check

  // 5. Music toggle
  const bgm = document.getElementById('bgm');
  const musicBtn = document.getElementById('musicBtn');
  const navbarMusic = musicBtn ? musicBtn.closest('.navbar-music') : null;

  if (bgm && musicBtn) {
    let isPlaying = false;

    musicBtn.addEventListener('click', () => {
      isPlaying = !isPlaying;
      if (isPlaying) {
        bgm.play().catch(() => {
          // Autoplay policy blocked; revert state
          isPlaying = false;
          musicBtn.classList.remove('playing');
          if (navbarMusic) navbarMusic.classList.remove('playing');
          musicBtn.setAttribute('aria-pressed', 'false');
        });
      } else {
        bgm.pause();
      }
      musicBtn.classList.toggle('playing', isPlaying);
      if (navbarMusic) navbarMusic.classList.toggle('playing', isPlaying);
      musicBtn.setAttribute('aria-pressed', String(isPlaying));
    });
  }
  /* ============================================================
   Anime section — season carousel + episode browser
   Depends on anime-data.js (window.ANIME_SEASONS)
   ============================================================ */
(function () {
  'use strict';

  const SEASONS = window.ANIME_SEASONS || [];
  const stage = document.getElementById('scStage');
  const dotsWrap = document.getElementById('scDots');
  const panel = document.getElementById('episodePanel');
  const panelInner = document.getElementById('episodePanelInner');
  const dialog = document.getElementById('epDialog');
  const prevBtn = document.querySelector('.sc-prev');
  const nextBtn = document.querySelector('.sc-next');
  const carousel = document.getElementById('seasonCarousel');
  if (!stage || !SEASONS.length) return;

  const N = SEASONS.length;
  let active = 0;
  let panelOpen = false;
  let courFilter = 'all';

  /* ---------- helpers ---------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const dateFmt = new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  });
  const fmtDate = (iso) => dateFmt.format(new Date(iso + 'T00:00:00Z'));
  const fmtDub = (v) => {
    if (!v) return '\u2014';
    return v.startsWith('~') ? '~ ' + fmtDate(v.slice(1)) : fmtDate(v);
  };
  const todayISO = new Date().toISOString().slice(0, 10);
  const isUpcoming = (ep) => ep.air > todayISO;
  const pad = (n) => String(n).padStart(2, '0');
  const imgPath = (ep) => `images/episodes/s${ep.season}/e${pad(ep.number)}.jpg`;
  const season = () => SEASONS[active];
  const range = (s) => {
    const d = s.episodes.map((e) => e.air).sort();
    return `${fmtDate(d[0])} \u2192 ${fmtDate(d[d.length - 1])}`;
  };
  const courOf = (s, ep) => {
    if (!s.cours) return null;
    const i = s.cours.findIndex(([a, b]) => ep.overall >= a && ep.overall <= b);
    return i < 0 ? null : i + 1;
  };

  /* ---------- carousel slides ---------- */
  function slideMeta(s) {
    if (s.status === 'Now airing') {
      const aired = s.episodes.filter((e) => !isUpcoming(e)).length;
      return `${aired} aired \u00B7 ${s.episodes.length - aired} upcoming`;
    }
    return `${s.episodes.length} episodes`;
  }

  function buildSlides() {
    stage.innerHTML = SEASONS.map((s, i) => `
      <article class="sc-slide" data-index="${i}" tabindex="0" role="group"
               aria-roledescription="slide" aria-label="${esc(s.name)}, ${i + 1} of ${N}">
        <span class="sc-kanji" aria-hidden="true">${s.kanji}</span>
        <div class="sc-body">
          <span class="sc-status ${s.status === 'Now airing' ? 'live' : ''}">${esc(s.status)}</span>
          <p class="sc-years">${esc(s.years)}</p>
          <h3 class="sc-title">${esc(s.name)}</h3>
          <p class="sc-count">${esc(slideMeta(s))}</p>
          <p class="sc-note">${esc(s.note)}</p>
          <p class="sc-range">${esc(range(s))}</p>
        </div>
        <span class="sc-cta" aria-hidden="true">
          <span class="sc-cta-text">Tap to view episodes</span>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor"
               stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
        </span>
      </article>`).join('');

    dotsWrap.innerHTML = SEASONS.map((s, i) =>
      `<button type="button" class="sc-dot" data-index="${i}" aria-label="Go to ${esc(s.name)}"></button>`
    ).join('');
  }

  function positionSlides() {
    stage.querySelectorAll('.sc-slide').forEach((el, i) => {
      const pos = ((i - active + N + Math.floor(N / 2)) % N) - Math.floor(N / 2);
      el.dataset.pos = String(pos);
      el.classList.toggle('is-open', pos === 0 && panelOpen);
      el.setAttribute('aria-current', pos === 0 ? 'true' : 'false');
      const cta = el.querySelector('.sc-cta-text');
      if (cta) cta.textContent = (pos === 0 && panelOpen) ? 'Hide episodes' : (pos === 0 ? 'Tap to view episodes' : 'Tap to select');
    });
    dotsWrap.querySelectorAll('.sc-dot').forEach((d, i) => {
      d.classList.toggle('active', i === active);
      d.setAttribute('aria-current', i === active ? 'true' : 'false');
    });
  }

  function setActive(i) {
    active = (i + N) % N;
    courFilter = 'all';
    positionSlides();
    if (panelOpen) renderPanel(true);
  }

  /* ---------- episode panel ---------- */
  function renderPanel(animate) {
    const s = season();
    const eps = s.episodes.filter((ep) => {
      if (courFilter === 'all' || !s.cours) return true;
      return courOf(s, ep) === Number(courFilter);
    });

    const chips = s.cours ? `
      <div class="ep-filters" role="group" aria-label="Filter by cour">
        <button type="button" class="ep-chip ${courFilter === 'all' ? 'active' : ''}" data-cour="all">All</button>
        ${s.cours.map(([a, b], i) => `
          <button type="button" class="ep-chip ${courFilter === String(i + 1) ? 'active' : ''}" data-cour="${i + 1}">
            Cour ${i + 1} <small>Ep ${a - s.episodes[0].overall + 1}\u2013${b - s.episodes[0].overall + 1}</small>
          </button>`).join('')}
      </div>` : '';

    panelInner.innerHTML = `
      <div class="ep-head">
        <div>
          <h3 class="ep-head-title">${esc(s.name)} <span>Episodes</span></h3>
          <p class="ep-head-sub">${esc(s.years)} \u00B7 ${esc(slideMeta(s))}</p>
        </div>
        ${chips}
        <button type="button" class="ep-close" aria-label="Close episode list">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"
               stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>
      <ul class="ep-grid ${animate ? 'animate' : ''}">
        ${eps.map((ep, i) => episodeCard(ep, i)).join('')}
      </ul>`;
  }

  function episodeCard(ep, i) {
    const upcoming = isUpcoming(ep);
    return `
      <li style="--i:${Math.min(i, 14)}">
        <button type="button" class="ep-card ${upcoming ? 'is-upcoming' : ''}" data-overall="${ep.overall}">
          <span class="ep-thumb">
            <span class="ep-ph" aria-hidden="true">${pad(ep.number)}</span>
            <img src="${imgPath(ep)}" alt="" loading="lazy">
            <span class="ep-badge">EP ${pad(ep.number)}</span>
            ${upcoming ? '<span class="ep-soon">Upcoming</span>' : ''}
          </span>
          <span class="ep-info">
            <span class="ep-title">${esc(ep.title)}</span>
            <span class="ep-jp">${esc(ep.jp)} <em>${esc(ep.romaji)}</em></span>
            <span class="ep-date">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"
                   stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>
              ${fmtDate(ep.air)}
            </span>
          </span>
        </button>
      </li>`;
  }

  function openPanel() {
    panelOpen = true;
    panel.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');
    renderPanel(true);
    positionSlides();
    setTimeout(() => panel.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
  }

  function closePanel() {
    panelOpen = false;
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
    positionSlides();
  }

  /* ---------- episode detail dialog ---------- */
  let dialogEp = null;

  function renderDialog(ep) {
    dialogEp = ep;
    const s = SEASONS[ep.season - 1];
    const list = s.episodes;
    const idx = list.indexOf(ep);
    const cour = courOf(s, ep);
    const rows = [
      ['Air date (JP)', fmtDate(ep.air)],
      ['English dub', fmtDub(ep.dub)],
      ['Blu-ray', ep.bluray ? `Volume ${ep.bluray}` : '\u2014'],
      ['Overall', `Episode ${ep.overall}`]
    ];
    if (cour) rows.push(['Cour', `Cour ${cour}`]);

    dialog.innerHTML = `
      <div class="dlg-media ep-thumb">
        <span class="ep-ph" aria-hidden="true">${pad(ep.number)}</span>
        <img src="${imgPath(ep)}" alt="Screenshot from ${esc(ep.title)}">
        <button type="button" class="dlg-close" aria-label="Close">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"
               stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>
      <div class="dlg-body">
        <p class="dlg-kicker">${esc(s.name)} \u00B7 Episode ${ep.number}</p>
        <h3 class="dlg-title">${esc(ep.title)}</h3>
        <p class="dlg-jp">${esc(ep.jp)} <em>${esc(ep.romaji)}</em></p>
        <dl class="dlg-facts">
          ${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}
        </dl>
        <p class="dlg-syn ${ep.synopsis ? '' : 'muted'}">${ep.synopsis ? esc(ep.synopsis) : 'No synopsis has been published for this episode yet.'}</p>
        <div class="dlg-nav">
          <button type="button" class="dlg-step" data-step="-1" ${idx <= 0 ? 'disabled' : ''}>\u2039 Previous</button>
          <button type="button" class="dlg-step" data-step="1" ${idx >= list.length - 1 ? 'disabled' : ''}>Next \u203A</button>
        </div>
      </div>`;
  }

  function openDialog(overall) {
    const ep = season().episodes.find((e) => e.overall === overall);
    if (!ep) return;
    renderDialog(ep);
    if (!dialog.open) dialog.showModal();
  }

  /* ---------- events ---------- */
  // Slide click: side slide -> centre it; centre slide -> toggle episodes
  let dragged = false;
  stage.addEventListener('click', (e) => {
    if (dragged) { dragged = false; return; }
    const slide = e.target.closest('.sc-slide');
    if (!slide) return;
    const i = Number(slide.dataset.index);
    if (i !== active) { setActive(i); return; }
    panelOpen ? closePanel() : openPanel();
  });
  stage.addEventListener('keydown', (e) => {
    const slide = e.target.closest('.sc-slide');
    if (slide && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      slide.click();
    }
  });

  prevBtn && prevBtn.addEventListener('click', () => setActive(active - 1));
  nextBtn && nextBtn.addEventListener('click', () => setActive(active + 1));
  dotsWrap.addEventListener('click', (e) => {
    const d = e.target.closest('.sc-dot');
    if (d) setActive(Number(d.dataset.index));
  });
  carousel.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); setActive(active - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); setActive(active + 1); }
  });

  // Swipe / drag
  let startX = null;
  stage.addEventListener('pointerdown', (e) => { startX = e.clientX; dragged = false; });
  stage.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 50) {
      dragged = true;
      setActive(active + (dx < 0 ? 1 : -1));
    }
  });
  stage.addEventListener('pointercancel', () => { startX = null; });

  // Panel interactions
  panel.addEventListener('click', (e) => {
    if (e.target.closest('.ep-close')) { closePanel(); return; }
    const chip = e.target.closest('.ep-chip');
    if (chip) { courFilter = chip.dataset.cour; renderPanel(false); return; }
    const card = e.target.closest('.ep-card');
    if (card) openDialog(Number(card.dataset.overall));
  });

  // Screenshot fallbacks: if an image is missing, the numbered placeholder shows
  const onImgError = (e) => {
    if (e.target.tagName === 'IMG') e.target.classList.add('missing');
  };
  panel.addEventListener('error', onImgError, true);
  dialog.addEventListener('error', onImgError, true);

  // Dialog interactions
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.closest('.dlg-close')) { dialog.close(); return; }
    const step = e.target.closest('.dlg-step');
    if (step && dialogEp) {
      const list = SEASONS[dialogEp.season - 1].episodes;
      const next = list[list.indexOf(dialogEp) + Number(step.dataset.step)];
      if (next) renderDialog(next);
    }
  });

  /* ---------- init ---------- */
  buildSlides();
  positionSlides();
})();
/* ============================================================
   Anime section: episode data + season carousel (single file)
   Part 1: data (window.ANIME_SEASONS)   Part 2: carousel/episode UI
   ============================================================ */

/* ===================== PART 1: DATA ===================== */
/* ============================================================
   The Apothecary Diaries (Anime) — episode data
   Sources: Kusuriya Fandom wiki (titles, JP air dates, dub dates,
   Blu-ray volumes) cross-checked with Wikipedia's episode list.
   Row format:
   [overall#, title, japanese, romaji, jpAirDate, dubDate, synopsis]
   - dubDate: 'YYYY-MM-DD'  = confirmed
              '~YYYY-MM-DD' = tentative / derived (shown with "~")
              null          = not listed
   - synopsis: short summary, or null when none is published yet
   ============================================================ */
(function () {
  'use strict';

  // Season 2 dubs consistently follow Japan by 14 days.
  // Confirmed on the wiki for eps 25, 27, 28 and 48; the rest are derived.
  const plus14 = (iso) => {
    const d = new Date(iso + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + 14);
    return d.toISOString().slice(0, 10);
  };
  const s2Dub = (n, iso) => ([25, 27, 28, 48].includes(n) ? '' : '~') + plus14(iso);

  /* ---------------- Season 1 (Ep 1–24) ---------------- */
  const S1 = [
    [1,  'Maomao', '猫猫', 'Maomao', '2023-10-22', '2023-11-04',
      'Kidnapped into palace service, Maomao quietly saves an infant by exposing a poisonous face powder.'],
    [2,  'Chilly Apothecary', '無愛想な薬師', 'Buaisōna Kusushi', '2023-10-22', '2023-11-04',
      'As Gyokuyou\u2019s poison taster, Maomao pins a soldiers\u2019 poisoning on toxic smoke and brews an overly potent tonic.'],
    [3,  'The Unsettling Matter of the Spirit', '幽霊騒動', 'Yūrei Sōdō', '2023-10-22', '2023-11-04',
      'A ghostly dancer haunts the palace wall, and Maomao reads the \u201Cmadness\u201D as a performance born of love.'],
    [4,  'The Threat', '恫喝', 'Dōkatsu', '2023-10-29', '2023-11-11',
      'Sent to cure Lady Lihua, Maomao uncovers the banned powder behind her illness.'],
    [5,  'Covert Operations', '暗躍', 'Anyaku', '2023-11-06', null,
      'A \u201Ccurse\u201D rash, a looming garden party and painted freckles draw Jinshi\u2019s attention to Maomao.'],
    [6,  'The Garden Party', '園遊会', 'Enyūkai', '2023-11-12', null,
      'Poison turns up in the soup at the garden party, and Maomao works out who it was really meant for.'],
    [7,  'Homecoming', '里帰り', 'Satogaeri', '2023-11-19', '2023-12-02',
      'Fingerprints on a silver bowl point to bullying, and Maomao finally gets a trip home.'],
    [8,  'Wheat Stalks', '麦稈', 'Mugiwara', '2023-11-26', '2023-12-09',
      'At the Verdigris House, a suspected double suicide turns out to be a calculated act of revenge.'],
    [9,  'Suicide or Murder?', '自殺か他殺か', 'Jisatsu ka Tasatsu ka', '2023-12-03', null,
      'Two deaths in the palace test Maomao\u2019s knack for telling suicide from murder.'],
    [10, 'Honey', '蜂蜜', 'Hachimitsu', '2023-12-10', '2024-01-06',
      'Gossip, a tea party and a spoonful of honey lead Maomao toward Consort Ah-Duo\u2019s past.'],
    [11, 'Reducing Two to One', '二つを一つに', 'Futatsu o Hitotsu ni', '2023-12-17', null,
      'Maomao confronts the truth behind two infant tragedies and Fengming\u2019s desperate scheme.'],
    [12, 'The Eunuch and the Courtesan', '宦官と妓女', 'Kangan to Gijo', '2023-12-24', '2024-01-13',
      'Dismissed from the palace, Maomao returns to the brothel, until Jinshi steps in to buy out her contract.'],
    [13, 'Serving in the Outer Court', '外廷勤務', 'Gaitei Kinmu', '2024-01-07', '2024-01-20',
      'Back in the palace, Maomao settles into a new post as Jinshi\u2019s attendant in the outer court.'],
    [14, 'The New Pure Consort', '新しい淑妃', 'Atarashī Shuku-hi', '2024-01-14', '2024-01-27',
      'Maomao coaches the new Pure Consort, then investigates an explosion at a food warehouse.'],
    [15, 'Raw Fish', '膾', 'Namasu', '2024-01-21', '2024-02-03',
      'A bureaucrat\u2019s collapse after a raw-fish dinner traces back to an imported seaweed and a vengeful brother.'],
    [16, 'Lead', '鉛', 'Namari', '2024-01-28', '2024-02-10',
      'A craftsman\u2019s strange will hides a puzzle that Maomao solves with a glass fishbowl.'],
    [17, 'A Jaunt Around Town', '街歩き', 'Machiaruki', '2024-02-04', '2024-02-17',
      'Maomao disguises Jinshi for a stroll through the city and talks about life at the brothel.'],
    [18, 'Lakan', '羅漢', 'Rakan', '2024-02-11', '2024-02-24',
      'A visit home stirs family secrets while Lakan\u2019s interest in Maomao grows.'],
    [19, 'Chance or Something More', '偶然か必然か', 'Gūzen ka Hitsuzen ka', '2024-02-18', null,
      'Clues from the warehouse blast converge on a ceremony where Jinshi\u2019s life is at stake.'],
    [20, 'Thornapple', '曼荼羅華', 'Mandarake', '2024-02-25', '2024-03-09',
      'Recovering at Jinshi\u2019s home, Maomao lays out the plot and chases a legendary \u201Cresurrection\u201D drug.'],
    [21, 'How to Buy Out a Contract', '身請け作戦', 'Miuke Sakusen', '2024-03-03', null,
      'A paper-making puzzle and a soldier\u2019s plan to buy out a courtesan keep Maomao busy.'],
    [22, 'Blue Roses', '青い薔薇', 'Aoi Sōbi', '2024-03-10', '2024-03-23',
      'Maomao takes on Lakan\u2019s challenge: grow blue roses in time for the spring party.'],
    [23, 'Balsam and Woodsorrel', '鳳仙花と片喰', 'Hōsenka to Katakumi', '2024-03-17', null,
      'A tense chess match against Lakan ends with a poisoned cup and a story about Fengxian.'],
    [24, 'Jinshi and Maomao', '壬氏と猫猫', 'Jinshi to Maomao', '2024-03-24', '2024-04-06',
      'Lakan makes a choice at the Verdigris, while Jinshi and Maomao share a quiet moment on the palace wall.']
  ];

  /* ---------------- Season 2 (Ep 25–48) ---------------- */
  const S2_RAW = [
    [25, 'Maomao and Maomao', '猫猫と毛毛', 'Maomao to Maomao', '2025-01-10',
      'A stray kitten, a spreading novel and talk of an incoming caravan mark the season\u2019s return.'],
    [26, 'Caravan', '隊商', 'Taishō', '2025-01-17',
      'Goods from a foreign caravan bring fashionable scented oils that could harm expectant mothers.'],
    [27, 'Corpse Fungus', '冬人夏草', 'Tōjin Kasō', '2025-01-24',
      'A concubine\u2019s death and rare mushrooms in the north forest lead Maomao to a hidden body.'],
    [28, 'Mirrors', '鏡', 'Kagami', '2025-01-31',
      'Identical twins, a puzzling pregnancy and envoys in search of a legendary beauty.'],
    [29, 'The Moon Fairy', '月精', 'Gessei', '2025-02-07',
      'Maomao stages a moonlit illusion with moths to impress the foreign envoys.'],
    [30, 'The Crystal Pavilion, For the Third Time', 'みたび、水晶宮', 'Mitabi, Suishōgū', '2025-02-14',
      'A sick servant and a stash of banned goods expose a rival\u2019s long-held grudge.'],
    [31, 'The Shrine of Choosing', '選択の廟', 'Sentaku no Byō', '2025-02-21',
      'A visit to the old shrine reveals what its mysterious test was really built to measure.'],
    [32, 'The Empress Dowager', '皇太后', 'Kōtaigō', '2025-02-28',
      'The Empress Dowager asks Maomao to look into whether she cursed the late emperor.'],
    [33, 'The Late Emperor', '先帝', 'Sentei', '2025-03-07',
      'Inside the late emperor\u2019s room, a hidden painting explains why his body never decayed.'],
    [34, 'A Ghost Story', '怪談', 'Kaidan', '2025-03-14',
      'Ghost stories at a late-night gathering turn out to have a very physical cause.'],
    [35, 'The Hunt', '狩り', 'Kari', '2025-03-21',
      'Jinshi plans to reveal a secret to Maomao on a hunting trip until assassins strike.'],
    [36, 'Ka Zuigetsu', '華瑞月', 'Ka Zuigetsu', '2025-03-28',
      'Stranded together, Maomao and Jinshi help unmask the would-be killers.'],
    [37, 'The Baths', '湯殿', 'Yudono', '2025-04-04',
      'Maomao and Shisui work the rear-palace baths to help Xiaolan plan her future.'],
    [38, 'The Dancing Ghost', '踊る幽霊', 'Odoru Yūrei', '2025-04-11',
      'A ghost haunting Lishu\u2019s pavilion has a surprisingly ordinary explanation.'],
    [39, 'Ice', '氷菓', 'Aisu', '2025-04-18',
      'A dropped block of ice leads to a homemade treat, then to a worrying breech pregnancy.'],
    [40, 'Festering Resentment', '巣食う悪意', 'Sukuu Akui', '2025-04-25',
      'Maomao suspects dangerous knowledge is being spread through the palace, then vanishes.'],
    [41, 'Fox Village', '狐の里', 'Kitsune no Sato', '2025-05-02',
      'Jinshi searches for the missing Maomao as she is carried off with Suirei and Shisui.'],
    [42, 'Lantern Plant', '鬼灯', 'Hōzuki', '2025-05-09',
      'Gyokuyou\u2019s labor begins while Jinshi digs into hidden identities and a wider plot.'],
    [43, 'Festival', '祭り', 'Matsuri', '2025-05-23',
      'At a harvest festival, Maomao stumbles on a secret workshop.'],
    [44, 'The Stronghold', '砦', 'Toride', '2025-05-31',
      'Taken to the Shi stronghold, Maomao learns what the clan is preparing.'],
    [45, 'Taibon', '蟇盆', 'Taibon', '2025-06-06',
      'Punished in a pit of venomous creatures, Maomao uncovers the stronghold\u2019s secrets.'],
    [46, 'Royal Guard', '禁軍', 'Kingun', '2025-06-13',
      'As the royal guard closes in, Maomao makes a promise to Shisui.'],
    [47, 'The Shi Clan', '子の一族', 'Shi no Ichizoku', '2025-06-27',
      'The assault on the Shi stronghold forces some painful truths into the open.'],
    [48, 'The Beginning', 'はじまり', 'Hajimari', '2025-07-04',
      'In the aftermath, the survivors begin again.']
  ];
  const S2 = S2_RAW.map(([n, t, jp, ro, d, syn]) => [n, t, jp, ro, d, s2Dub(n, d), syn]);

  /* ---------------- Season 3 (Ep 49+, airing) ---------------- */
  // Synopses are not published on the wiki yet, so they are left empty.
  const S3 = [
    [49, 'Locusts', '蝗', 'Inago', '2026-10-02', '2026-10-16', null],
    [50, 'The Fire-Rat Cloak', '火鼠の皮衣', 'Hinezumi no Kawagoromo', '2026-10-09', '2026-10-23', null],
    [51, 'Let Them Eat Cake', '麺麭がなければ', 'Pan ga Nakereba', '2026-10-16', '2026-10-30', null],
    [52, 'The Last Volume', '最後の一冊', 'Saigo no Issatsu', '2026-10-23', '2026-11-06', null],
    [53, 'The White-Snake Immortal', '白蛇仙女', 'Hakuja Sen\u2019nyo', '2026-10-30', '2026-11-13', null],
    [54, 'The Paper Village', '紙の村', 'Kami no Mura', '2026-11-06', '~2026-11-20', null],
    [55, 'The Bet', '賭け', 'Kake', '2026-11-13', '~2026-11-27', null],
    [56, 'Hemp and Folk Religion', '麻と民間信仰', 'Asa to Minkan Shinkō', '2026-11-20', '~2026-12-04', null],
    [57, 'Problems Accumulate', '積み重なる問題', 'Tsumikasanaru Mondai', '2026-11-27', '~2026-12-11', null]
  ];

  /* ---------------- Season cards + episode objects ---------------- */
  const toEps = (rows, season, firstOverall, bluray) =>
    rows.map(([n, title, jp, romaji, air, dub, synopsis]) => ({
      overall: n,
      number: n - firstOverall + 1,
      season,
      title, jp, romaji, air, dub, synopsis,
      bluray: bluray(n)
    }));

  window.ANIME_SEASONS = [
    {
      id: 1,
      name: 'Season One',
      kanji: '壱',
      cover: 'images/covers/season1.webp',
      years: '2023 – 2024',
      status: 'Completed',
      note: 'Two cours \u00B7 Ep 1\u201324',
      cours: [[1, 12], [13, 24]],
      episodes: toEps(S1, 1, 1, (n) => Math.ceil(n / 6))
    },
    {
      id: 2,
      name: 'Season Two',
      kanji: '弐',
      cover: 'images/covers/season2.webp',
      years: '2025',
      status: 'Completed',
      note: 'Two cours \u00B7 Ep 25\u201348',
      cours: [[25, 36], [37, 48]],
      episodes: toEps(S2, 2, 25, (n) => Math.ceil((n - 24) / 6))
    },
    {
      id: 3,
      name: 'Season Three',
      kanji: '参',
      cover: 'images/covers/season3.webp',
      years: '2026 – 2027',
      status: 'Now airing',
      note: 'Part 1 airing \u00B7 Part 2 in April 2027',
      cours: null,
      episodes: toEps(S3, 3, 49, (n) => (n <= 54 ? 1 : n <= 56 ? 2 : null))
    }
  ];
})();

/* ===================== PART 2: CAROUSEL ===================== */
/* ============================================================
   Anime section — season carousel + episode browser
   Depends on anime-data.js (window.ANIME_SEASONS)
   ============================================================ */
(function () {
  'use strict';

  const SEASONS = window.ANIME_SEASONS || [];
  const stage = document.getElementById('scStage');
  const dotsWrap = document.getElementById('scDots');
  const panel = document.getElementById('episodePanel');
  const panelInner = document.getElementById('episodePanelInner');
  const dialog = document.getElementById('epDialog');
  const prevBtn = document.querySelector('.sc-prev');
  const nextBtn = document.querySelector('.sc-next');
  const carousel = document.getElementById('seasonCarousel');
  if (!stage || !SEASONS.length) return;

  const N = SEASONS.length;
  let active = 0;
  let panelOpen = false;
  let courFilter = 'all';

  /* ---------- helpers ---------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const dateFmt = new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  });
  const fmtDate = (iso) => dateFmt.format(new Date(iso + 'T00:00:00Z'));
  const fmtDub = (v) => {
    if (!v) return '\u2014';
    return v.startsWith('~') ? '~ ' + fmtDate(v.slice(1)) : fmtDate(v);
  };
  const todayISO = new Date().toISOString().slice(0, 10);
  const isUpcoming = (ep) => ep.air > todayISO;
  const pad = (n) => String(n).padStart(2, '0');
  // Screenshot sources, tried in order until one loads:
  //  1) your own file in images/episodes/s{season}/e{NN}.jpg  (overrides everything)
  //  2) the wiki's file (Special:FilePath), trying .jpg, .png, then .webp
  const WIKI_FILE = 'https://kusuriya.fandom.com/wiki/Special:FilePath/';
  const imgSources = (ep) => {
    const name = `KusuriyaHitorigoto-Anime-S${pad(ep.season)}-Ep${pad(ep.number)}`;
    const local = `images/episodes/s${ep.season}/e${pad(ep.number)}`;
    return [
      `${local}.jpg`,
      `${local}.webp`,
      `${local}.png`,
      `${WIKI_FILE}${name}.jpg`,
      `${WIKI_FILE}${name}.png`,
      `${WIKI_FILE}${name}.webp`
    ];
  };
  const imgAttrs = (ep) => {
    const [first, ...rest] = imgSources(ep);
    return `src="${first}" data-fallbacks="${rest.join('|')}" referrerpolicy="no-referrer"`;
  };
  const season = () => SEASONS[active];
  const range = (s) => {
    const d = s.episodes.map((e) => e.air).sort();
    return `${fmtDate(d[0])} \u2192 ${fmtDate(d[d.length - 1])}`;
  };
  const courOf = (s, ep) => {
    if (!s.cours) return null;
    const i = s.cours.findIndex(([a, b]) => ep.overall >= a && ep.overall <= b);
    return i < 0 ? null : i + 1;
  };

  /* ---------- carousel slides ---------- */
  function slideMeta(s) {
    if (s.status === 'Now airing') {
      const aired = s.episodes.filter((e) => !isUpcoming(e)).length;
      return `${aired} aired \u00B7 ${s.episodes.length - aired} upcoming`;
    }
    return `${s.episodes.length} episodes`;
  }

  function buildSlides() {
    stage.innerHTML = SEASONS.map((s, i) => `
      <article class="sc-slide" data-index="${i}" tabindex="0" role="group"
               aria-roledescription="slide" aria-label="${esc(s.name)}, ${i + 1} of ${N}">
        <div class="sc-photo">
          <img src="${esc(s.cover)}" alt="${esc(s.name)} key visual" draggable="false">
          <span class="sc-status ${s.status === 'Now airing' ? 'live' : ''}">${esc(s.status)}</span>
          <span class="sc-seal" aria-hidden="true">${s.kanji}</span>
        </div>
        <div class="sc-caption">
          <h3 class="sc-title">${esc(s.name)}</h3>
          <p class="sc-count">${esc(slideMeta(s))}</p>
          <p class="sc-range">${esc(range(s))}</p>
          <span class="sc-cta" aria-hidden="true">
            <span class="sc-cta-text">Tap to view episodes</span>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor"
                 stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
          </span>
        </div>
      </article>`).join('');

    dotsWrap.innerHTML = SEASONS.map((s, i) =>
      `<button type="button" class="sc-dot" data-index="${i}" aria-label="Go to ${esc(s.name)}"></button>`
    ).join('');
  }

  function positionSlides() {
    stage.querySelectorAll('.sc-slide').forEach((el, i) => {
      const pos = ((i - active + N + Math.floor(N / 2)) % N) - Math.floor(N / 2);
      el.dataset.pos = String(pos);
      el.classList.toggle('is-open', pos === 0 && panelOpen);
      el.setAttribute('aria-current', pos === 0 ? 'true' : 'false');
      const cta = el.querySelector('.sc-cta-text');
      if (cta) cta.textContent = (pos === 0 && panelOpen) ? 'Hide episodes' : (pos === 0 ? 'Tap to view episodes' : 'Tap to select');
    });
    dotsWrap.querySelectorAll('.sc-dot').forEach((d, i) => {
      d.classList.toggle('active', i === active);
      d.setAttribute('aria-current', i === active ? 'true' : 'false');
    });
  }

  function setActive(i) {
    active = (i + N) % N;
    courFilter = 'all';
    positionSlides();
    if (panelOpen) renderPanel(true);
  }

  /* ---------- episode panel ---------- */
  function renderPanel(animate) {
    const s = season();
    const eps = s.episodes.filter((ep) => {
      if (courFilter === 'all' || !s.cours) return true;
      return courOf(s, ep) === Number(courFilter);
    });

    const chips = s.cours ? `
      <div class="ep-filters" role="group" aria-label="Filter by cour">
        <button type="button" class="ep-chip ${courFilter === 'all' ? 'active' : ''}" data-cour="all">All</button>
        ${s.cours.map(([a, b], i) => `
          <button type="button" class="ep-chip ${courFilter === String(i + 1) ? 'active' : ''}" data-cour="${i + 1}">
            Cour ${i + 1} <small>Ep ${a - s.episodes[0].overall + 1}\u2013${b - s.episodes[0].overall + 1}</small>
          </button>`).join('')}
      </div>` : '';

    panelInner.innerHTML = `
      <div class="ep-head">
        <div>
          <h3 class="ep-head-title">${esc(s.name)} <span>Episodes</span></h3>
          <p class="ep-head-sub">${esc(s.years)} \u00B7 ${esc(slideMeta(s))}</p>
        </div>
        ${chips}
        <button type="button" class="ep-close" aria-label="Close episode list">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"
               stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>
      <ul class="ep-grid ${animate ? 'animate' : ''}">
        ${eps.map((ep, i) => episodeCard(ep, i)).join('')}
      </ul>`;
  }

  function episodeCard(ep, i) {
    const upcoming = isUpcoming(ep);
    return `
      <li style="--i:${Math.min(i, 14)}">
        <button type="button" class="ep-card ${upcoming ? 'is-upcoming' : ''}" data-overall="${ep.overall}">
          <span class="ep-thumb">
            <span class="ep-ph" aria-hidden="true">${pad(ep.number)}</span>
            <img ${imgAttrs(ep)} alt="" loading="lazy">
            <span class="ep-badge">EP ${pad(ep.number)}</span>
            ${upcoming ? '<span class="ep-soon">Upcoming</span>' : ''}
          </span>
          <span class="ep-info">
            <span class="ep-title">${esc(ep.title)}</span>
            <span class="ep-jp">${esc(ep.jp)} <em>${esc(ep.romaji)}</em></span>
            <span class="ep-date">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"
                   stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>
              ${fmtDate(ep.air)}
            </span>
          </span>
        </button>
      </li>`;
  }

  function openPanel() {
    panelOpen = true;
    panel.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');
    renderPanel(true);
    positionSlides();
    setTimeout(() => panel.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
  }

  function closePanel() {
    panelOpen = false;
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
    positionSlides();
  }

  /* ---------- episode detail dialog ---------- */
  let dialogEp = null;

  function renderDialog(ep) {
    dialogEp = ep;
    const s = SEASONS[ep.season - 1];
    const list = s.episodes;
    const idx = list.indexOf(ep);
    const cour = courOf(s, ep);
    const rows = [
      ['Air date (JP)', fmtDate(ep.air)],
      ['English dub', fmtDub(ep.dub)],
      ['Blu-ray', ep.bluray ? `Volume ${ep.bluray}` : '\u2014'],
      ['Overall', `Episode ${ep.overall}`]
    ];
    if (cour) rows.push(['Cour', `Cour ${cour}`]);

    dialog.innerHTML = `
      <div class="dlg-media ep-thumb">
        <span class="ep-ph" aria-hidden="true">${pad(ep.number)}</span>
        <img ${imgAttrs(ep)} alt="Screenshot from ${esc(ep.title)}">
        <button type="button" class="dlg-close" aria-label="Close">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"
               stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>
      <div class="dlg-body">
        <p class="dlg-kicker">${esc(s.name)} \u00B7 Episode ${ep.number}</p>
        <h3 class="dlg-title">${esc(ep.title)}</h3>
        <p class="dlg-jp">${esc(ep.jp)} <em>${esc(ep.romaji)}</em></p>
        <dl class="dlg-facts">
          ${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}
        </dl>
        <p class="dlg-syn ${ep.synopsis ? '' : 'muted'}">${ep.synopsis ? esc(ep.synopsis) : 'No synopsis has been published for this episode yet.'}</p>
        <div class="dlg-nav">
          <button type="button" class="dlg-step" data-step="-1" ${idx <= 0 ? 'disabled' : ''}>\u2039 Previous</button>
          <button type="button" class="dlg-step" data-step="1" ${idx >= list.length - 1 ? 'disabled' : ''}>Next \u203A</button>
        </div>
      </div>`;
  }

  function openDialog(overall) {
    const ep = season().episodes.find((e) => e.overall === overall);
    if (!ep) return;
    renderDialog(ep);
    if (!dialog.open) dialog.showModal();
  }

  /* ---------- events ---------- */
  // Slide click: side slide -> centre it; centre slide -> toggle episodes
  let dragged = false;
  stage.addEventListener('click', (e) => {
    if (dragged) { dragged = false; return; }
    const slide = e.target.closest('.sc-slide');
    if (!slide) return;
    const i = Number(slide.dataset.index);
    if (i !== active) { setActive(i); return; }
    panelOpen ? closePanel() : openPanel();
  });
  stage.addEventListener('keydown', (e) => {
    const slide = e.target.closest('.sc-slide');
    if (slide && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      slide.click();
    }
  });

  prevBtn && prevBtn.addEventListener('click', () => setActive(active - 1));
  nextBtn && nextBtn.addEventListener('click', () => setActive(active + 1));
  dotsWrap.addEventListener('click', (e) => {
    const d = e.target.closest('.sc-dot');
    if (d) setActive(Number(d.dataset.index));
  });
  carousel.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); setActive(active - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); setActive(active + 1); }
  });

  // Swipe / drag
  let startX = null;
  stage.addEventListener('pointerdown', (e) => { startX = e.clientX; dragged = false; });
  stage.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 50) {
      dragged = true;
      setActive(active + (dx < 0 ? 1 : -1));
    }
  });
  stage.addEventListener('pointercancel', () => { startX = null; });

  // Panel interactions
  panel.addEventListener('click', (e) => {
    if (e.target.closest('.ep-close')) { closePanel(); return; }
    const chip = e.target.closest('.ep-chip');
    if (chip) { courFilter = chip.dataset.cour; renderPanel(false); return; }
    const card = e.target.closest('.ep-card');
    if (card) openDialog(Number(card.dataset.overall));
  });

  // Screenshot fallbacks: if an image is missing, the numbered placeholder shows
  const onImgError = (e) => {
    const img = e.target;
    if (img.tagName !== 'IMG') return;
    // Try the next source in the list; show the placeholder once all have failed
    const rest = (img.dataset.fallbacks || '').split('|').filter(Boolean);
    if (rest.length) {
      img.dataset.fallbacks = rest.slice(1).join('|');
      img.src = rest[0];
    } else {
      img.classList.add('missing');
    }
  };
  panel.addEventListener('error', onImgError, true);
  dialog.addEventListener('error', onImgError, true);

  stage.addEventListener('error', (e) => {
    if (e.target.tagName === 'IMG') e.target.classList.add('missing');
  }, true);

  // Dialog interactions
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.closest('.dlg-close')) { dialog.close(); return; }
    const step = e.target.closest('.dlg-step');
    if (step && dialogEp) {
      const list = SEASONS[dialogEp.season - 1].episodes;
      const next = list[list.indexOf(dialogEp) + Number(step.dataset.step)];
      if (next) renderDialog(next);
    }
  });

  /* ---------- init ---------- */
  buildSlides();
  positionSlides();
})();
/* ============================================================
   Novels section: bookshelf + volume spotlight
   Covers live in images/novels/v01.webp … v16.webp
   Dates: Wikipedia, "List of The Apothecary Diaries volumes"
   (Japanese release = Hero Bunko; English = first English edition)
   ============================================================ */
(function () {
  'use strict';

  const shelf = document.getElementById('shelf');
  const dialog = document.getElementById('nvDialog');
  if (!shelf || !dialog) return;

  /* [volume, Japanese release, English release] */
  const VOLUMES = [
    [1,  '2014-08-29', '2021-02-14'],
    [2,  '2015-01-31', '2021-06-03'],
    [3,  '2015-06-29', '2021-09-14'],
    [4,  '2015-09-30', '2022-01-05'],
    [5,  '2016-04-30', '2022-05-09'],
    [6,  '2016-11-30', '2022-10-10'],
    [7,  '2018-02-28', '2023-03-01'],
    [8,  '2019-02-28', '2023-05-29'],
    [9,  '2020-02-28', '2023-10-09'],
    [10, '2021-01-29', '2024-01-18'],
    [11, '2021-04-30', '2024-05-20'],
    [12, '2022-07-29', '2024-10-14'],
    [13, '2023-02-25', '2025-01-10'],
    [14, '2023-09-29', '2025-05-30'],
    [15, '2024-03-29', '2025-09-12'],
    [16, '2025-05-30', '2026-05-29']
  ].map(([n, jp, en]) => ({ n, jp, en }));

  const TOTAL = VOLUMES.length;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- helpers ---------- */
  const dateFmt = new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  });
  const fmtDate = (iso) => dateFmt.format(new Date(iso + 'T00:00:00Z'));
  const pad = (n) => String(n).padStart(2, '0');
  const cover = (n) => `images/novels/v${pad(n)}.webp`;
  const byNum = (n) => VOLUMES[n - 1];
  let current = 1;

  /* ---------- shelf ---------- */
  shelf.innerHTML = VOLUMES.map((v) => `
    <li>
      <button type="button" class="book" data-vol="${v.n}"
              aria-label="Volume ${v.n}, Japanese release ${fmtDate(v.jp)}. Open details">
        <span class="book-ph" aria-hidden="true">${v.n}</span>
        <img src="${cover(v.n)}" alt="" loading="lazy" draggable="false">
      </button>
      <span class="vol-label"><b>Vol. ${pad(v.n)}</b><i>${v.jp.slice(0, 4)}</i></span>
    </li>`).join('');

  function setPicked(n) {
    shelf.querySelectorAll('.book').forEach((b) =>
      b.classList.toggle('is-picked', Number(b.dataset.vol) === n));
  }

  /* ---------- spotlight dialog ---------- */
  function render(n) {
    current = n;
    const v = byNum(n);
    dialog.innerHTML = `
      <div class="nv-media">
        <div class="nv-cover">
          <span class="book-ph" aria-hidden="true">${v.n}</span>
          <img src="${cover(v.n)}" alt="Cover of The Apothecary Diaries, volume ${v.n}" draggable="false">
        </div>
        <button type="button" class="nv-close" aria-label="Close">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"
               stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>
      <div class="nv-body">
        <p class="nv-kicker">Light Novel · Vol. ${pad(v.n)} of ${TOTAL}</p>
        <h3 class="nv-title">The Apothecary Diaries</h3>
        <p class="nv-jp">薬屋のひとりごと ${v.n} <em>Kusuriya no Hitorigoto</em></p>
        <dl class="nv-facts">
          <div><dt>Japanese release</dt><dd>${fmtDate(v.jp)}</dd></div>
          <div><dt>English edition</dt><dd>${fmtDate(v.en)}</dd></div>
          <div><dt>Author</dt><dd>Natsu Hyuuga <span>日向夏</span></dd></div>
          <div><dt>Illustrator</dt><dd>Touko Shino <span>しのとうこ</span></dd></div>
          <div><dt>Imprint</dt><dd>Hero Bunko <span>ヒーロー文庫</span></dd></div>
        </dl>
        <div class="nv-jump" role="group" aria-label="Jump to volume">
          ${VOLUMES.map((x) => `
            <button type="button" class="nv-chip ${x.n === n ? 'active' : ''}" data-vol="${x.n}"
                    aria-label="Volume ${x.n}" ${x.n === n ? 'aria-current="true"' : ''}>${x.n}</button>`).join('')}
        </div>
        <div class="nv-nav">
          <button type="button" class="nv-step" data-step="-1" ${n <= 1 ? 'disabled' : ''}>‹ Previous</button>
          <button type="button" class="nv-step" data-step="1" ${n >= TOTAL ? 'disabled' : ''}>Next ›</button>
        </div>
      </div>`;
    setPicked(n);
  }

  function open(n) {
    render(n);
    if (!dialog.open) dialog.showModal();
  }

  /* ---------- events ---------- */
  shelf.addEventListener('click', (e) => {
    const b = e.target.closest('.book');
    if (b) open(Number(b.dataset.vol));
  });

  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.closest('.nv-close')) { dialog.close(); return; }
    const chip = e.target.closest('.nv-chip');
    if (chip) { render(Number(chip.dataset.vol)); return; }
    const step = e.target.closest('.nv-step');
    if (step) {
      const next = current + Number(step.dataset.step);
      if (next >= 1 && next <= TOTAL) render(next);
    }
  });

  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' && current > 1) { e.preventDefault(); render(current - 1); }
    if (e.key === 'ArrowRight' && current < TOTAL) { e.preventDefault(); render(current + 1); }
  });

  // Missing cover: the numbered placeholder behind it shows instead
  const onImgError = (e) => {
    if (e.target.tagName === 'IMG') e.target.classList.add('missing');
  };
  shelf.addEventListener('error', onImgError, true);
  dialog.addEventListener('error', onImgError, true);

  // Gentle 3D tilt on the big cover
  if (!reduceMotion) {
    dialog.addEventListener('pointermove', (e) => {
      const media = e.target.closest('.nv-media');
      if (!media) return;
      const c = media.querySelector('.nv-cover');
      const r = media.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      c.style.transform = `rotateY(${x * 16}deg) rotateX(${-y * 11}deg)`;
    });
    dialog.addEventListener('pointerout', (e) => {
      const media = e.target.closest('.nv-media');
      if (media && !(e.relatedTarget && media.contains(e.relatedTarget))) {
        const c = media.querySelector('.nv-cover');
        if (c) c.style.transform = '';
      }
    });
  }
})();
});
