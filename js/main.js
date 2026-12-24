/* ==========================================================================
   main.js — builds the page from js/content.js. You normally don't edit this.
   ========================================================================== */
(() => {
  'use strict';

  const D = window.PORTFOLIO;
  if (!D) { console.error('js/content.js did not load: window.PORTFOLIO is missing.'); return; }

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pad = (n) => String(n).padStart(2, '0');
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safe = (u) => (u && !/^\s*(javascript|vbscript):/i.test(u)) ? u : '';

  /* ---------- data ---------- */
  const W = (D.works || []).map((w, i) => ({ type: 'image', size: '', year: '', desc: '', tools: [], gallery: [], collaborators: [], ...w, id: i }));
  const CATS = [...(D.categories || [])];
  W.forEach((w) => { if (w.category && !CATS.includes(w.category)) CATS.push(w.category); }); // typo-tolerant
  const st = { cat: 'All', cols: 3, layout: 'editorial', gap: 16, list: [], cur: 0, order: null };

  /* ======================================================================
     Static text
     ====================================================================== */
  document.title = `${D.name} — Creative Portfolio`;
  (() => {
    const a = $('#logo'), text = D.logo || D.name;
    const mk = (src, cls) => {
      const im = new Image();
      im.src = safe(src); im.className = cls; im.alt = cls === 'll' ? text : ''; im.decoding = 'async';
      return im;
    };
    if (safe(D.logoImage)) {
      const light = mk(D.logoImage, 'll');
      light.addEventListener('error', () => { a.classList.remove('has-dark'); a.textContent = text; }); // wrong path → show text
      a.replaceChildren(light);
      if (safe(D.logoImageDark)) { a.classList.add('has-dark'); a.append(mk(D.logoImageDark, 'ld')); }
      a.style.setProperty('--logo-h', (Math.min(Math.max(Number(D.logoHeight) || 36, 16), 52)) + 'px');
      a.setAttribute('aria-label', `${text} — back to top`);
      // No separate dark-mode file? Flip the logo's colours automatically so it never disappears.
      const inv = D.logoInvert || 'dark';
      if (!safe(D.logoImageDark) && (inv === 'dark' || inv === 'light')) a.classList.add('inv-' + inv);
    } else {
      a.textContent = text;
    }
  })();
  $('#eyebrow').textContent = D.eyebrow || '';
  $('#intro').textContent = D.intro || '';
  $('#heroTitle').replaceChildren(...(D.heroLines || []).map((t) => {
    const s = document.createElement('span'), i = document.createElement('i');
    i.textContent = t; s.append(i); return s;
  }));
  $('#heroTitle').setAttribute('aria-label', (D.heroLines || []).join(' '));
  $('#footL').textContent = `© ${new Date().getFullYear()} ${D.name}`;

  /* Cube faces (needs exactly 6) */
  const faces = D.cube && D.cube.length ? D.cube : ['3D', 'Motion', 'Film', 'Type', 'UI', 'Art'];
  $('#cube').replaceChildren(...Array.from({ length: 6 }, (_, i) => {
    const d = document.createElement('div'); d.textContent = faces[i % faces.length]; return d;
  }));

  /* Marquee */
  $('#mq').textContent = (CATS.join(' ✦ ') + ' ✦ ').repeat(2);

  /* ======================================================================
     Generated placeholder artwork (used when a project has no file)
     ====================================================================== */
  const art = (p) => {
    const k = p.id % 6, r = [];
    if (k === 0) for (let i = 0; i < 9; i++) r.push(`<circle cx="50" cy="50" r="${5 + i * 5.5}" fill="none" stroke="currentColor" stroke-width="${i % 2 ? 1 : 3}"/>`);
    if (k === 1) for (let i = 0; i < 14; i++) r.push(`<rect x="${i * 7.2}" y="0" width="${i % 3 ? 2 : 5}" height="100" fill="currentColor"/>`);
    if (k === 2) for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) r.push(`<rect x="${x * 20 + 3}" y="${y * 20 + 3}" width="14" height="14" ${(x + y) % 2 ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2"'}/>`);
    if (k === 3) for (let i = 0; i < 6; i++) r.push(`<polygon points="50,${6 + i * 2} ${94 - i * 6},${90 - i * 4} ${6 + i * 6},${90 - i * 4}" fill="${i % 2 ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"/>`);
    if (k === 4) for (let i = 0; i < 10; i++) r.push(`<path d="M0 ${10 + i * 9} Q25 ${i * 9 - 6} 50 ${10 + i * 9} T100 ${10 + i * 9}" fill="none" stroke="currentColor" stroke-width="${i % 3 ? 1.5 : 4}"/>`);
    if (k === 5) for (let x = 0; x < 10; x++) for (let y = 0; y < 10; y++) r.push(`<circle cx="${x * 10 + 5}" cy="${y * 10 + 5}" r="${1 + ((x * y + p.id) % 5)}" fill="currentColor"/>`);
    return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Placeholder artwork for ${esc(p.title)}"><rect width="100" height="100" fill="var(--bg)"/><g color="var(--fg)">${r.join('')}</g></svg>`;
  };

  /* YouTube / Vimeo link → embeddable URL */
  function toEmbed(url) {
    try {
      const u = new URL(url, location.href);
      if (!/^https?:$/.test(u.protocol)) return '';
      const h = u.hostname.replace(/^www\./, '');
      if (h === 'youtu.be') return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}?rel=0`;
      if (h.endsWith('youtube.com')) {
        if (u.pathname === '/watch' && u.searchParams.get('v')) return `https://www.youtube-nocookie.com/embed/${u.searchParams.get('v')}?rel=0`;
        if (u.pathname.startsWith('/shorts/')) return `https://www.youtube-nocookie.com/embed/${u.pathname.split('/')[2]}?rel=0`;
        if (u.pathname.startsWith('/embed/')) return u.href;
      }
      if (h === 'vimeo.com') { const id = u.pathname.split('/').filter(Boolean)[0]; if (/^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`; }
      if (h === 'player.vimeo.com') return u.href;
      return u.href;
    } catch (e) { return ''; }
  }

  /* Fill a .thumb-like box with the right media for a project.
     ctx: 'card' (silent preview) or 'dialog' (full viewer). */
  function fillMedia(box, p, ctx, imgOverride) {
    box.replaceChildren();
    const fallback = () => { box.innerHTML = art(p); };
    const img = (u, alt) => {
      const im = new Image();
      im.src = u; im.alt = alt; im.decoding = 'async'; if (ctx === 'card') im.loading = 'lazy';
      im.addEventListener('error', fallback);
      return im;
    };
    const src = safe(imgOverride || p.src), poster = safe(p.poster);

    if (p.type === 'image' && src) {
      box.append(img(src, ctx === 'dialog' ? (p.alt || p.title) : ''));
    } else if (p.type === 'video' && src) {
      const v = document.createElement('video');
      v.setAttribute('playsinline', ''); v.muted = true;
      if (poster) v.poster = poster;
      if (ctx === 'card') { v.loop = true; v.preload = 'metadata'; v.src = src.includes('#') ? src : src + '#t=0.1'; v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; }
      else { v.muted = false; v.controls = true; v.autoplay = true; v.preload = 'auto'; v.src = src; }
      v.addEventListener('error', fallback);
      box.append(v);
    } else if (p.type === 'embed' && toEmbed(p.src)) {
      if (ctx === 'dialog') {
        const f = document.createElement('iframe');
        f.src = toEmbed(p.src); f.title = p.title; f.loading = 'lazy'; f.allowFullscreen = true;
        f.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture');
        f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
        box.append(f);
      } else if (poster) box.append(img(poster, ''));
      else fallback();
    } else if (poster) {
      box.append(img(poster, ctx === 'dialog' ? p.title : ''));
    } else fallback();
  }

  /* ======================================================================
     Grid
     ====================================================================== */
  const grid = $('#grid');

  function render() {
    st.list = W.filter((p) => st.cat === 'All' || p.category === st.cat)
      .sort((a, b) => (st.order ? st.order[a.id] - st.order[b.id] : a.id - b.id));
    grid.style.setProperty('--cols', st.cols);
    grid.style.setProperty('--gap', st.gap + 'px');
    grid.className = 'grid ' + st.layout;
    grid.replaceChildren();
    if (!st.list.length) { grid.innerHTML = '<div class="empty mono">No projects in this category yet.</div>'; return; }

    st.list.forEach((p, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'card ' + (st.layout === 'editorial' ? p.size : '');
      b.style.animationDelay = Math.min(i, 12) * 50 + 'ms';
      b.setAttribute('aria-label', `Open project: ${p.title}, ${p.category}${p.type === 'image' ? '' : ', video'}`);

      const num = Object.assign(document.createElement('span'), { className: 'num mono', textContent: pad(p.id + 1) });
      const thumb = Object.assign(document.createElement('span'), { className: 'thumb' });
      fillMedia(thumb, p, 'card');
      if (p.type !== 'image') thumb.append(Object.assign(document.createElement('span'), { className: 'tag mono', textContent: '▶ Video' }));
      else if (p.gallery && p.gallery.length) thumb.append(Object.assign(document.createElement('span'), { className: 'tag mono', textContent: `${p.gallery.length + 1} images` }));

      const meta = document.createElement('span');
      meta.className = 'meta';
      meta.innerHTML = `<span class="t">${esc(p.title)}</span><span class="mono">${esc(p.category)}</span>`;
      b.append(num, thumb, meta);

      b.addEventListener('click', () => openP(i, b));
      b.addEventListener('mousemove', (e) => {
        if (reduce || matchMedia('(hover:none)').matches) return;
        const r = b.getBoundingClientRect();
        b.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 8 + 'deg');
        b.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 8 + 'deg');
      });
      b.addEventListener('mouseleave', () => { b.style.setProperty('--rx', '0deg'); b.style.setProperty('--ry', '0deg'); });

      // hover-preview for local video files (mouse only)
      const v = $('video', thumb);
      if (v) {
        b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !reduce) v.play().catch(() => {}); });
        b.addEventListener('pointerleave', () => v.pause());
      }
      grid.append(b);
    });
  }

  /* Filters */
  const fb = $('#filters');
  const shownCats = D.hideEmptyCategories === false ? CATS : CATS.filter((c) => W.some((w) => w.category === c));
  ['All', ...shownCats].forEach((c) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn' + (c === 'All' ? ' on' : ''); b.textContent = c;
    b.setAttribute('aria-pressed', c === 'All');
    b.addEventListener('click', () => {
      st.cat = c;
      $$('.btn', fb).forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      render();
    });
    fb.append(b);
  });

  /* Grid builder */
  function bind(attr, key, cast) {
    $$(`[data-${attr}]`).forEach((b) => b.addEventListener('click', () => {
      st[key] = cast(b.dataset[attr]);
      $$(`[data-${attr}]`).forEach((x) => x.classList.toggle('on', x === b));
      render();
    }));
  }
  bind('cols', 'cols', Number); bind('layout', 'layout', String); bind('gap', 'gap', Number);
  $('#shuffle').addEventListener('click', () => {
    st.order = {};
    [...W].sort(() => Math.random() - .5).forEach((p, i) => { st.order[p.id] = i; });
    render();
  });

  /* ======================================================================
     Viewer dialog
     ====================================================================== */
  const dlg = $('#dlg'), dMedia = $('#dMedia'), dGal = $('#dGal');
  const galPrev = $('#galPrev'), galNext = $('#galNext');
  let opener = null, galImgs = [], galIdx = 0, dragStartX = null;

  function syncGalleryUI() {
    const hasMany = galImgs.length > 1;
    dGal.hidden = !hasMany;
    if (galPrev) galPrev.hidden = !hasMany;
    if (galNext) galNext.hidden = !hasMany;
    if (!hasMany) {
      dGal.replaceChildren();
      return;
    }
    $$('button', dGal).forEach((b, i) => b.setAttribute('aria-pressed', String(i === galIdx)));
  }

  function preloadGallery(urls) {
    urls.forEach((u) => {
      const im = new Image();
      im.src = safe(u);
    });
  }

function showSlide(k) {
    if (!galImgs.length) return;
    galIdx = (k + galImgs.length) % galImgs.length;
    const p = st.list[st.cur];
    const nextUrl = safe(galImgs[galIdx]);

    if (p.type === 'video' || /\.(mp4|webm|ogg)$/i.test(nextUrl)) {
      const v = document.createElement('video');
      v.setAttribute('playsinline', '');
      v.controls = true;
      v.autoplay = true;
      v.preload = 'auto';
      v.src = nextUrl;
      v.addEventListener('error', () => { dMedia.innerHTML = art(p); }, { once: true });
      dMedia.replaceChildren(v);
      syncGalleryUI();
      return;
    }

    const nextImg = new Image();
    nextImg.src = nextUrl;
    nextImg.alt = p.alt || p.title;
    nextImg.draggable = false;
    nextImg.decoding = 'async';

    nextImg.addEventListener('load', () => {
      dMedia.replaceChildren(nextImg);
    }, { once: true });

    nextImg.addEventListener('error', () => {
      dMedia.innerHTML = art(p);
    }, { once: true });

    syncGalleryUI();
  }

  function fill(imgIndex = 0) {
    const p = st.list[st.cur];
    galImgs = (p.type === 'image' || p.type === 'video') ? [p.src, ...(p.gallery || [])].filter(Boolean) : [];
    galIdx = 0;

    if (p.type === 'image' || p.type === 'video') {
      if (galImgs.length > 1) {
        if (p.type === 'image') preloadGallery(galImgs);

        dGal.style.removeProperty('display');
        dGal.replaceChildren(...galImgs.map((_, k) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.setAttribute('aria-pressed', 'false');
          b.setAttribute('aria-label', `Show image ${k + 1} of ${galImgs.length}`);
          b.addEventListener('click', (e) => { e.stopPropagation(); showSlide(k); });
          return b;
        }));
      }
      showSlide(Math.max(0, Math.min(imgIndex, Math.max(0, galImgs.length - 1))));
    } else {
      fillMedia(dMedia, p, 'dialog');
      syncGalleryUI();
    }

    $('#dC').textContent = `${p.category}${p.year ? ' — ' + p.year : ''}`;
    $('#dT').textContent = p.title;
    $('#dD').textContent = p.desc || '';

    const dCollabs = $('#dCollabs');
    const collabs = p.collaborators || [];
    if (dCollabs) {
      if (collabs.length) {
        dCollabs.hidden = false;
        const label = Object.assign(document.createElement('span'), {
          className: 'mono collabs-label',
          textContent: p.collaboratorsLabel || 'Collaborators'
        });
        const row = Object.assign(document.createElement('div'), {
          className: 'collabs-row'
        });
        row.replaceChildren(...collabs.map((c) => {
          const item = document.createElement(safe(c.url) ? 'a' : 'div');
          item.className = 'collab';
          if (safe(c.url)) {
            item.href = safe(c.url);
            item.target = '_blank';
            item.rel = 'noopener noreferrer';
          }
          const initials = (c.name || '?').slice(0, 2).toUpperCase();
          const avatar = safe(c.photo)
            ? `<img src="${esc(safe(c.photo))}" alt="${esc(c.name)}">`
            : `<span class="collab-av mono">${esc(initials)}</span>`;
          const role = c.role ? `<span class="collab-role">${esc(c.role)}</span>` : '';
          item.innerHTML = `${avatar}<span class="collab-name">${esc(c.name)}</span>${role}`;
          return item;
        }));
        dCollabs.replaceChildren(label, row);
      } else {
        dCollabs.hidden = true;
        dCollabs.replaceChildren();
      }
    }

    const dTools = $('#dTools');
    const toolsList = p.tools || [];
    const toolkitMap = Object.fromEntries(
      (D.toolkit || []).map((s) => [s.name.toLowerCase(), s.icon])
    );
    const extraIcons = {
      maya: 'assets/images/maya.png',
      indesign: 'assets/images/indesign.svg',
      animate: 'assets/images/animate.svg',
      ibis: 'assets/images/ibis.svg'
    };

    if (toolsList.length) {
      dTools.hidden = false;
      const label = Object.assign(document.createElement('span'), {
        className: 'mono tools-label',
        textContent: 'Software Used'
      });
      const row = Object.assign(document.createElement('div'), {
        className: 'tools-row'
      });
      row.replaceChildren(...toolsList.map((t) => {
        const key = t.trim().toLowerCase();
        const iconSrc = safe(toolkitMap[key] || extraIcons[key] || '');
        const item = document.createElement('span');
        item.className = 'tool-item';
        item.title = t;
        item.innerHTML = iconSrc
          ? `<img src="${esc(iconSrc)}" alt="${esc(t)}">`
          : `<span class="mono tool-fallback">${esc(t)}</span>`;
        return item;
      }));
      dTools.replaceChildren(label, row);
    } else {
      dTools.hidden = true;
      dTools.replaceChildren();
    }

    const one = st.list.length < 2;
    $('#prev').disabled = one; $('#next').disabled = one;
  }

  if (galPrev) galPrev.addEventListener('click', (e) => { e.stopPropagation(); showSlide(galIdx - 1); });
  if (galNext) galNext.addEventListener('click', (e) => { e.stopPropagation(); showSlide(galIdx + 1); });

  dMedia.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragStartX = e.clientX;
  });
  dMedia.addEventListener('pointerup', (e) => {
    if (dragStartX === null) return;
    const dx = e.clientX - dragStartX;
    dragStartX = null;
    if (galImgs.length < 2 || Math.abs(dx) < 40) return;
    showSlide(dx < 0 ? galIdx + 1 : galIdx - 1);
  });
  dMedia.addEventListener('pointercancel', () => { dragStartX = null; });
  dMedia.addEventListener('pointerleave', () => { dragStartX = null; });

  function openP(i, from) {
    opener = from || null;
    st.cur = i;
    fill();
    dlg.showModal();
    $('#close').focus({ preventScroll: true });
  }
  const step = (d) => { st.cur = (st.cur + d + st.list.length) % st.list.length; fill(); };
  $('#prev').addEventListener('click', () => step(-1));
  $('#next').addEventListener('click', () => step(1));
  $('#close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', (e) => {
    if (['VIDEO', 'IFRAME', 'INPUT'].includes(e.target.tagName)) return;
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });
  dlg.addEventListener('close', () => {
    dragStartX = null;
    dMedia.replaceChildren();
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
  });

  /* ======================================================================
     About, stats, toolkit, contact
     ====================================================================== */
  const A = D.about || {};
  const aboutTitle = $('#aboutTitle');
  if (safe(A.photo)) {
    const img = new Image();
    img.src = safe(A.photo);
    img.alt = A.photoAlt || D.name;
    img.className = 'about-photo';
    aboutTitle.replaceChildren(img);
  } else {
    aboutTitle.replaceChildren(...(A.heading || []).flatMap((t, i) => i ? [document.createElement('br'), t] : [t]));
  }
  const aboutHeading = Object.assign(document.createElement('h3'), { className: 'about-heading', textContent: 'About Me' });
  $('#aboutBody').replaceChildren(
    aboutHeading,
    ...(A.paragraphs || []).map((t) => Object.assign(document.createElement('p'), { textContent: t }))
  );

  const nProjects = W.length;
  const nDisc = new Set(W.map((w) => w.category)).size;
  const stats = A.stats || [];
  $('#stats').style.setProperty('--n', Math.max(stats.length, 1));
  $('#stats').replaceChildren(...stats.map((s) => {
    const v = s.value === 'auto' ? (/disc/i.test(s.label) ? nDisc : nProjects) : Number(s.value) || 0;
    const d = document.createElement('div');
    d.innerHTML = `<b data-n="${v}" data-s="${esc(s.suffix ?? '')}">0</b><span class="mono">${esc(s.label)}</span>`;
    return d;
  }));

  $('#sw').innerHTML = (D.toolkit || []).map((s) => {
    const lv = Math.max(0, Math.min(100, Number(s.level) || 0));
    const iconHtml = safe(s.icon)
      ? `<img src="${esc(safe(s.icon))}" alt="${esc(s.name)} icon" loading="lazy">`
      : `<svg viewBox="0 0 64 64" role="img" aria-label="${esc(s.name)} icon"><rect x="2" y="2" width="60" height="60" fill="none" stroke="currentColor" stroke-width="4"/><text x="32" y="43" text-anchor="middle" font-family="Space Grotesk,Arial" font-weight="700" font-size="28" fill="currentColor">${esc(s.abbr || s.name.slice(0, 2))}</text></svg>`;
    return `<article class="rv">${iconHtml}<h3>${esc(s.name)}</h3><span class="mono">Proficiency ${lv}%</span><div class="lvl" role="presentation"><i data-w="${lv}"></i></div></article>`;
  }).join('');

  const mail = $('#email');
  mail.href = `mailto:${D.email}`; mail.textContent = `${D.email} ↗`;

  const ICON = {
    instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
    dribbble: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M5 7c6 1 11 4 14 10M3 12c7 0 12-2 15-7M9 3c4 6 6 11 6 18"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h-2.5A4.5 4.5 0 0 0 8 7.5V10H5v4h3v7h4v-7h3l1-4h-4V7.5c0-.3.2-.5.5-.5H15z"/></svg>',
    gmail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 7l9 6 9-6"/></svg>'
  };
  $('#soc').replaceChildren(...(D.socials || []).filter((s) => safe(s.url)).map((s) => {
    const a = document.createElement('a');
    const ext = /^https?:/i.test(s.url);
    a.href = s.url;
    if (ext) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    a.setAttribute('aria-label', ext ? `${s.label} (opens in a new tab)` : `Send an email via ${s.label}`);
    a.setAttribute('role', 'listitem');
    a.innerHTML = safe(s.file)
      ? `<img src="${esc(safe(s.file))}" alt="${esc(s.label)}">`
      : (ICON[s.icon] || `<svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="17" text-anchor="middle" font-family="Space Grotesk,Arial" font-weight="700" font-size="14" fill="currentColor">${esc(s.short || s.label.slice(0, 2))}</text></svg>`);
    return a;
  }));

  /* ======================================================================
     Showreel ticker, cube parallax, nav, theme, reveal
     ====================================================================== */
  let ri = 0, rp = 0, paused = reduce;
  const rT = $('#reelT'), rN = $('#reelN'), rP = $('#reelP'), rB = $('#reelBtn');
  rT.textContent = CATS[0] || ''; rN.textContent = `01/${pad(CATS.length || 1)}`;
  function setPaused(v) {
    paused = v; rB.textContent = v ? 'Play' : 'Pause';
    rB.setAttribute('aria-pressed', v); rB.setAttribute('aria-label', v ? 'Play showreel ticker' : 'Pause showreel ticker');
  }
  setPaused(paused);
  if (CATS.length) setInterval(() => {
    if (paused) return;
    rp += .02;
    if (rp >= 1) { rp = 0; ri = (ri + 1) % CATS.length; rT.textContent = CATS[ri]; rN.textContent = `${pad(ri + 1)}/${pad(CATS.length)}`; }
    rP.style.transform = `scaleX(${rp})`;
  }, 100);
  rB.addEventListener('click', () => setPaused(!paused));

  const rig = $('#rig');
  addEventListener('pointermove', (e) => {
    if (reduce) return;
    rig.style.transform = `rotateY(${(e.clientX / innerWidth - .5) * 30}deg) rotateX(${(.5 - e.clientY / innerHeight) * 30}deg)`;
  }, { passive: true });

  const nav = $('#nav'), mb = $('#menuBtn');
  mb.addEventListener('click', () => { const o = nav.classList.toggle('open'); mb.setAttribute('aria-expanded', o); });
  $$('nav a').forEach((a) => a.addEventListener('click', () => { nav.classList.remove('open'); mb.setAttribute('aria-expanded', false); }));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { nav.classList.remove('open'); mb.setAttribute('aria-expanded', false); mb.focus(); } });

  const links = $$('nav a'), secs = links.map((a) => $(a.getAttribute('href')));
  const spy = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) links.forEach((a) => { const on = a.getAttribute('href') === '#' + e.target.id; a.classList.toggle('active', on); on ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'); });
  }), { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach((s) => s && spy.observe(s));

  $('#themeBtn').addEventListener('click', () => {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    const next = dark ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const t = e.target; t.classList.add('in');
    $$('[data-w]', t).forEach((i) => { i.style.width = i.dataset.w + '%'; });
    $$('[data-n]', t).forEach((n) => {
      const to = +n.dataset.n, sfx = n.dataset.s || ''; let v = 0;
      if (reduce || to === 0) { n.textContent = to + sfx; return; }
      const iv = setInterval(() => { v += Math.ceil(to / 25); if (v >= to) { v = to; clearInterval(iv); } n.textContent = v + (v === to ? sfx : ''); }, 40);
    });
    io.unobserve(t);
  }), { threshold: .2 });
  $$('.rv').forEach((el) => io.observe(el));

  render();
})();