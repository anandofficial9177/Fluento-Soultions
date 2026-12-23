{
const $ = id => document.getElementById(id);
const motion = document.documentElement.classList.contains('motion');

// ---- Menu ----
const nav = $('nav'), menu = $('menu');
const toggle = open => {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
  menu.textContent = open ? 'Close' : 'Menu';
};
menu.addEventListener('click', () => toggle(!nav.classList.contains('open')));
nav.addEventListener('click', e => { if (e.target.closest('a')) toggle(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { toggle(false); menu.focus(); } });

// ---- Reveal on scroll ----
const seen = new IntersectionObserver(list => {
  for (const e of list) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
}, { rootMargin: '0px 0px -5% 0px' });
document.querySelectorAll('.rise, .wipe, .draw, .people article').forEach(el => seen.observe(el));

// ---- Numbers count up the first time they are seen ----
if (motion) {
  const counter = new IntersectionObserver(list => {
    for (const { isIntersecting, target: el } of list) {
      if (!isIntersecting) continue;
      counter.unobserve(el);
      const final = el.textContent, goal = parseInt(final), rest = final.replace(/^\d+/, ''), start = performance.now();
      const tick = now => {
        const p = Math.min(1, Math.max(0, now - start) / 1300);
        el.textContent = p < 1 ? Math.round(goal * (1 - (1 - p) ** 3)) + rest : final;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }, { threshold: .6 });
  document.querySelectorAll('[data-count]').forEach(el => counter.observe(el));
}

// ---- Program finder ----
const signs = [...document.querySelectorAll('[data-program]')];
const choose = picked => {
  signs.forEach(b => b.setAttribute('aria-pressed', b === picked));
  document.querySelectorAll('[data-answer]').forEach(a => { a.hidden = a.dataset.answer !== picked.dataset.program; });
};
signs.forEach(b => b.addEventListener('click', () => {
  choose(b);
  // On phones the answer sits below the list, so bring it into view
  const answer = document.querySelector('[data-answer]:not([hidden])');
  if (answer.getBoundingClientRect().bottom > innerHeight) answer.scrollIntoView({ block: 'center' });
}));
if (signs.length) choose(signs[0]);

// ---- Scroll-linked motion: sideways journey, moving motto, drifting photos ----
const method = $('method'), motto = document.querySelector('.motto'), pars = [...document.querySelectorAll('[data-par]')];
const row = method?.querySelector('ol'), steps = row ? [...row.children] : [], bar = method?.querySelector('.track i');
let travel = 0, queued = false;

const journey = vh => {
  let on = steps.length - 1;
  if (travel) {
    const p = Math.min(1, Math.max(0, -method.getBoundingClientRect().top / (method.offsetHeight - vh)));
    row.style.transform = `translateX(${-p * travel}px)`;
    bar.style.transform = `scaleX(${p})`;
    on = Math.min(on, Math.floor(p * steps.length));
  } else if (motion) {
    // Stacked layout: light up the stage nearest the middle of the screen
    const gap = steps.map(s => { const r = s.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - vh / 2); });
    on = gap.indexOf(Math.min(...gap));
  }
  steps.forEach((s, i) => s.classList.toggle('on', i === on));
};
const draw = () => {
  queued = false;
  const vh = innerHeight;
  if (method) journey(vh);
  if (!motion) return;
  if (motto) {
    const m = motto.getBoundingClientRect();
    if (m.top < vh && m.bottom > 0) motto.firstElementChild.style.transform = `translateX(${-8 - (1 - m.bottom / (vh + m.height)) * 34}%)`;
  }
  if (scrollY < vh * 1.5) for (const el of pars) el.style.transform = `translateY(${-Math.min(1, scrollY / vh) * el.dataset.par}px)`;
};
const measure = () => {
  if (method) {
    method.classList.remove('pinned');
    method.style.height = row.style.transform = '';
    travel = 0;
    if (motion && innerWidth > 1020 && innerHeight > 620) {
      method.classList.add('pinned');
      travel = Math.max(0, row.scrollWidth - row.parentElement.clientWidth);
      method.style.height = innerHeight + travel * 1.15 + 'px';
    }
  }
  draw();
};
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(draw); } }, { passive: true });
addEventListener('resize', measure);
document.fonts?.ready.then(measure);
measure();

