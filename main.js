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

// ---- Ambient background videos: load when near view, pause when off-screen ----
{
  const vids = document.querySelectorAll('.bgvid video');
  if (motion && vids.length) {
    const watch = new IntersectionObserver(list => {
      for (const { isIntersecting, target: v } of list) {
        if (isIntersecting) {
          if (!v.src) v.src = v.dataset.src;
          v.play().catch(() => {});
        } else v.pause();
      }
    }, { rootMargin: '200px 0px' });
    vids.forEach(v => watch.observe(v));
  }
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
}
