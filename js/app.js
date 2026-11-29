/* Portfolio renderer — reads data/portfolio.json and builds every section. */
(function () {
  'use strict';

  const P = (window.Portfolio = {
    data: null,
    pending: {}, // path -> dataURL for uploads not yet published
    reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  });

  /* ---------- helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) =>
    String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const has = (v) => v != null && String(v).trim() !== '';
  const resolve = (p) => (p && P.pending[p]) || p || '';
  P.resolve = resolve;
  P.esc = esc;

  const I = {
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    up: '<path d="M7 17 17 7M8 7h9v9"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    pin: '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    linkedin: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 11v6M8 7.5v.01M12 17v-6M12 13.5a2.5 2.5 0 0 1 5 0V17"/>',
    github: '<path d="M9 19c-4.3 1.4-4.3-2.5-6-3M15 21v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    left: '<path d="m15 6-6 6 6 6"/>',
    right: '<path d="m9 6 6 6-6 6"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    play: '<path d="M7 5v14l12-7z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    battery: '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2M6 10v4M10 10v4M14 10v4"/>',
    hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11.5v-7a1.5 1.5 0 0 1 3 0V12M14 7.5a1.5 1.5 0 0 1 3 0V12M17 9.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-2a6 6 0 0 1-5-2.7L4.3 14a1.5 1.5 0 0 1 2.4-1.8L8 14"/>',
    antenna: '<path d="M12 12v9M8 21h8M8.5 6.5a5 5 0 0 0 0 7M15.5 6.5a5 5 0 0 1 0 7M5.5 3.5a9 9 0 0 0 0 13M18.5 3.5a9 9 0 0 1 0 13"/><circle cx="12" cy="10" r="1.5"/>',
    chip: '<rect x="6" y="6" width="12" height="12" rx="1.5"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
    robot: '<rect x="5" y="8" width="14" height="11" rx="2"/><path d="M12 4v4M9 13v1M15 13v1M10 17h4M3 12v3M21 12v3"/><circle cx="12" cy="4" r="1"/>',
    bolt: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5L5 20"/>',
    chevUp: '<path d="m6 15 6-6 6 6"/>',
    chevDown: '<path d="m6 9 6 6 6-6"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    save: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h8M8 21v-7h8v7"/>',
    file: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/>',
    logout: '<path d="M15 4h4v16h-4M10 16l-4-4 4-4M6 12h10"/>',
  };
  const ico = (n, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[n] || I.chip}</svg>`;
  P.ico = ico;
  P.icons = Object.keys(I);

  const splitWords = (text, wrapChars) => {
    let i = 0;
    return esc(text)
      .split(' ')
      .map((w) => {
        if (!wrapChars) return `<span class="w"><span style="--i:${i++}">${w}</span></span>`;
        const chars = Array.from(w).map((c) => `<span class="ch" style="--i:${i++}">${c}</span>`).join('');
        return `<span class="w">${chars}</span>`;
      })
      .join(' ');
  };

  /* seeded generative cover for projects without images */
  function cover(seedStr, icon, idx) {
    let s = 0;
    for (const c of seedStr) s = (s * 31 + c.charCodeAt(0)) >>> 0;
    const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    let traces = '';
    for (let k = 0; k < 14; k++) {
      let x = Math.round(rnd() * 16) * 50, y = Math.round(rnd() * 10) * 50;
      let d = `M${x} ${y}`;
      for (let j = 0; j < 4; j++) {
        if (rnd() > 0.5) x += (rnd() > 0.5 ? 1 : -1) * 50 * (1 + Math.round(rnd() * 3));
        else y += (rnd() > 0.5 ? 1 : -1) * 50 * (1 + Math.round(rnd() * 2));
        d += ` L${x} ${y}`;
      }
      traces += `<path d="${d}"/><circle cx="${x}" cy="${y}" r="4"/>`;
    }
    const num = String(idx + 1).padStart(2, '0');
    return `<svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="800" height="500" fill="#151513"/>
      <g stroke="#2c2924" stroke-width="1">${Array.from({ length: 17 }, (_, k) => `<path d="M${k * 50} 0V500"/>`).join('')}${Array.from({ length: 11 }, (_, k) => `<path d="M0 ${k * 50}H800"/>`).join('')}</g>
      <g fill="none" stroke="#B8862E" stroke-opacity=".55" stroke-width="1.4">${traces}</g>
      <circle cx="560" cy="250" r="120" fill="#0e0e0d" stroke="#E3B35C" stroke-width="1"/>
      <g transform="translate(500 190) scale(5)" fill="none" stroke="#E3B35C" stroke-width=".6" stroke-linecap="round" stroke-linejoin="round">${I[icon] || I.chip}</g>
      <text x="56" y="440" font-family="EB Garamond, Georgia, serif" font-style="italic" font-size="120" fill="#E3B35C" fill-opacity=".9">${num}</text>
    </svg>`;
  }
  P.cover = cover;

  const ytId = (u) => {
    const m = String(u || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
    return m ? m[1] : '';
  };

  /* ---------- section renderers ---------- */
  const R = {};

  R.hero = (d) => {
    const p = d.profile || {};
    const ring = `${esc(p.title || '')} · ${esc(p.location ? p.location.split(',')[0] : '')} · ${new Date().getFullYear()} ·`;
    return `
      <canvas aria-hidden="true"></canvas>
      <div class="rules" aria-hidden="true">${[6, 94].map((l, k) => `<i style="left:${l}%;transition-delay:${k * 0.2}s"></i>`).join('')}</div>
      <div class="wrap hero-grid">
        <div>
          ${p.available ? `<div class="avail" data-reveal style="--d:.2s"><b></b>${esc(p.availableText || 'Available')}</div>` : ''}
          <h1 aria-label="${esc(p.name)}">${splitWords(p.name || '', true)}</h1>
          <div class="role" data-reveal style="--d:.5s">Building <span class="rot">${esc((p.roles || [])[0] || '')}</span></div>
          <p class="tag" data-reveal style="--d:.65s">${esc(p.tagline)}</p>
          <div class="ctas" data-reveal style="--d:.8s">
            <a class="btn btn-gold magnetic" href="#work">View my work ${ico('arrow')}</a>
            ${has(p.resume) ? `<button class="btn btn-line magnetic" data-resume>View résumé ${ico('eye')}</button>` : ''}
          </div>
        </div>
        <div class="hero-side" data-reveal="scale" style="--d:.4s">
          <div class="seal">
            <svg class="ring" viewBox="0 0 200 200" aria-hidden="true"><defs><path id="ringPath" d="M100 100 m-86 0 a86 86 0 1 1 172 0 a86 86 0 1 1 -172 0"/></defs><text><textPath href="#ringPath">${ring}</textPath></text></svg>
            <div class="orbit"></div>
            <div class="core">${has(p.photo) ? `<img src="${esc(resolve(p.photo))}" alt="${esc(p.name)}">` : `<span>${esc(p.monogram || (p.name || '?')[0])}</span>`}</div>
          </div>
        </div>
      </div>
      <a href="#stats" class="scroll-cue" aria-label="Scroll down">Scroll<i></i></a>`;
  };

  R.stats = (d) =>
    `<div class="wrap">${(d.stats || [])
      .map(
        (s, k) => `<div class="stat" data-reveal style="--d:${k * 0.1}s"><div class="n" data-count="${Number(s.value) || 0}" data-dec="${Number(s.decimals) || 0}">0<small>${esc(s.suffix)}</small></div><div class="lb">${esc(s.label)}</div></div>`
      )
      .join('')}</div>`;

  R.about = (d) => {
    const p = d.profile || {};
    const edu = (d.education || [])[0];
    const lead = esc(p.aboutLead || '').replace(/(hands on the hardware|hardware)\.?$/i, '<em>$1</em>.');
    return `<div class="wrap">
      <div class="sec-head"><div data-reveal><span class="eyebrow">About</span><span class="sec-num"> — 01</span></div></div>
      <div class="about-grid">
        <p class="about-lead" data-reveal>${lead}</p>
        <div class="about-body" data-reveal style="--d:.15s">
          ${esc(p.about).split(/\n+/).map((t) => `<p>${t}</p>`).join('')}
          <dl class="facts">
            ${has(p.location) ? `<div><dt>Based in</dt><dd>${esc(p.location)}</dd></div>` : ''}
            ${edu ? `<div><dt>Studying</dt><dd>${esc(edu.degree)}, ${esc(edu.field)}</dd></div>` : ''}
            ${(p.roles || []).length ? `<div><dt>Focus</dt><dd>${esc(p.roles.slice(0, 2).join(', '))}</dd></div>` : ''}
            ${(d.languages || []).length ? `<div><dt>Languages</dt><dd>${esc(d.languages.join(', '))}</dd></div>` : ''}
          </dl>
        </div>
      </div></div>`;
  };

  R.journey = (d) => `<div class="wrap">
      <div class="sec-head"><div data-reveal><span class="eyebrow">Journey</span><span class="sec-num"> — 02</span><h2>From first circuit<br>to <em>published patent</em>.</h2></div>
      <p data-reveal style="--d:.1s">The milestones that shaped how I work — scroll and follow the gold line.</p></div>
      <div class="tl">
        <div class="tl-rail" aria-hidden="true"><div class="tl-fill"></div><div class="tl-dot"></div></div>
        ${(d.timeline || [])
          .map(
            (t, k) => `<div class="tl-item" data-reveal="${k % 2 ? 'left' : 'right'}">
            <div class="tl-year">${esc(t.year)}</div><h3>${esc(t.title)}</h3>
            ${has(t.place) ? `<div class="tl-place">${esc(t.place)}</div>` : ''}${has(t.text) ? `<p>${esc(t.text)}</p>` : ''}</div>`
          )
          .join('')}
      </div></div>`;

  R.highlight = (d) => {
    const list = d.highlights || [];
    if (!list.length) return '';
    return `<div class="wrap">${list
      .map(
        (h) => `<article class="hl" data-reveal="scale">
        <div class="seal" aria-hidden="true">
          <svg class="ring" viewBox="0 0 200 200"><defs><path id="hlRing" d="M100 100 m-86 0 a86 86 0 1 1 172 0 a86 86 0 1 1 -172 0"/></defs><text><textPath href="#hlRing">${esc(h.kind)} · ${esc(h.date)} ·</textPath></text></svg>
          <div class="core"><span>✦</span></div>
        </div>
        <div><span class="eyebrow">${esc(h.kind)}</span><h3>${esc(h.title)}</h3><p>${esc(h.detail)}</p>
          <div class="meta">${has(h.number) ? `<div><span>Application no.</span><b>${esc(h.number)}</b></div>` : ''}${has(h.date) ? `<div><span>Published</span><b>${esc(h.date)}</b></div>` : ''}</div>
        </div></article>`
      )
      .join('')}</div>`;
  };

  R.work = (d) => `<div class="wrap">
      <div class="sec-head"><div data-reveal><span class="eyebrow">Selected work</span><span class="sec-num"> — 03</span><h2>Things I've <em>built</em>.</h2></div>
      <p data-reveal style="--d:.1s">Tap any project for the full story, photos and the tools behind it.</p></div>
      <div class="proj-grid">${(d.projects || [])
        .map(
          (p, k) => `<button class="card tilt" data-project="${k}" data-reveal style="--d:${(k % 2) * 0.12}s" aria-label="Open ${esc(p.title)}">
          <div class="cover">${(p.images || []).length ? `<img src="${esc(resolve(p.images[0]))}" alt="" loading="lazy">` : cover((p.title || '') + k, p.icon, k)}${has(p.badge) ? `<span class="badge">${esc(p.badge)}</span>` : ''}</div>
          <div class="body"><div class="row"><span>${esc(p.role)}</span><span>${esc(p.year)}</span></div>
          <h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>
          <div class="chips">${(p.tools || []).slice(0, 5).map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div>
          <span class="more">Read the story ${ico('up')}</span></div></button>`
        )
        .join('')}</div></div>`;

  R.experience = (d) => `<div class="wrap">
      <div class="sec-head"><div data-reveal><span class="eyebrow">Experience</span><span class="sec-num"> — 04</span><h2>On the <em>shop floor</em>.</h2></div></div>
      <div class="xp">${(d.experience || [])
        .map(
          (x) => `<div class="xp-item" data-reveal><div><div class="when">${esc(x.period)}</div><h3>${esc(x.role)}</h3><div class="co">${esc(x.company)}</div></div>
          <ul>${(x.points || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`
        )
        .join('')}</div></div>`;

  R.skills = (d) => {
    const all = (d.skills || []).flatMap((g) => g.items || []);
    const loop = all.map((s) => `<span>${esc(s)}</span>`).join('');
    return `<div class="wrap">
      <div class="sec-head"><div data-reveal><span class="eyebrow">Skills</span><span class="sec-num"> — 05</span><h2>The <em>toolkit</em>.</h2></div></div>
      <div class="sk-grid">${(d.skills || [])
        .map((g, k) => `<div class="sk" data-reveal style="--d:${k * 0.08}s"><h3>${esc(g.group)}</h3><div class="chips">${(g.items || []).map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div></div>`)
        .join('')}</div></div>
      ${all.length ? `<div class="marquee" aria-hidden="true"><div class="track">${loop}${loop}</div></div>` : ''}`;
  };

  R.education = (d) => `<div class="wrap">
      <div class="sec-head"><div data-reveal><span class="eyebrow">Education and learning</span><span class="sec-num"> — 06</span><h2>Always <em>learning</em>.</h2></div></div>
      <div class="edu-grid">
        <div>${(d.education || [])
          .map((e) => `<div class="edu" data-reveal><div class="per">${esc(e.period)}</div><h3>${esc(e.degree)}</h3><div class="fld">${esc(e.field)}</div><div class="sch">${esc(e.school)}</div>${has(e.score) ? `<span class="score">${esc(e.score)}</span>` : ''}</div>`)
          .join('')}</div>
        <div class="side-list" data-reveal style="--d:.15s">
          ${(d.certifications || []).length ? `<h4>Certifications</h4><ul>${d.certifications.map((c) => `<li><div><b>${esc(c.title)}</b><small>${esc(c.issuer)}</small></div><span class="yr">${esc(c.year)}</span></li>`).join('')}</ul>` : ''}
          ${(d.workshops || []).length ? `<h4>Workshops</h4><ul>${d.workshops.map((c) => `<li><div><b>${esc(c.title)}</b><small>${esc(c.text)}</small></div><span class="yr">${esc(c.year)}</span></li>`).join('')}</ul>` : ''}
        </div>
      </div></div>`;

  R.contact = (d) => {
    const p = d.profile || {};
    return `<div class="wrap">
      <span class="eyebrow" data-reveal>Contact</span>
      <h2 class="big">${splitWords("Let's build something.", false)}</h2>
      ${has(p.email) ? `<div data-reveal><a class="mail" href="mailto:${esc(p.email)}">${esc(p.email)} ${ico('up')}</a></div>` : ''}
      <div class="contact-row" data-reveal style="--d:.15s">
        ${has(p.email) ? `<button class="pill" data-copy="${esc(p.email)}">${ico('copy')} Copy email</button>` : ''}
        ${p.showPhone && has(p.phone) ? `<a class="pill" href="tel:${esc(p.phone.replace(/\s/g, ''))}">${ico('phone')} ${esc(p.phone)}</a>` : ''}
        ${has(p.linkedin) ? `<a class="pill" href="${esc(p.linkedin)}" target="_blank" rel="noopener">${ico('linkedin')} LinkedIn</a>` : ''}
        ${has(p.github) ? `<a class="pill" href="${esc(p.github)}" target="_blank" rel="noopener">${ico('github')} GitHub</a>` : ''}
        ${has(p.resume) ? `<button class="pill" data-resume>${ico('file')} View résumé</button>` : ''}
        ${has(p.location) ? `<span class="pill">${ico('pin')} ${esc(p.location)}</span>` : ''}
      </div></div>`;
  };

  R.footer = (d) => {
    const p = d.profile || {};
    return `<span class="mono" id="secret" title="">${esc(p.monogram || '')}</span>
      <span>© ${new Date().getFullYear()} ${esc(p.name)}. Designed and built with care.</span>
      <a href="#top" class="top">Back to top ${ico('chevUp')}</a>`;
  };

  /* ---------- render ---------- */
  P.render = function () {
    const d = P.data;
    document.title = (d.meta && d.meta.siteTitle) || (d.profile && d.profile.name) || 'Portfolio';
    const md = $('meta[name="description"]');
    if (md && d.meta && d.meta.description) md.setAttribute('content', d.meta.description);
    $('[data-brand]').textContent = (d.profile && d.profile.monogram) || '';
    $('#pl-text').textContent = ((d.profile && d.profile.name) || '').split(' ')[0];
    $('#hero').innerHTML = R.hero(d);
    $('#stats').innerHTML = R.stats(d);
    $('#about').innerHTML = R.about(d);
    $('#journey').innerHTML = R.journey(d);
    $('#highlight').innerHTML = R.highlight(d);
    $('#highlight').style.display = (d.highlights || []).length ? '' : 'none';
    $('#work').innerHTML = R.work(d);
    $('#experience').innerHTML = R.experience(d);
    $('#skills').innerHTML = R.skills(d);
    $('#education').innerHTML = R.education(d);
    $('#contact').innerHTML = R.contact(d);
    $('#footer').innerHTML = R.footer(d);
    afterRender();
    document.dispatchEvent(new CustomEvent('portfolio:rendered'));
  };

  /* ---------- behaviours re-bound after every render ---------- */
  let io, roleTimer, dust;
  function afterRender() {
    // reveal on scroll
    if (io) io.disconnect();
    const targets = $$('[data-reveal], #hero, #contact, .tl-item');
    if (P.reduced || document.body.classList.contains('editing') || !('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('in'));
      $$('.stat .n').forEach(countUp);
    } else {
      io = new IntersectionObserver(
        (es) =>
          es.forEach((e) => {
            if (!e.isIntersecting) return;
            const el = e.target;
            if (el.id === 'hero' && document.body.classList.contains('is-loading')) return;
            el.classList.add('in');
            if (el.classList.contains('stat')) countUp($('.n', el));
            io.unobserve(el);
          }),
        { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
      );
      targets.forEach((el) => io.observe(el));
    }
    if (!document.body.classList.contains('is-loading')) $('#hero').classList.add('in');

    // rotating roles
    clearInterval(roleTimer);
    const roles = (P.data.profile && P.data.profile.roles) || [];
    const rot = $('#hero .rot');
    if (rot && roles.length > 1 && !P.reduced) {
      let k = 0;
      roleTimer = setInterval(() => {
        rot.classList.add('out');
        setTimeout(() => {
          k = (k + 1) % roles.length;
          rot.textContent = roles[k];
          rot.classList.remove('out');
          rot.classList.add('pre');
          void rot.offsetWidth;
          rot.classList.remove('pre');
        }, 450);
      }, 2600);
    }

    // project cards
    $$('[data-project]').forEach((c) => c.addEventListener('click', () => openProject(+c.dataset.project)));
    $$('[data-resume]').forEach((b) => b.addEventListener('click', openResume));
    $$('[data-copy]').forEach((b) =>
      b.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(b.dataset.copy);
          toast('Email copied');
        } catch (e) {
          toast(b.dataset.copy);
        }
      })
    );

    // hero dust + spotlight
    if (dust) dust.stop();
    dust = goldDust($('#hero canvas'));
    const hero = $('#hero');
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%');
      hero.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%');
    });

    bindFine();
    fitRings();
    onScroll();
  }

  // scale each seal's ring text so it wraps the circle exactly once
  function fitRings() {
    $$('.seal svg.ring text').forEach((t) => {
      t.style.fontSize = '';
      for (let k = 0; k < 3; k++) {
        const len = t.getComputedTextLength();
        if (!len) return;
        const fs = parseFloat(getComputedStyle(t).fontSize);
        t.style.fontSize = (fs * 532) / len + 'px';
      }
    });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => P.data && fitRings());

  function countUp(el) {
    if (!el || el.dataset.done) return;
    el.dataset.done = 1;
    const to = +el.dataset.count, dec = +el.dataset.dec, small = $('small', el);
    const suffix = small ? small.outerHTML : '';
    if (P.reduced || document.body.classList.contains('editing')) {
      el.innerHTML = to.toFixed(dec) + suffix;
      return;
    }
    const t0 = performance.now(), dur = 1600;
    const step = (t) => {
      const q = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - q, 4);
      el.innerHTML = (to * e).toFixed(dec) + suffix;
      if (q < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* tilt + magnetic + cursor (pointer: fine only) */
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function bindFine() {
    if (!fine || P.reduced) return;
    $$('.tilt').forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        c.style.transform = `perspective(900px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg) translateY(-4px)`;
      });
      c.addEventListener('pointerleave', () => (c.style.transform = ''));
    });
    $$('.magnetic').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.28}px)`;
      });
      b.addEventListener('pointerleave', () => (b.style.transform = ''));
    });
  }

  function initCursor() {
    if (!fine || P.reduced) return;
    const c = $('#cursor');
    let x = -100, y = -100, cx = x, cy = y;
    addEventListener('pointermove', (e) => {
      x = e.clientX;
      y = e.clientY;
      c.classList.add('on');
      const t = e.target.closest && e.target.closest('a, button, .card, input, textarea, select, label');
      c.classList.toggle('big', !!t);
    });
    document.addEventListener('pointerleave', () => c.classList.remove('on'));
    (function loop() {
      cx += (x - cx) * 0.2;
      cy += (y - cy) * 0.2;
      c.style.transform = `translate(${cx}px, ${cy}px)`;
      requestAnimationFrame(loop);
    })();
  }

  function goldDust(cv) {
    if (!cv || P.reduced) return { stop() {} };
    const ctx = cv.getContext('2d');
    let w, h, run = true, vis = true, raf;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const size = () => {
      w = cv.clientWidth;
      h = cv.clientHeight;
      cv.width = w * dpr;
      cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const N = Math.round(Math.min(70, (w * h) / 16000));
    const ps = Array.from({ length: N }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.4 + 0.3, v: Math.random() * 0.25 + 0.05, a: Math.random() * 0.5 + 0.15, t: Math.random() * 6 }));
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    const ob = new IntersectionObserver(([e]) => (vis = e.isIntersecting));
    ob.observe(cv);
    (function draw() {
      if (!run) return;
      raf = requestAnimationFrame(draw);
      if (!vis) return;
      ctx.clearRect(0, 0, w, h);
      for (const p of ps) {
        p.y -= p.v;
        p.t += 0.01;
        p.x += Math.sin(p.t) * 0.15;
        if (p.y < -5) {
          p.y = h + 5;
          p.x = Math.random() * w;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, 6.283);
        ctx.fillStyle = `rgba(227,179,92,${p.a * (0.6 + 0.4 * Math.sin(p.t * 3))})`;
        ctx.fill();
      }
    })();
    return { stop() { run = false; cancelAnimationFrame(raf); ro.disconnect(); ob.disconnect(); } };
  }

  /* scroll: progress bar, nav state, timeline fill, active link */
  function onScroll() {
    const y = scrollY, H = document.documentElement.scrollHeight - innerHeight;
    $('#progress').style.transform = `scaleX(${H > 0 ? y / H : 0})`;
    $('#nav').classList.toggle('scrolled', y > 40);
    const tl = $('.tl');
    if (tl) {
      const r = tl.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (innerHeight * 0.6 - r.top) / r.height));
      tl.style.setProperty('--p', (p * 100).toFixed(2) + '%');
      const mark = r.top + p * r.height;
      $$('.tl-item', tl).forEach((it) => it.classList.toggle('lit', it.getBoundingClientRect().top + 14 <= mark));
    }
    let cur = '';
    ['journey', 'work', 'experience', 'skills', 'contact'].forEach((id) => {
      const s = document.getElementById(id);
      if (s && s.getBoundingClientRect().top < innerHeight * 0.4) cur = id;
    });
    $$('#nav ul a').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + cur));
  }

  /* project modal with gallery */
  let slideIdx = 0, lastFocus;
  function openProject(k) {
    const p = (P.data.projects || [])[k];
    if (!p) return;
    lastFocus = document.activeElement;
    const imgs = p.images || [];
    const slides = imgs.length
      ? imgs.map((src, i) => `<div class="slide ${i ? '' : 'on'}"><img src="${esc(resolve(src))}" alt="${esc(p.title)} — image ${i + 1}"></div>`).join('')
      : `<div class="slide on">${cover((p.title || '') + k, p.icon, k)}</div>`;
    const yt = ytId(p.video);
    const m = $('#modal');
    m.innerHTML = `<div class="m-sheet">
      <div class="m-gal">${slides}
        <button class="m-close" aria-label="Close">${ico('x')}</button>
        ${imgs.length > 1 ? `<span class="m-count"><b>1</b> / ${imgs.length}</span><div class="m-nav"><button data-dir="-1" aria-label="Previous image">${ico('left')}</button><button data-dir="1" aria-label="Next image">${ico('right')}</button></div>` : ''}
      </div>
      <div class="m-body">
        <span class="eyebrow">${esc([p.badge, p.year].filter(has).join(' · '))}</span>
        <h2 id="modal-title">${esc(p.title)}</h2>
        <p class="lead">${esc(p.role)}</p>
        <p class="lead" style="margin-top:14px;color:var(--paper)">${esc(p.summary)}</p>
        ${(p.points || []).length ? `<ul>${p.points.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
        <div class="chips" style="margin-top:24px">${(p.tools || []).map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div>
        ${yt ? `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${yt}" title="${esc(p.title)} video" allow="accelerometer; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>` : ''}
        <div class="m-links">
          ${has(p.link) ? `<a class="btn btn-gold" href="${esc(p.link)}" target="_blank" rel="noopener">Open project ${ico('up')}</a>` : ''}
          ${has(p.video) && !yt ? `<a class="btn btn-line" href="${esc(p.video)}" target="_blank" rel="noopener">Watch video ${ico('play')}</a>` : ''}
        </div>
      </div></div>`;
    m.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => m.classList.add('open'));
    slideIdx = 0;
    $('.m-close', m).focus();
    $('.m-close', m).onclick = closeModal;
    m.onclick = (e) => { if (e.target === m) closeModal(); };
    $$('[data-dir]', m).forEach((b) => (b.onclick = () => slide(+b.dataset.dir)));
  }
  function slide(dir) {
    const ss = $$('#modal .slide');
    if (ss.length < 2) return;
    ss[slideIdx].classList.remove('on');
    slideIdx = (slideIdx + dir + ss.length) % ss.length;
    ss[slideIdx].classList.add('on');
    const c = $('#modal .m-count b');
    if (c) c.textContent = slideIdx + 1;
  }
  function closeModal() {
    const m = $('#modal');
    if (m.hidden) return;
    m.classList.remove('open');
    setTimeout(() => { m.hidden = true; m.innerHTML = ''; }, 400);
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  P.closeModal = closeModal;


  /* ---------- résumé viewer: full-screen reader, download is optional ---------- */
  const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  let rv = null;
  const loadScript = (src) => new Promise((res, rej) => {
    if (window.pdfjsLib) return res();
    const s = document.createElement('script');
    s.src = src; s.onload = res; s.onerror = () => rej(new Error('viewer library'));
    document.head.appendChild(s);
  });
  function resumeName() {
    const n = ((P.data.profile && P.data.profile.name) || 'Resume').replace(/[^\w]+/g, '_');
    return `${n}_Resume.pdf`;
  }
  async function openResume() {
    const p = P.data.profile || {};
    if (!has(p.resume) || rv) return;
    const url = resolve(p.resume);
    rv = { zoom: 1, blob: null, pdf: null, last: document.activeElement };
    const el = document.createElement('div');
    el.className = 'rv';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Résumé');
    el.innerHTML = `<div class="rv-bar">
        <div class="rv-t"><span class="eyebrow">Résumé</span><b>${esc(p.name)}</b></div>
        <div class="rv-act">
          <button class="rv-b rv-z" data-z="-1" aria-label="Zoom out">−</button>
          <span class="rv-zl">100%</span>
          <button class="rv-b rv-z" data-z="1" aria-label="Zoom in">+</button>
          <button class="rv-b" data-dl aria-label="Download PDF" title="Download PDF">${ico('download')}</button>
          <button class="rv-b" data-x aria-label="Close">${ico('x')}</button>
        </div></div>
      <div class="rv-body"><div class="rv-pages"><div class="rv-msg"><span class="rv-spin"></span>Opening résumé…</div></div>
        <div class="rv-foot"><button class="btn btn-gold" data-dl>Download PDF ${ico('download')}</button></div></div>`;
    document.body.appendChild(el);
    document.body.style.overflow = 'hidden';
    rv.el = el;
    requestAnimationFrame(() => el.classList.add('open'));
    $('[data-x]', el).onclick = closeResume;
    $$('[data-dl]', el).forEach((b) => (b.onclick = downloadResume));
    $$('[data-z]', el).forEach((b) => (b.onclick = () => zoomResume(+b.dataset.z)));
    $('[data-x]', el).focus();
    if (location.hash !== '#resume') history.pushState({ rv: 1 }, '', '#resume');
    const pages = $('.rv-pages', el);
    try {
      const r = await fetch(url);
      if (!r.ok) throw Object.assign(new Error('missing'), { missing: true });
      rv.blob = await r.blob();
      await loadScript(PDFJS + 'pdf.min.js');
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js';
      rv.pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(await rv.blob.arrayBuffer()) }).promise;
      await renderResume();
      addEventListener('resize', onRvResize);
    } catch (e) {
      if (!rv) return;
      if (e.missing) {
        pages.innerHTML = `<div class="rv-msg">The résumé file could not be found on the site.<br><small>Upload it again from edit mode, or add it to the repo at <code>${esc(p.resume)}</code>.</small></div>`;
        $$('[data-dl]', el).forEach((b) => (b.disabled = true));
      } else {
        // library blocked or failed: fall back to the browser's own PDF reader
        const src = rv.blob ? URL.createObjectURL(rv.blob) : url;
        pages.innerHTML = `<iframe class="rv-frame" src="${esc(src)}" title="Résumé"></iframe>`;
      }
    }
  }
  async function renderResume() {
    if (!rv || !rv.pdf) return;
    const pages = $('.rv-pages', rv.el);
    const avail = Math.min(pages.clientWidth || innerWidth, 920);
    const width = Math.round(avail * rv.zoom);
    const dpr = Math.min(2.5, devicePixelRatio || 1);
    const frag = document.createDocumentFragment();
    for (let n = 1; n <= rv.pdf.numPages; n++) {
      const page = await rv.pdf.getPage(n);
      const vp = page.getViewport({ scale: (width / page.getViewport({ scale: 1 }).width) * dpr });
      const c = document.createElement('canvas');
      c.width = Math.floor(vp.width);
      c.height = Math.floor(vp.height);
      c.style.width = width + 'px';
      c.setAttribute('aria-label', `Page ${n} of ${rv.pdf.numPages}`);
      await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      const w = document.createElement('div');
      w.className = 'rv-page';
      w.style.animationDelay = (n - 1) * 0.08 + 's';
      w.appendChild(c);
      frag.appendChild(w);
      if (!rv) return;
    }
    pages.innerHTML = '';
    pages.appendChild(frag);
    pages.classList.toggle('zoomed', rv.zoom > 1);
    $('.rv-zl', rv.el).textContent = Math.round(rv.zoom * 100) + '%';
  }
  let rvT;
  const onRvResize = () => { clearTimeout(rvT); rvT = setTimeout(renderResume, 250); };
  function zoomResume(dir) {
    if (!rv || !rv.pdf) return;
    rv.zoom = Math.max(1, Math.min(2.5, Math.round((rv.zoom + dir * 0.25) * 100) / 100));
    renderResume();
  }
  function downloadResume() {
    if (!rv) return;
    const url = rv.blob ? URL.createObjectURL(rv.blob) : resolve(P.data.profile.resume);
    const a = document.createElement('a');
    a.href = url;
    a.download = resumeName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (rv.blob) setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast('Downloading résumé');
  }
  function closeResume(fromHistory) {
    if (!rv) return;
    const el = rv.el, last = rv.last;
    rv = null;
    removeEventListener('resize', onRvResize);
    el.classList.remove('open');
    setTimeout(() => el.remove(), 450);
    document.body.style.overflow = '';
    if (fromHistory !== true && location.hash === '#resume') history.back();
    if (last && last.focus) last.focus();
  }
  addEventListener('popstate', () => { if (rv && location.hash !== '#resume') closeResume(true); });
  P.openResume = openResume;

  let toastT;
  function toast(msg, ms = 2600) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('show'), ms);
  }
  P.toast = toast;

  /* ---------- boot ---------- */
  function preloader() {
    const pl = $('#preloader');
    $('#pl-year').textContent = new Date().getFullYear();
    let seen = false;
    try { seen = sessionStorage.getItem('pl-seen') === '1'; } catch (e) {}
    const finish = () => {
      if (pl.classList.contains('done')) return;
      pl.classList.add('done');
      document.body.classList.remove('is-loading');
      try { sessionStorage.setItem('pl-seen', '1'); } catch (e) {}
      setTimeout(() => $('#hero').classList.add('in'), 250);
      setTimeout(() => (pl.style.display = 'none'), 1300);
    };
    pl.addEventListener('click', finish);
    setTimeout(finish, P.reduced ? 0 : seen ? 900 : 2500);
  }

  async function boot() {
    try { P.data = JSON.parse($('#seed').textContent); } catch (e) { P.data = {}; }
    try {
      const r = await fetch('data/portfolio.json', { cache: 'no-store' });
      if (r.ok) P.data = await r.json();
    } catch (e) { /* offline or file:// — keep the embedded copy */ }
    P.published = JSON.parse(JSON.stringify(P.data));
    P.render();
    preloader();
    initCursor();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    addEventListener('keydown', (e) => {
      if (rv && e.key === 'Escape') { closeResume(); return; }
      if ($('#modal').hidden) return;
      if (e.key === 'Escape') closeModal();
      if (e.key === 'ArrowRight') slide(1);
      if (e.key === 'ArrowLeft') slide(-1);
    });
    const mb = $('.menu-btn');
    mb.addEventListener('click', () => {
      const open = document.body.classList.toggle('menu-open');
      mb.setAttribute('aria-expanded', open);
    });
    $$('#nav ul a').forEach((a) => a.addEventListener('click', () => document.body.classList.remove('menu-open')));
    if (location.hash === '#resume') setTimeout(openResume, 600);
    document.dispatchEvent(new CustomEvent('portfolio:ready'));
  }
  boot();
})();