// ---- Contact form ----
const form = $('form');
if (form) {
  // The same EmailJS account, template and inbox the previous website used.
  const mailer = { service_id: 'service_e1pxdzl', template_id: 'template_qeo75pn', user_id: 'qT3H_vG3f4qpUeuXA' };
  const inbox = 'ashish@fluentolearningsolutions.com';

  const wanted = $('need-' + new URLSearchParams(location.search).get('program'));
  if (wanted) wanted.checked = true;

  const messages = { name: 'Enter your full name', company: 'Enter your company or institution', email: 'Enter an email address like name@company.com' };
  const check = id => {
    const el = $(id), ok = el.value.trim() && el.checkValidity();
    $(id + '-err')?.remove();
    el.setAttribute('aria-invalid', !ok);
    if (ok) { el.removeAttribute('aria-describedby'); return true; }
    el.setAttribute('aria-describedby', id + '-err');
    el.insertAdjacentHTML('afterend', `<span class="err" id="${id}-err">${messages[id]}</span>`);
    return false;
  };
  for (const id in messages) {
    $(id).addEventListener('input', () => { if ($(id + '-err')) check(id); });
    $(id).addEventListener('blur', () => { if ($(id).value.trim()) check(id); });
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const bad = Object.keys(messages).filter(id => !check(id));
    $('note').textContent = '';
    if (bad.length) return $(bad[0]).focus();
    const val = id => $(id).value.trim(), send = $('send');
    const needs = [...form.querySelectorAll('[name=need]:checked')].map(c => '• ' + c.value);
    send.disabled = true;
    send.textContent = 'Sending…';
    try {
      const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...mailer, template_params: {
          to_email: inbox, from_name: val('name'), company: val('company'), from_email: val('email'), reply_to: val('email'),
          phone: val('phone') || 'Not provided', training_need: needs.join('\n') || 'Not specified',
          team_size: $('size').value || 'Not specified', goals: val('goals') || 'Not provided',
        } }),
      });
      if (!res.ok) throw new Error('EmailJS answered ' + res.status);
      form.hidden = true;
      form.style.display = 'none';
      $('done').hidden = false;
      $('done').focus();
    } catch (err) {
      console.error(err);
      $('note').innerHTML = 'Your request wasn’t sent. Check your connection and try again, or write to <a href="mailto:fluentolearningsolutions@gmail.com">fluentolearningsolutions@gmail.com</a>. Your answers are still here.';
      send.disabled = false;
      send.textContent = 'Request a consultation';
    }
  });
}

