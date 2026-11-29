/* Secret edit mode
   Open it by typing  e d i t  anywhere on the page, tapping the footer monogram 5 times,
   or visiting  yoursite/#edit . Publishing commits data + images to GitHub in one commit. */
(function () {
  'use strict';
  const P = window.Portfolio;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) => P.esc(v);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const store = {
    get(k, s = localStorage) { try { return JSON.parse(s.getItem(k)); } catch (e) { return null; } },
    set(k, v, s = localStorage) { try { s.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k, s = localStorage) { try { s.removeItem(k); } catch (e) {} },
  };
  const ss = (() => { try { return sessionStorage; } catch (e) { return localStorage; } })();

  /* ---------- schema: drives the whole editor ---------- */
  const T = (label, extra) => Object.assign({ type: 'text', label }, extra);
  const SCHEMA = {
    profile: {
      label: 'Profile, hero and contact', type: 'object',
      fields: {
        name: T('Full name'), monogram: T('Monogram (initials)'), title: T('Title'),
        roles: T('Rotating roles in hero', { type: 'tags', help: 'Comma separated. Shown after "Building …"' }),
        tagline: T('Tagline', { type: 'textarea' }),
        focus: T('Focus (About section)', { type: 'tags', help: 'Comma separated' }),
        now: T('Now — what you are working on', { type: 'textarea', help: 'Shown under the buttons in the hero. Leave empty to hide.' }),
        aboutLead: T('About — big opening line', { type: 'textarea', help: 'Wrap words in *stars* to make them gold italic.' }),
        about: T('About — paragraph', { type: 'textarea', help: 'Blank lines start new paragraphs.' }),
        photo: T('Profile photo (optional — replaces monogram in the seal)', { type: 'image' }),
        resume: T('Resume PDF', { type: 'file', accept: 'application/pdf' }),
        available: T('Show availability badge', { type: 'bool' }),
        availableText: T('Availability text'),
        location: T('Location'), email: T('Email'), phone: T('Phone'),
        showPhone: T('Show phone number publicly', { type: 'bool' }),
        linkedin: T('LinkedIn URL', { ph: 'https://linkedin.com/in/…' }),
        github: T('GitHub URL', { ph: 'https://github.com/…' }),
      },
    },
    stats: {
      label: 'Numbers band', type: 'list', title: 'label',
      item: { value: T('Number', { type: 'number' }), auto: T('Or count automatically', { type: 'select', options: ['', 'projects', 'experience', 'certifications'] }), decimals: T('Decimal places', { type: 'number' }), suffix: T('Suffix (%, +)'), label: T('Label') },
      template: { value: 0, auto: '', decimals: 0, suffix: '', label: 'New stat' },
    },
    timeline: {
      label: 'Journey timeline', type: 'list', title: 'title', sub: 'year',
      item: { year: T('Year / date'), title: T('Title'), place: T('Place'), text: T('Short note', { type: 'textarea' }) },
      template: { year: String(new Date().getFullYear()), title: 'New milestone', place: '', text: '' },
    },
    highlights: {
      label: 'Highlight (patent, award)', type: 'list', title: 'title',
      item: {
        kind: T('Kind (shown on the seal)'), title: T('Title', { type: 'textarea' }), detail: T('Detail', { type: 'textarea' }),
        visual: T('Seal centre', { type: 'select', options: ['icon', 'document', 'radar'] }),
        icon: T('Seal icon', { type: 'select', options: ['chip', 'bolt', 'antenna', 'battery', 'hand', 'sun', 'robot', 'gear'] }),
        numberLabel: T('First detail — label', { ph: 'Location' }), number: T('First detail — value'),
        dateLabel: T('Second detail — label', { ph: 'Duration' }), date: T('Second detail — value'),
      },
      template: { kind: 'Award', title: 'New highlight', detail: '', icon: 'chip', numberLabel: '', number: '', dateLabel: 'Date', date: '' },
    },
    projects: {
      label: 'Projects', type: 'list', title: 'title', sub: 'year',
      item: {
        title: T('Title'), badge: T('Badge on cover'), role: T('Your role'), year: T('Year'),
        category: T('Category', { help: 'Projects with the same category are grouped by the filter buttons.' }),
        icon: T('Cover icon (used when no images)', { type: 'select', options: ['chip', 'hand', 'sun', 'battery', 'antenna', 'robot', 'bolt', 'gear'] }),
        summary: T('Summary', { type: 'textarea' }),
        tools: T('Tools', { type: 'tags', help: 'Comma separated' }),
        points: T('Key points', { type: 'lines', help: 'One per line' }),
        images: T('Images (first one is the cover)', { type: 'images' }),
        link: T('Project link (GitHub, demo)'), video: T('Video link (YouTube embeds automatically)'),
      },
      template: { title: 'New project', category: '', badge: '', role: '', year: String(new Date().getFullYear()), icon: 'chip', summary: '', tools: [], points: [], images: [], link: '', video: '' },
    },
    experience: {
      label: 'Experience', type: 'list', title: 'company', sub: 'period',
      item: { role: T('Role'), company: T('Company'), period: T('Period'), points: T('What you did', { type: 'lines', help: 'One per line' }) },
      template: { role: 'New role', company: 'Company', period: '', points: [] },
    },
    skills: {
      label: 'Skills', type: 'list', title: 'group',
      item: { group: T('Group name'), items: T('Skills', { type: 'tags', help: 'Comma separated' }) },
      template: { group: 'New group', items: [] },
    },
    education: {
      label: 'Education', type: 'list', title: 'degree', sub: 'period',
      item: { degree: T('Degree'), field: T('Field'), school: T('School / college'), period: T('Period'), score: T('Score') },
      template: { degree: 'New qualification', field: '', school: '', period: '', score: '' },
    },
    certifications: {
      label: 'Certifications', type: 'list', title: 'title',
      item: { title: T('Title'), issuer: T('Issuer'), year: T('Year'), image: T('Certificate image (photo or scan)', { type: 'image' }), link: T('Credential / verify link (optional)', { ph: 'https://…' }) },
      template: { title: 'New certification', issuer: '', year: '', image: '', link: '' },
    },
    workshops: {
      label: 'Workshops', type: 'list', title: 'title',
      item: { title: T('Title'), year: T('Year'), text: T('Note') },
      template: { title: 'New workshop', year: '', text: '' },
    },
    languages: { label: 'Languages', type: 'tags', help: 'Comma separated' },
    headings: {
      label: 'Section titles', type: 'object',
      fields: {
        journey: T('Journey title', { help: 'Wrap words in *stars* to make them gold italic.' }), journeyNote: T('Journey note', { type: 'textarea' }),
        work: T('Projects title'), workNote: T('Projects note', { type: 'textarea' }),
        experience: T('Experience title'), skills: T('Skills title'), education: T('Education title'),
        contact: T('Contact headline'),
      },
    },
    meta: {
      label: 'Site settings', type: 'object',
      fields: {
        siteTitle: T('Browser tab title'), description: T('Search / link-preview description', { type: 'textarea' }),
        repo: T('GitHub repo (owner/name) for publishing', { ph: 'vignesh/portfolio' }), branch: T('Branch', { ph: 'main' }),
      },
    },
  };
  const SECTION_OF = { hero: 'profile', about: 'profile', contact: 'profile', stats: 'stats', journey: 'timeline', highlight: 'highlights', work: 'projects', experience: 'experience', skills: 'skills', education: 'education' };

  /* ---------- state ---------- */
  const E = { on: false, token: '', cfg: store.get('pf-gh') || {}, dirty: false, current: 'profile', busy: false };

  /* ---------- secret triggers ---------- */
  let buf = '';
  addEventListener('keydown', (e) => {
    if (E.on || /input|textarea|select/i.test((e.target.tagName || '')) || e.target.isContentEditable) return;
    if (e.key.length !== 1) return;
    buf = (buf + e.key.toLowerCase()).slice(-4);
    if (buf === 'edit') { buf = ''; start(); }
  });
  let taps = [], tapT;
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#secret')) return;
    const now = Date.now();
    taps = taps.filter((t) => now - t < 3000).concat(now);
    clearTimeout(tapT);
    if (taps.length >= 5) { taps = []; start(); }
  });
  const hashCheck = () => { if (/^#(edit|admin)$/i.test(location.hash)) { history.replaceState(null, '', location.pathname + location.search); start(); } };
  document.addEventListener('portfolio:ready', hashCheck);
  addEventListener('hashchange', hashCheck);

  function loadCss() {
    if ($('#ed-css')) return;
    const l = document.createElement('link');
    l.id = 'ed-css'; l.rel = 'stylesheet'; l.href = 'css/editor.css';
    document.head.appendChild(l);
  }

  function start() {
    if (E.on) return;
    loadCss();
    E.token = store.get('pf-token') || '';
    enter();
  }

  /* ---------- one-time publishing setup (only shown the first time you press Publish on a device) ---------- */
  function setupPublish() {
    const meta = P.data.meta || {};
    const [o, r] = String(meta.repo || '').split('/');
    const cfg = Object.assign({ owner: o || '', repo: r || '', branch: meta.branch || 'main' }, E.cfg);
    const ov = document.createElement('div');
    ov.className = 'ed-overlay';
    ov.innerHTML = `<form class="ed-card" autocomplete="off">
      <h2>Connect this device</h2>
      <p class="sub">One-time step. After this, Publish works instantly on this device and you are never asked again.</p>
      <div class="ed-row">
        <label class="ed-f"><span>GitHub username</span><input type="text" name="owner" value="${esc(cfg.owner)}" required></label>
        <label class="ed-f"><span>Repository</span><input type="text" name="repo" value="${esc(cfg.repo)}" required></label>
      </div>
      <label class="ed-f"><span>Branch</span><input type="text" name="branch" value="${esc(cfg.branch || 'main')}"></label>
      <label class="ed-f"><span>GitHub access key</span><input type="password" name="token" placeholder="github_pat_…" required></label>
      <div class="ed-err" aria-live="polite"></div>
      <div class="ed-actions">
        <button type="button" class="ed-btn" data-act="close">Cancel</button>
        <button type="submit" class="ed-btn gold">${P.ico('save')} Connect and publish</button>
      </div>
      <button type="button" class="ed-btn sm" data-act="download" style="width:100%;margin-top:10px;border-style:dashed">${P.ico('download')} Download the update file instead</button>
      <p class="ed-help">GitHub only accepts changes from a key — that is how it knows the change is really you. <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Create a fine-grained key</a> for this repository only, with <b>Contents: read and write</b>.</p>
    </form>`;
    document.body.appendChild(ov);
    const f = $('form', ov), err = $('.ed-err', ov);
    setTimeout(() => (cfg.owner && cfg.repo ? f.token : f.owner).focus(), 50);
    const close = () => ov.remove();
    $('[data-act=close]', ov).onclick = close;
    ov.addEventListener('keydown', (e) => e.key === 'Escape' && close());
    $('[data-act=download]', ov).onclick = () => { close(); exportJson(); };
    f.onsubmit = async (e) => {
      e.preventDefault();
      err.textContent = '';
      const c = { owner: f.owner.value.trim(), repo: f.repo.value.trim(), branch: f.branch.value.trim() || 'main' };
      const token = f.token.value.trim();
      if (!c.owner || !c.repo || !token) { err.textContent = 'Fill in username, repository and key.'; return; }
      const btn = $('button[type=submit]', f);
      btn.disabled = true; btn.textContent = 'Checking…';
      try {
        E.cfg = c; E.token = token;
        const info = await gh(`/repos/${c.owner}/${c.repo}`);
        if (!info.permissions || !info.permissions.push) throw new Error('This key can read the repo but cannot write to it. Give it Contents: read and write.');
        store.set('pf-gh', c);
        store.set('pf-token', token);
        close();
        buildBarAgain();
        publish();
      } catch (x) {
        E.token = '';
        err.textContent = x.message;
        btn.disabled = false; btn.innerHTML = `${P.ico('save')} Connect and publish`;
      }
    };
  }

  /* ---------- enter / exit ---------- */
  function enter() {
    E.on = true;
    document.body.classList.add('editing');
    const pend = store.get('pf-pending');
    if (pend) Object.assign(P.pending, pend);
    buildBar();
    buildDrawer();
    const draft = store.get('pf-draft');
    if (draft && draft.data && JSON.stringify(draft.data) !== JSON.stringify(P.published)) E.draft = draft;
    P.render();
    openDrawer(E.current);
    P.toast('Edit mode');
  }

  function exit() {
    E.on = false;
    document.body.classList.remove('editing');
    $('.ed-bar') && $('.ed-bar').remove();
    $('.ed-drawer') && $('.ed-drawer').remove();
    document.body.classList.remove('drawer-open');
    $$('.edit-chip').forEach((c) => c.remove());
    P.render();
    if (E.dirty) P.toast('Unpublished changes are saved as a draft on this device', 4000);
  }

  function forget() {
    store.del('pf-token'); store.del('pf-token', ss);
    E.token = '';
    buildBarAgain();
    P.toast('This device is disconnected from GitHub');
  }
  function buildBarAgain() { const b = $('.ed-bar'); if (b) b.remove(); buildBar(); }

  /* section chips after each render */
  document.addEventListener('portfolio:rendered', () => {
    if (!E.on) return;
    $$('main > section').forEach((s) => {
      const key = SECTION_OF[s.id];
      if (!key || $('.edit-chip', s)) return;
      const b = document.createElement('button');
      b.className = 'edit-chip';
      b.innerHTML = `${P.ico('edit')} Edit ${esc(SCHEMA[key].label.split(',')[0].toLowerCase())}`;
      b.onclick = (e) => { e.stopPropagation(); openDrawer(key); };
      s.appendChild(b);
    });
  });

  /* ---------- toolbar ---------- */
  function buildBar() {
    const bar = document.createElement('div');
    bar.className = 'ed-bar';
    bar.innerHTML = `<div class="st"><i></i><span>Saved</span></div>
      <button class="ed-btn sm" data-act="sections">${P.ico('edit')}<span class="lbl">Sections</span></button>
      <button class="ed-btn sm" data-act="export" title="Download a backup">${P.ico('download')}<span class="lbl">Backup</span></button>
      <button class="ed-btn sm" data-act="import" title="Load a backup">${P.ico('upload')}<span class="lbl">Load</span></button>
      <button class="ed-btn sm gold" data-act="publish">${P.ico('save')}<span class="lbl">Publish</span></button>
      <button class="ed-btn sm icon" data-act="exit" title="Exit edit mode">${P.ico('x')}</button>
      ${E.token ? `<button class="ed-btn sm icon" data-act="forget" title="Disconnect this device from GitHub">${P.ico('logout')}</button>` : ''}`;
    document.body.appendChild(bar);
    bar.onclick = (e) => {
      const a = e.target.closest('[data-act]');
      if (!a) return;
      ({ sections: () => toggleDrawer(), export: exportJson, import: importJson, publish, exit, forget })[a.dataset.act]();
    };
    status();
  }
  function status(text) {
    const st = $('.ed-bar .st');
    if (!st) return;
    st.classList.toggle('dirty', E.dirty && !E.busy);
    st.classList.toggle('busy', E.busy);
    $('span', st).textContent = text || (E.busy ? 'Publishing…' : E.dirty ? 'Unpublished changes' : 'Up to date');
  }

  /* ---------- drawer ---------- */
  function buildDrawer() {
    const d = document.createElement('aside');
    d.className = 'ed-drawer';
    d.setAttribute('aria-label', 'Editor');
    d.innerHTML = `<div class="ed-dh"><select aria-label="Section">${Object.entries(SCHEMA).map(([k, s]) => `<option value="${k}">${esc(s.label)}</option>`).join('')}</select>
      <button class="ed-btn icon" data-act="close" aria-label="Close editor">${P.ico('x')}</button></div><div class="ed-db"></div>`;
    document.body.appendChild(d);
    $('select', d).onchange = (e) => openDrawer(e.target.value);
    $('[data-act=close]', d).onclick = closeDrawer;
    d.addEventListener('keydown', (e) => e.key === 'Escape' && closeDrawer());
  }
  const closeDrawer = () => { const d = $('.ed-drawer'); if (d) d.classList.remove('open'); document.body.classList.remove('drawer-open'); };
  const toggleDrawer = () => { const d = $('.ed-drawer'); d.classList.contains('open') ? closeDrawer() : openDrawer(E.current); };

  function openDrawer(key) {
    E.current = key;
    const dr = $('.ed-drawer');
    $('select', dr).value = key;
    const body = $('.ed-db', dr);
    const def = SCHEMA[key];
    body.innerHTML = '';
    if (E.draft) body.appendChild(draftBanner());
    const h = document.createElement('div');
    h.innerHTML = `<h3>${esc(def.label)}</h3><p class="hint">Changes show on the page instantly. Press Publish to make them live.</p>`;
    body.appendChild(h);
    const data = P.data;
    if (def.type === 'object') { data[key] = data[key] || {}; body.appendChild(objectEditor(def.fields, data[key])); }
    else if (def.type === 'list') { data[key] = data[key] || []; body.appendChild(listEditor(key, def, data[key])); }
    else body.appendChild(field(def, data[key], (v) => { data[key] = v; changed(); }));
    dr.classList.add('open');
    document.body.classList.add('drawer-open');
  }

  function draftBanner() {
    const b = document.createElement('div');
    b.className = 'ed-banner';
    const when = new Date(E.draft.ts).toLocaleString();
    b.innerHTML = `You have unpublished changes saved on this device from <b>${esc(when)}</b>.<div class="ed-actions"><button class="ed-btn sm gold" data-a="restore">Restore draft</button><button class="ed-btn sm" data-a="discard">Discard</button></div>`;
    b.onclick = (e) => {
      const a = e.target.closest('[data-a]');
      if (!a) return;
      if (a.dataset.a === 'restore') { P.data = clone(E.draft.data); E.dirty = true; status(); P.render(); }
      else { store.del('pf-draft'); store.del('pf-pending'); }
      E.draft = null;
      openDrawer(E.current);
    };
    return b;
  }

  function objectEditor(fields, obj) {
    const wrap = document.createElement('div');
    Object.entries(fields).forEach(([k, def]) => wrap.appendChild(field(def, obj[k], (v) => { obj[k] = v; changed(); })));
    return wrap;
  }

  function listEditor(key, def, arr) {
    const wrap = document.createElement('div');
    const redraw = () => { const fresh = listEditor(key, def, arr); wrap.replaceWith(fresh); };
    arr.forEach((item, i) => {
      const det = document.createElement('details');
      det.className = 'ed-item';
      if (E.openItem === key + i) det.open = true;
      const title = () => esc(item[def.title] || 'Untitled') + (def.sub && item[def.sub] ? ` <span style="color:var(--muted-2)">· ${esc(item[def.sub])}</span>` : '');
      det.innerHTML = `<summary><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="t">${title()}</span>
        <button class="ed-btn icon sm" data-m="-1" aria-label="Move up">${P.ico('chevUp')}</button>
        <button class="ed-btn icon sm" data-m="1" aria-label="Move down">${P.ico('chevDown')}</button>
        <button class="ed-btn icon sm danger" data-del aria-label="Delete">${P.ico('trash')}</button></summary>`;
      const ib = document.createElement('div');
      ib.className = 'ed-ib';
      Object.entries(def.item).forEach(([k, fd]) =>
        ib.appendChild(field(fd, item[k], (v) => { item[k] = v; $('.t', det).innerHTML = title(); changed(); }))
      );
      det.appendChild(ib);
      det.addEventListener('toggle', () => { if (det.open) E.openItem = key + i; });
      $('summary', det).addEventListener('click', (e) => {
        const m = e.target.closest('[data-m]'), del = e.target.closest('[data-del]');
        if (!m && !del) return;
        e.preventDefault();
        if (del) {
          if (!confirmInline(del)) return;
          arr.splice(i, 1);
        } else {
          const j = i + +m.dataset.m;
          if (j < 0 || j >= arr.length) return;
          [arr[i], arr[j]] = [arr[j], arr[i]];
          E.openItem = key + j;
        }
        changed(); redraw();
      });
      wrap.appendChild(det);
    });
    const add = document.createElement('button');
    add.className = 'ed-btn ed-add';
    add.innerHTML = `${P.ico('plus')} Add ${esc(def.label.replace(/s$/, '').toLowerCase())}`;
    add.onclick = () => { arr.push(clone(def.template)); E.openItem = key + (arr.length - 1); changed(); redraw(); };
    wrap.appendChild(add);
    return wrap;
  }
  // two-tap delete: first tap arms the button, second within 3s confirms
  function confirmInline(btn) {
    if (btn.dataset.armed) return true;
    btn.dataset.armed = 1;
    btn.style.borderColor = '#E07A6B'; btn.style.color = '#E07A6B';
    P.toast('Tap delete again to confirm');
    setTimeout(() => { delete btn.dataset.armed; btn.style.borderColor = ''; btn.style.color = ''; }, 3000);
    return false;
  }

  /* ---------- fields ---------- */
  function field(def, value, set) {
    const l = document.createElement('label');
    l.className = 'ed-f';
    const help = def.help ? `<small>${esc(def.help)}</small>` : '';
    const t = def.type;
    if (t === 'bool') {
      l.className = 'ed-check';
      l.innerHTML = `<input type="checkbox" ${value ? 'checked' : ''}> ${esc(def.label)}`;
      $('input', l).onchange = (e) => set(e.target.checked);
      return l;
    }
    if (t === 'image' || t === 'images' || t === 'file') { const d = document.createElement('div'); d.className = 'ed-f'; d.innerHTML = `<span>${esc(def.label)}</span>`; d.appendChild(t === 'file' ? fileField(def, value, set) : imageField(t === 'images', value, set)); d.insertAdjacentHTML('beforeend', help); return d; }
    l.innerHTML = `<span>${esc(def.label)}</span>`;
    let inp;
    if (t === 'textarea' || t === 'lines') {
      inp = document.createElement('textarea');
      inp.rows = t === 'lines' ? Math.max(3, (value || []).length + 1) : 4;
      inp.value = t === 'lines' ? (value || []).join('\n') : value || '';
      inp.oninput = () => set(t === 'lines' ? inp.value.split('\n').map((s) => s.trim()).filter(Boolean) : inp.value);
    } else if (t === 'select') {
      inp = document.createElement('select');
      inp.innerHTML = def.options.map((o) => `<option ${o === value ? 'selected' : ''}>${esc(o)}</option>`).join('');
      inp.onchange = () => set(inp.value);
    } else {
      inp = document.createElement('input');
      inp.type = t === 'number' ? 'number' : 'text';
      if (t === 'number') inp.step = 'any';
      inp.placeholder = def.ph || '';
      inp.value = t === 'tags' ? (value || []).join(', ') : value == null ? '' : value;
      inp.oninput = () => set(t === 'number' ? (inp.value === '' ? 0 : +inp.value) : t === 'tags' ? inp.value.split(',').map((s) => s.trim()).filter(Boolean) : inp.value);
    }
    l.appendChild(inp);
    l.insertAdjacentHTML('beforeend', help);
    return l;
  }

  function imageField(multi, value, set) {
    let list = multi ? (value || []).slice() : value ? [value] : [];
    const box = document.createElement('div');
    box.className = 'ed-imgs';
    const commit = () => { set(multi ? list.slice() : list[0] || ''); draw(); };
    const draw = () => {
      box.innerHTML = list
        .map((p, i) => `<div class="ed-thumb"><img src="${esc(P.resolve(p))}" alt="">${multi && i === 0 ? '<span class="tag">Cover</span>' : ''}<div class="ctl">
          ${multi && i > 0 ? `<button type="button" data-l="${i}" aria-label="Move left">${P.ico('left')}</button>` : '<span></span>'}
          <button type="button" data-r="${i}" aria-label="Remove">${P.ico('trash')}</button></div></div>`)
        .join('');
      if (multi || !list.length) {
        const d = document.createElement('label');
        d.className = 'ed-drop';
        d.innerHTML = `${P.ico('image')}<span>${multi ? 'Add images' : 'Upload'}</span><input type="file" accept="image/*" ${multi ? 'multiple' : ''} hidden>`;
        const take = async (files) => {
          for (const f of Array.from(files)) {
            if (!f.type.startsWith('image/')) continue;
            try { const path = await addImage(f); multi ? list.push(path) : (list = [path]); } catch (x) { P.toast('Could not read that image'); }
          }
          commit();
        };
        $('input', d).onchange = (e) => take(e.target.files);
        d.ondragover = (e) => { e.preventDefault(); d.classList.add('over'); };
        d.ondragleave = () => d.classList.remove('over');
        d.ondrop = (e) => { e.preventDefault(); d.classList.remove('over'); take(e.dataTransfer.files); };
        box.appendChild(d);
      }
    };
    box.onclick = (e) => {
      const r = e.target.closest('[data-r]'), lft = e.target.closest('[data-l]');
      if (r) { e.preventDefault(); list.splice(+r.dataset.r, 1); commit(); }
      if (lft) { e.preventDefault(); const i = +lft.dataset.l; [list[i - 1], list[i]] = [list[i], list[i - 1]]; commit(); }
    };
    draw();
    return box;
  }

  function fileField(def, value, set) {
    const box = document.createElement('div');
    box.className = 'ed-file';
    const draw = () => {
      box.innerHTML = `${value ? `<a href="${esc(P.resolve(value))}" target="_blank" rel="noopener">${P.ico('file')} ${esc(value.split('/').pop())}</a>` : '<small>No file</small>'}
        <label class="ed-btn sm">${P.ico('upload')} ${value ? 'Replace' : 'Upload'}<input type="file" accept="${esc(def.accept || '*/*')}" hidden></label>
        ${value ? `<button type="button" class="ed-btn sm danger" data-rm>${P.ico('trash')}</button>` : ''}`;
      $('input', box).onchange = async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        if (f.size > 8 * 1024 * 1024) { P.toast('Please keep files under 8 MB'); return; }
        const url = await readURL(f);
        const ext = (f.name.split('.').pop() || 'pdf').toLowerCase();
        const path = `assets/resume/${slug(f.name.replace(/\.[^.]+$/, ''))}-${Date.now().toString(36)}.${ext}`;
        P.pending[path] = url;
        persistPending();
        value = path; set(path); draw();
      };
      const rm = $('[data-rm]', box);
      if (rm) rm.onclick = () => { value = ''; set(''); draw(); };
    };
    draw();
    return box;
  }

  /* ---------- images ---------- */
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'file';
  const readURL = (f) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
  async function addImage(file) {
    const src = await readURL(file);
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
    const max = 1800, k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    let url = c.toDataURL('image/webp', 0.84), ext = 'webp';
    if (!url.startsWith('data:image/webp')) { url = c.toDataURL('image/jpeg', 0.86); ext = 'jpg'; }
    const path = `assets/uploads/${slug(file.name.replace(/\.[^.]+$/, ''))}-${Date.now().toString(36)}.${ext}`;
    P.pending[path] = url;
    persistPending();
    return path;
  }
  function persistPending() {
    if (!store.set('pf-pending', P.pending)) P.toast('Images are kept until you publish or close this tab', 3500);
  }

  /* ---------- change tracking ---------- */
  let rT;
  function changed() {
    E.dirty = true;
    status();
    clearTimeout(rT);
    rT = setTimeout(() => {
      P.render();
      store.set('pf-draft', { ts: Date.now(), data: P.data });
    }, 180);
  }
  addEventListener('beforeunload', (e) => {
    if (E.on && E.dirty && Object.keys(P.pending).length) { e.preventDefault(); e.returnValue = ''; }
  });

  /* ---------- backup ---------- */
  function exportJson() {
    const blob = new Blob([JSON.stringify(P.data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'portfolio.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    const n = Object.keys(P.pending).length;
    P.toast(n ? `Exported. ${n} new image(s) are only stored in this browser until published.` : 'Exported portfolio.json', 4500);
  }
  function importJson() {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = 'application/json,.json';
    i.onchange = async () => {
      try {
        const d = JSON.parse(await i.files[0].text());
        if (!d.profile) throw new Error();
        P.data = d; changed(); openDrawer(E.current); P.toast('Backup loaded');
      } catch (e) { P.toast('That file is not a portfolio backup'); }
    };
    i.click();
  }

  /* ---------- GitHub ---------- */
  async function gh(path, opts = {}) {
    const r = await fetch('https://api.github.com' + path, {
      ...opts,
      headers: { Authorization: 'Bearer ' + E.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(opts.body ? { 'Content-Type': 'application/json' } : {}) },
    });
    if (!r.ok) {
      let msg = `GitHub said ${r.status}`;
      try { const j = await r.json(); if (j.message) msg += `: ${j.message}`; } catch (e) {}
      if (r.status === 401) { msg = 'GitHub key is not valid or has expired — press Publish again to reconnect.'; store.del('pf-token'); E.token = ''; }
      if (r.status === 404) msg = 'Repository not found, or the key has no access to it.';
      throw new Error(msg);
    }
    return r.status === 204 ? {} : r.json();
  }
  const b64utf8 = (str) => {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  };

  async function publish() {
    if (E.busy) return;
    if (!E.token) { setupPublish(); return; }
    E.busy = true; status();
    const pub = $('.ed-bar [data-act=publish]');
    pub.disabled = true;
    try {
      const { owner, repo, branch } = E.cfg;
      const base = `/repos/${owner}/${repo}`;
      const json = JSON.stringify(P.data, null, 2) + '\n';
      const files = [{ path: 'data/portfolio.json', content: b64utf8(json) }];
      Object.entries(P.pending).forEach(([path, url]) => {
        if (json.includes(JSON.stringify(path))) files.push({ path, content: url.split(',')[1] });
      });
      status(`Uploading ${files.length} file${files.length > 1 ? 's' : ''}…`);
      const ref = await gh(`${base}/git/ref/heads/${encodeURIComponent(branch)}`);
      const head = await gh(`${base}/git/commits/${ref.object.sha}`);
      const tree = [];
      for (const f of files) {
        const blob = await gh(`${base}/git/blobs`, { method: 'POST', body: JSON.stringify({ content: f.content, encoding: 'base64' }) });
        tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha });
      }
      const nt = await gh(`${base}/git/trees`, { method: 'POST', body: JSON.stringify({ base_tree: head.tree.sha, tree }) });
      const nc = await gh(`${base}/git/commits`, { method: 'POST', body: JSON.stringify({ message: `Update portfolio (${new Date().toLocaleString()})`, tree: nt.sha, parents: [head.sha] }) });
      await gh(`${base}/git/refs/heads/${encodeURIComponent(branch)}`, { method: 'PATCH', body: JSON.stringify({ sha: nc.sha }) });
      P.published = clone(P.data);
      E.dirty = false;
      store.del('pf-draft'); store.del('pf-pending');
      P.toast('Published. Your site updates in about a minute.', 4500);
    } catch (x) {
      P.toast('Publish failed — ' + x.message, 6000);
    } finally {
      E.busy = false; pub.disabled = false; status();
    }
  }
})();