// ---- Custom dropdowns: animated menus for every <select> and the program picker ----
{
  const all = [];
  const closeAll = except => all.forEach(d => d !== except && d.close());
  // Menus always open downward; if the page has no room below, scroll gently so the whole menu shows.
  const place = wrap => setTimeout(() => {
    const r = wrap.querySelector('.dd-panel').getBoundingClientRect();
    const over = r.bottom + 16 - innerHeight;
    if (over > 0) scrollBy({ top: over, behavior: motion ? 'smooth' : 'auto' });
  }, 40);
  const chev = '<svg class="dd-chev" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const tick = '<svg class="dd-tick" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10.5l3.2 3.2L15 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // Single selects: the native <select> stays in the form (hidden) and keeps the value.
  document.querySelectorAll('select:not([multiple])').forEach((sel, n) => {
    const id = sel.id || 'dd' + n;
    const wrap = document.createElement('div');
    wrap.className = 'dd dd-single';
    sel.before(wrap);
    sel.classList.add('dd-native');
    sel.tabIndex = -1;
    sel.setAttribute('aria-hidden', 'true');
    const label = document.querySelector(`label[for="${sel.id}"]`);
    if (label) { label.id ||= id + '-label'; label.htmlFor = id + '-btn'; }
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'dd-btn'; btn.id = id + '-btn';
    btn.setAttribute('role', 'combobox'); btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', id + '-list');
    if (label) btn.setAttribute('aria-labelledby', label.id + ' ' + id + '-value');
    btn.innerHTML = `<span class="dd-value" id="${id}-value"></span>${chev}`;
    const panel = document.createElement('div');
    panel.className = 'dd-panel';
    const list = document.createElement('ul');
    list.className = 'dd-list'; list.id = id + '-list'; list.tabIndex = -1;
    list.setAttribute('role', 'listbox');
    if (label) list.setAttribute('aria-labelledby', label.id);
    const opts = [...sel.options];
    opts.forEach((o, i) => {
      const li = document.createElement('li');
      li.className = 'dd-opt'; li.id = `${id}-o${i}`; li.style.setProperty('--i', i);
      li.setAttribute('role', 'option');
      li.innerHTML = '<span></span>' + tick;
      li.firstChild.textContent = o.textContent;
      if (!o.value) li.hidden = true; // the "Choose…" placeholder only shows in the button
      li.addEventListener('click', () => { choose(i); close(true); });
      li.addEventListener('pointermove', () => activate(i, false));
      list.append(li);
    });
    panel.append(list);
    wrap.append(btn, panel, sel);
    const items = [...list.children];
    const visible = () => items.filter(li => !li.hidden);
    let active = -1;
    const render = () => {
      const o = sel.options[sel.selectedIndex];
      const v = btn.firstChild;
      v.textContent = o ? o.textContent : '';
      v.classList.toggle('empty', !sel.value);
      items.forEach((li, i) => li.setAttribute('aria-selected', i === sel.selectedIndex));
    };
    const activate = (i, scroll = true) => {
      active = i;
      items.forEach((li, k) => li.classList.toggle('active', k === i));
      if (i >= 0) { list.setAttribute('aria-activedescendant', items[i].id); if (scroll) items[i].scrollIntoView({ block: 'nearest' }); }
    };
    const choose = i => { sel.selectedIndex = i; sel.dispatchEvent(new Event('change', { bubbles: true })); render(); };
    const open = () => {
      closeAll(api); place(wrap);
      wrap.classList.add('open'); btn.setAttribute('aria-expanded', 'true');
      activate(sel.value ? sel.selectedIndex : items.indexOf(visible()[0]));
      list.focus({ preventScroll: true });
    };
    const close = (focus) => {
      if (!wrap.classList.contains('open')) return;
      wrap.classList.remove('open'); btn.setAttribute('aria-expanded', 'false');
      if (focus) btn.focus();
    };
    const api = { close: () => close(false), wrap };
    all.push(api);
    btn.addEventListener('click', () => wrap.classList.contains('open') ? close(true) : open());
    btn.addEventListener('keydown', e => { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); open(); } });
    let typed = '', typedAt = 0;
    list.addEventListener('keydown', e => {
      const vis = visible(), pos = vis.indexOf(items[active]);
      const go = k => activate(items.indexOf(vis[Math.max(0, Math.min(vis.length - 1, k))]));
      if (e.key === 'ArrowDown') go(pos + 1);
      else if (e.key === 'ArrowUp') go(pos - 1);
      else if (e.key === 'Home') go(0);
      else if (e.key === 'End') go(vis.length - 1);
      else if (e.key === 'Enter' || e.key === ' ') { if (active >= 0) choose(active); close(true); }
      else if (e.key === 'Escape') close(true);
      else if (e.key === 'Tab') { close(false); return; }
      else if (e.key.length === 1) {
        typed = (performance.now() - typedAt > 700 ? '' : typed) + e.key.toLowerCase(); typedAt = performance.now();
        const hit = vis.find(li => li.textContent.toLowerCase().startsWith(typed));
        if (hit) activate(items.indexOf(hit));
      } else return;
      e.preventDefault();
    });
    sel.addEventListener('change', render);
    render();
  });

  // Multi select (program picker): real checkboxes inside an animated panel.
  document.querySelectorAll('.dd-multi').forEach(wrap => {
    const btn = wrap.querySelector('.dd-btn'), value = wrap.querySelector('.dd-value'), count = wrap.querySelector('.dd-count');
    const boxes = [...wrap.querySelectorAll('input[type=checkbox]')];
    const render = () => {
      const on = boxes.filter(b => b.checked).map(b => b.closest('label').querySelector('span:last-child').textContent);
      value.textContent = on.length ? on.join(', ') : value.dataset.empty;
      value.classList.toggle('empty', !on.length);
      count.hidden = on.length < 2;
      count.textContent = on.length;
    };
    const open = () => { closeAll(api); place(wrap); wrap.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); setTimeout(() => boxes[0].focus({ preventScroll: true }), 60); };
    const close = focus => { if (!wrap.classList.contains('open')) return; wrap.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); if (focus) btn.focus(); };
    const api = { close: () => close(false), wrap };
    all.push(api);
    btn.addEventListener('click', () => wrap.classList.contains('open') ? close(true) : open());
    btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); open(); } });
    wrap.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); close(true); }
      const i = boxes.indexOf(document.activeElement);
      if (i >= 0 && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); boxes[(i + (e.key === 'ArrowDown' ? 1 : boxes.length - 1)) % boxes.length].focus(); }
    });
    wrap.addEventListener('focusout', e => { if (!wrap.contains(e.relatedTarget) && e.relatedTarget) close(false); });
    boxes.forEach(b => b.addEventListener('change', render));
    wrap.querySelector('.dd-clear').addEventListener('click', () => { boxes.forEach(b => b.checked = false); render(); boxes[0].focus(); });
    wrap.querySelector('.dd-done').addEventListener('click', () => close(true));
    render();
  });

  document.addEventListener('pointerdown', e => all.forEach(d => !d.wrap.contains(e.target) && d.close()));
}
}
