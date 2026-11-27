(() => {
  const $ = s => document.querySelector(s);
  const fmt = n => n.toLocaleString('ru-RU').replace(/,/g, ' ') + ' ₽';

  /* ---------- header ---------- */
  const header = $('.header');
  const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 10);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- portfolio ---------- */
  const WORKS = [
    ['a00', 'Детский торт', 'Веронике 8 лет: фигурка, макаронс и леденцы', 3 / 4],
    ['a01', '3D-декор', 'Торт-бомба с золотыми звёздами', 3 / 4],
    ['a02', 'Торт-цифра', '«Восьмёрка» с радугами, безе и макаронс', .956],
    ['a03', 'Торт-сюрприз', 'Шоколадная «бочка» с падающими M&M’s', 1],
    ['a04', 'Детский торт', 'Барт Симпсон и пончики с посыпкой', 3 / 4],
    ['a05', 'Капкейки', 'Новогодний набор капкейков', 1],
    ['a06', 'Бенто', 'Винтажные торты-сердца', 1],
    ['w03', 'Свадьба', 'Свадебный торт с живыми розами и кольцами', .8],
    ['w00', 'Праздник', 'Пасхальная коллекция с зайчиками и цветами', .8],
    ['w09', '3D-торт', '«Я есть Грут»: торт-дерево', .8],
  ];
  const pad = n => String(n).padStart(2, '0');
  const gal = $('#gallery');
  const works = $('#works'), wView = $('#worksViewport');
  $('#worksAll').textContent = pad(WORKS.length);
  const cards = WORKS.map(([f, tag, cap, ar], i) => {
    const li = document.createElement('li');
    li.className = 'work';
    li.innerHTML = `<button type="button" style="--ar:${ar}" aria-label="${tag}: ${cap}. Открыть фото"><span class="work__num">${pad(i + 1)}</span><img src="img/works/${f}.webp" alt="${cap}" ${i > 3 ? 'loading="lazy"' : ''} draggable="false"><span class="work__cap"><span class="work__tag">${tag}</span><br>${cap}</span></button>`;
    li.querySelector('button').addEventListener('click', () => openLb(i));
    gal.appendChild(li);
    return li;
  });
  const lb = $('#lightbox');
  let lbI = 0;
  function openLb(i) {
    lbI = (i + WORKS.length) % WORKS.length;
    const [f, tag, cap] = WORKS[lbI];
    $('#lbImg').src = `img/works/${f}.webp`; $('#lbImg').alt = cap; $('#lbCap').textContent = `${pad(lbI + 1)} · ${tag} — ${cap}`;
    if (lb.hidden) { lb.hidden = false; lb.querySelector('[data-close]').focus(); }
  }
  $('#lbPrev').addEventListener('click', () => openLb(lbI - 1));
  $('#lbNext').addEventListener('click', () => openLb(lbI + 1));
  [lb, $('#doneModal')].forEach(m => {
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) m.hidden = true; });
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { lb.hidden = true; $('#doneModal').hidden = true; }
    if (!lb.hidden && e.key === 'ArrowRight') openLb(lbI + 1);
    if (!lb.hidden && e.key === 'ArrowLeft') openLb(lbI - 1);
  });

  // pinned horizontal scroll on wide screens, native swipe elsewhere
  const pinMQ = matchMedia('(min-width: 900px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)');
  let travel = 0, pinned = false;
  const SPEED = .6; // vertical px per horizontal px
  function setupWorks() {
    pinned = pinMQ.matches;
    works.classList.toggle('is-pinned', pinned);
    gal.style.transform = '';
    if (pinned) {
      travel = Math.max(0, gal.scrollWidth - innerWidth);
      works.style.setProperty('--works-h', (innerHeight + travel * SPEED) + 'px');
      $('#worksTip').textContent = 'Листайте вниз — работы поедут в сторону';
    } else {
      works.style.removeProperty('--works-h');
      $('#worksTip').textContent = 'Листайте в сторону';
    }
    onWorks();
  }
  function setProgress(p) {
    works.style.setProperty('--wp', p.toFixed(4));
    const idx = Math.min(WORKS.length, Math.max(1, Math.round(p * (WORKS.length - 1)) + 1));
    $('#worksNow').textContent = pad(idx);
  }
  function onWorks() {
    if (pinned) {
      const r = works.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, travel * SPEED)));
      gal.style.transform = `translate3d(${(-p * travel).toFixed(1)}px,0,0)`;
      cards.forEach(c => {
        const cr = c.getBoundingClientRect();
        const k = ((cr.left + cr.width / 2) / innerWidth - .5) * -8;
        c.style.setProperty('--px', k.toFixed(2));
      });
      setProgress(p);
    } else {
      const max = wView.scrollWidth - wView.clientWidth;
      setProgress(max > 0 ? wView.scrollLeft / max : 0);
    }
  }
  let wRaf = 0;
  const qWorks = () => { if (!wRaf) wRaf = requestAnimationFrame(() => { wRaf = 0; onWorks(); }); };
  addEventListener('scroll', qWorks, { passive: true });
  wView.addEventListener('scroll', qWorks, { passive: true });
  pinMQ.addEventListener('change', setupWorks);
  addEventListener('resize', setupWorks);
  addEventListener('load', setupWorks);
  setupWorks();

  /* ---------- reveal ---------- */
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    const els = document.querySelectorAll('.dish, .extra, .about__img, .about__text, .steps li, .section__head');
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach((el, i) => { el.classList.add('reveal'); el.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(el); });
  }

  /* ---------- products ---------- */
  const P = [
    { id: 'classic', name: 'Классический торт', price: 2700, unit: 'kg', cake: true },
    { id: 'bento', name: 'Бенто-торт', price: 2200, unit: 'bento', from: true, cake: true },
    { id: 'cake3d', name: '3D-торт', price: 3200, unit: 'kg', cake: true },
    { id: 'wedding', name: 'Свадебный торт', price: 3200, unit: 'kg', from: true, cake: true, minKg: 3 },
    { id: 'cupcakes', name: 'Капкейки', price: 250, unit: 'pc', from: true, minQty: 6 },
    { id: 'figures', name: 'Фигурки', price: 600, unit: 'pc', from: true },
    { id: 'cakeToGo', name: 'Cake to go', unit: 'pcAsk', minQty: 4 },
    { id: 'cheesecake', name: 'Чизкейк', unit: 'kgAsk', cake: true },
    { id: 'trifle', name: 'Трайфл', unit: 'pcAsk', minQty: 4 },
    { id: 'kartoshka', name: 'Пирожное «картошка»', unit: 'pcAsk', minQty: 6 },
    { id: 'lollipops', name: 'Леденцы', unit: 'pcAsk', minQty: 5 },
  ];
  const priceLabel = p => p.unit === 'bento' ? 'от 2 200 ₽ · 400 г – 1 кг' : p.unit === 'kg' ? `${p.from ? 'от ' : ''}${fmt(p.price)}/кг` : p.unit === 'pc' ? `${p.from ? 'от ' : ''}${fmt(p.price)}/шт` : 'Цена по запросу';

  /* ---------- rotating tray ---------- */
  const tray = $('#tray'), stage = $('#trayStage'), dots = $('#trayDots');
  const n = P.length, STEP = 0.62, SPAN = 2.25;
  const nodes = P.map((p, i) => {
    const d = document.createElement('div');
    d.className = 'tray__item'; d.id = 'opt-' + p.id;
    d.setAttribute('role', 'option');
    d.setAttribute('aria-label', `${p.name}, ${priceLabel(p)}`);
    d.innerHTML = `<img src="img/items/${p.id}.webp" alt="" width="640" height="640" draggable="false" ${i > 3 && i < n - 3 ? 'loading="lazy"' : ''}>`;
    d.addEventListener('click', () => { if (!moved) go(nearest(i)); });
    stage.appendChild(d);
    dots.appendChild(document.createElement('i'));
    return d;
  });
  let pos = 0, target = 0, active = -1, raf = 0, last = 0;
  let sw = 0, sh = 0, isz = 0;
  const wrapD = d => { d = ((d % n) + n) % n; return d > n / 2 ? d - n : d; };
  const nearest = i => pos + wrapD(i - pos);
  const measure = () => { sw = tray.clientWidth; sh = tray.clientHeight; isz = nodes[0].offsetWidth; };

  function render() {
    const Rx = Math.min(sw * .44, 520), Ry = sh * .16;
    for (let i = 0; i < n; i++) {
      const d = wrapD(i - pos), th = d * STEP, el = nodes[i];
      const a = Math.abs(th);
      if (a > SPAN) { el.style.visibility = 'hidden'; continue; }
      el.style.visibility = 'visible';
      const x = Math.sin(th) * Rx;
      const y = sh - isz * 1.0 - (1 - Math.cos(th)) * Ry;
      const s = .34 + .66 * Math.exp(-((th / .52) ** 2));
      const f = Math.exp(-((th / .9) ** 2));
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
      el.style.opacity = Math.min(1, (SPAN - a) * 1.4).toFixed(3);
      el.style.zIndex = String(Math.round(Math.cos(th) * 100) + 100);
      el.style.filter = `brightness(${(.5 + .5 * f).toFixed(3)}) saturate(${(.7 + .3 * f).toFixed(3)})`;
    }
    const idx = ((Math.round(pos) % n) + n) % n;
    if (idx !== active) setActive(idx);
  }
  function tick(ts) {
    const dt = last ? Math.min((ts - last) / 1000, .05) : .016; last = ts;
    if (!dragging) {
      const diff = target - pos;
      pos += diff * Math.min(1, dt * 9);
      if (Math.abs(diff) < .0008) pos = target;
    }
    render();
    if (dragging || pos !== target) raf = requestAnimationFrame(tick); else { raf = 0; last = 0; }
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  function go(t) { target = t; kick(); }

  // drag
  let dragging = false, moved = false, sx = 0, sp = 0, vx = 0, lx = 0, lt = 0;
  tray.addEventListener('pointerdown', e => {
    if (e.target.closest('.tray__nav')) return;
    dragging = true; moved = false; sx = lx = e.clientX; sp = pos; vx = 0; lt = performance.now();
    tray.classList.add('is-drag');
    tray.setPointerCapture(e.pointerId); kick();
  });
  tray.addEventListener('pointermove', e => {
    if (!dragging) return;
    const ppi = Math.max(120, Math.min(sw * .44, 520) * .6);
    const dx = e.clientX - sx;
    if (Math.abs(dx) > 5) moved = true;
    pos = sp - dx / ppi;
    const now = performance.now();
    vx = (e.clientX - lx) / Math.max(1, now - lt) * 0.6 + vx * 0.4; lx = e.clientX; lt = now;
  });
  const end = e => {
    if (!dragging) return;
    dragging = false; tray.classList.remove('is-drag');
    const ppi = Math.max(120, Math.min(sw * .44, 520) * .6);
    target = Math.round(pos - Math.max(-3, Math.min(3, (vx * 180) / ppi)));
    kick();
    setTimeout(() => { moved = false; }, 0);
  };
  tray.addEventListener('pointerup', end);
  tray.addEventListener('pointercancel', end);
  tray.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(Math.round(target) + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(Math.round(target) - 1); }
  });
  $('#trayPrev').addEventListener('click', () => go(Math.round(target) - 1));
  $('#trayNext').addEventListener('click', () => go(Math.round(target) + 1));
  let wheelLock = 0;
  tray.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) < Math.abs(e.deltaY) || Math.abs(e.deltaX) < 8) return;
    e.preventDefault();
    const now = Date.now(); if (now - wheelLock < 260) return; wheelLock = now;
    go(Math.round(target) + (e.deltaX > 0 ? 1 : -1));
  }, { passive: false });

  /* ---------- form ---------- */
  const form = $('#orderForm');
  const weight = $('#weight'), qty = $('#qty');
  const wF = $('#weightField'), qF = $('#qtyField'), bF = $('#bentoField');

  function setActive(i) {
    active = i;
    const p = P[i];
    nodes.forEach((el, j) => { el.classList.toggle('is-active', j === i); el.setAttribute('aria-selected', j === i); });
    [...dots.children].forEach((d, j) => d.classList.toggle('on', j === i));
    tray.setAttribute('aria-activedescendant', nodes[i].id);
    $('#trayName').textContent = p.name;
    $('#trayPrice').textContent = priceLabel(p);
    $('#productInput').value = p.name;
    const isKg = p.unit === 'kg' || p.unit === 'kgAsk';
    const isBento = p.unit === 'bento';
    wF.hidden = !isKg; qF.hidden = isKg || isBento; bF.hidden = !isBento;
    weight.max = p.id === 'wedding' ? 12 : 6;
    if (isKg && p.minKg && +weight.value < p.minKg) weight.value = p.minKg;
    if (!isKg && !isBento) { const m = p.minQty || 1; qty.min = 1; if (+qty.value < m || qty.dataset.for !== p.id) qty.value = m; qty.dataset.for = p.id; }
    calc();
  }

  function calc() {
    const p = P[active]; if (!p) return;
    const w = +weight.value;
    weight.style.setProperty('--p', ((w - weight.min) / (weight.max - weight.min) * 100) + '%');
    $('#weightOut').textContent = (w % 1 ? w.toFixed(1).replace('.', ',') : w) + ' кг';
    $('#guests').textContent = `${Math.round(w / .2)}–${Math.round(w / .15)}`;
    const q = Math.max(1, +qty.value || 1);
    let sum = null;
    if (p.unit === 'kg') sum = p.price * w;
    if (p.unit === 'pc') sum = p.price * q;
    if (p.unit === 'bento') sum = +form.querySelector('input[name=bentoW]:checked').dataset.price;
    $('#estimate').textContent = sum === null ? 'рассчитаем' : 'от ' + fmt(Math.round(sum));
  }
  weight.addEventListener('input', calc);
  qty.addEventListener('input', calc);
  form.querySelectorAll('input[name=bentoW]').forEach(r => r.addEventListener('change', calc));
  qF.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => { qty.value = Math.max(1, (+qty.value || 1) + +b.dataset.step); calc(); }));
  const addr = $('#addr'), PICKUP = 'г. Москва, метро Селигерская';
  let typedAddr = '';
  function syncDelivery() {
    const pick = form.delivery.value === 'Самовывоз';
    if (pick && !addr.readOnly) typedAddr = addr.value;
    $('#addrLabel').textContent = pick ? 'Адрес самовывоза' : 'Адрес доставки';
    addr.readOnly = pick;
    addr.value = pick ? PICKUP : typedAddr;
    addr.placeholder = pick ? '' : 'Город, улица, дом';
    $('#addrHint').hidden = !pick;
  }
  form.querySelectorAll('input[name=delivery]').forEach(r => r.addEventListener('change', syncDelivery));

  /* reference images */
  const refInput = $('#refInput'), refList = $('#refList'), refDrop = $('#refDrop');
  let refs = [];
  function addFiles(list) {
    [...list].filter(f => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name)).forEach(f => { if (refs.length < 5) refs.push({ f, url: URL.createObjectURL(f) }); });
    drawRefs();
  }
  function drawRefs() {
    refList.innerHTML = '';
    refs.forEach((r, i) => {
      const li = document.createElement('li');
      li.innerHTML = `<img src="${r.url}" alt="Референс ${i + 1}"><button type="button" aria-label="Удалить референс ${i + 1}">×</button>`;
      li.querySelector('button').addEventListener('click', () => { URL.revokeObjectURL(r.url); refs.splice(i, 1); drawRefs(); });
      refList.appendChild(li);
    });
    refDrop.hidden = refs.length >= 5;
  }
  refInput.addEventListener('change', () => { addFiles(refInput.files); refInput.value = ''; });
  ['dragenter', 'dragover'].forEach(t => refDrop.addEventListener(t, e => { e.preventDefault(); refDrop.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach(t => refDrop.addEventListener(t, () => refDrop.classList.remove('is-over')));
  refDrop.addEventListener('drop', e => { e.preventDefault(); addFiles(e.dataTransfer.files); });

  const date = $('#date');
  const today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  date.min = today.toISOString().slice(0, 10);

  // contact: phone number or Telegram username / t.me link
  const phoneIn = $('#phone');
  function parseContact(v) {
    v = v.trim();
    if (!v) return { ok: false, msg: 'Укажите телефон или ник в Telegram' };
    const digits = v.replace(/\D/g, '');
    if (/^[+\d\s().\-]+$/.test(v)) {
      return digits.length >= 10 && digits.length <= 15 ? { ok: true, text: v } : { ok: false, msg: 'В номере не хватает цифр — например, +7 900 000-00-00' };
    }
    const m = v.match(/^(?:https?:\/\/)?(?:www\.)?(?:t\.me\/|telegram\.me\/)?@?([A-Za-z0-9_]+)\/?$/);
    if (!m) return { ok: false, msg: /[А-Яа-яЁё]/.test(v) ? 'Ник в Telegram пишется латиницей, например @sweet_joys' : 'Ник может содержать только латиницу, цифры и _' };
    const u = m[1];
    if (!/^[A-Za-z]/.test(u)) return { ok: false, msg: 'Ник в Telegram начинается с буквы' };
    if (u.length < 4 || u.length > 32) return { ok: false, msg: 'Ник в Telegram — от 4 до 32 символов' };
    return { ok: true, text: '@' + u + ' (Telegram)' };
  }
  function checkPhone(show) {
    const r = parseContact(phoneIn.value);
    $('#phoneErr').textContent = r.msg || '';
    if (show) phoneIn.closest('.field').classList.toggle('is-invalid', !r.ok);
    phoneIn.setAttribute('aria-invalid', String(!r.ok && show));
    return r;
  }
  phoneIn.addEventListener('input', () => { if (phoneIn.closest('.field').classList.contains('is-invalid')) checkPhone(true); });
  phoneIn.addEventListener('blur', () => { if (phoneIn.value.trim()) checkPhone(true); });
  function validate() {
    const r = checkPhone(true);
    if (!r.ok) phoneIn.focus();
    return r.ok;
  }

  let lastText = '';
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!validate()) return;
    const p = P[active];
    const isKg = p.unit === 'kg' || p.unit === 'kgAsk';
    const d = date.value ? new Date(date.value + 'T12:00') : null;
    const contact = parseContact(phoneIn.value).text, who = $('#name').value.trim();
    const amount = p.unit === 'bento' ? form.querySelector('input[name=bentoW]:checked').value : isKg ? weight.value.replace('.', ',') + ' кг' : qty.value + ' шт.';
    const lines = [
      'Здравствуйте! Хочу заказать:',
      `• ${p.name} — ${amount}`,
      d ? `• Дата: ${d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}` : null,
      `• Получение: ${form.delivery.value}${addr.value.trim() ? ', ' + addr.value.trim() : ''}`,
      refs.length ? `• Референсы: ${refs.length} фото` : null,
      $('#wish').value.trim() ? `• Идея: ${$('#wish').value.trim()}` : null,
      `• Ориентировочно: ${$('#estimate').textContent}`,
      '',
      who ? `${who}, ${contact}` : contact,
    ].filter(l => l !== null);
    lastText = lines.join('\n');
    $('#summary').textContent = lastText;
    $('#waLink').href = 'https://wa.me/79057987985?text=' + encodeURIComponent(lastText);
    $('#copied').hidden = true;
    const files = refs.map(r => r.f);
    const canFiles = files.length && navigator.canShare && navigator.canShare({ files });
    $('#shareBtn').hidden = !canFiles;
    $('#modalRefs').hidden = !files.length;
    $('#modalRefs').textContent = canFiles
      ? `Кнопка «Отправить с фото» передаст заявку вместе с ${files.length} референс(ами) в WhatsApp или Telegram.`
      : `Не забудьте приложить ${files.length === 1 ? 'фото-референс' : 'фото-референсы (' + files.length + ')'} в чат после отправки текста.`;
    $('#doneModal').hidden = false;
    $('#doneModal [data-close]').focus();
  });
  $('#shareBtn').addEventListener('click', async () => {
    try { await navigator.share({ files: refs.map(r => r.f), text: lastText, title: 'Заявка Your Sweet Joys' }); } catch {}
  });
  $('#tgBtn').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(lastText); }
    catch { const t = document.createElement('textarea'); t.value = lastText; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch {} t.remove(); }
    $('#copied').hidden = false;
    window.open('https://t.me/yoursweetjoys', '_blank', 'noopener');
  });

  /* ---------- menu cards -> order form ---------- */
  let hinted = false;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function pickFromMenu(id) {
    const i = P.findIndex(p => p.id === id); if (i < 0) return;
    hinted = true;
    const r = tray.getBoundingClientRect();
    const hh = header.offsetHeight;
    const y = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight,
      scrollY + r.top - hh - Math.max(16, (innerHeight - hh - r.height - 130) / 2)));
    if (reduce) { scrollTo(0, y); pos = target = nearest(i); render(); return; }
    scrollTo({ top: y, behavior: 'smooth' });
    // wait for the scroll to settle, then turn the tray
    let lastY = -1, still = 0; const t0 = performance.now();
    (function wait() {
      const cy = scrollY;
      still = Math.abs(cy - lastY) < 1 ? still + 1 : 0; lastY = cy;
      if ((still >= 6 && Math.abs(cy - y) < 4) || still >= 20 || performance.now() - t0 > 4000) {
        setTimeout(() => { measure(); go(nearest(i)); }, 120);
        return;
      }
      requestAnimationFrame(wait);
    })();
  }
  document.querySelectorAll('.dish[data-product]').forEach(card => {
    const nm = card.querySelector('h3').textContent;
    card.setAttribute('aria-label', `${nm} — выбрать в форме заказа`);
    card.addEventListener('click', () => pickFromMenu(card.dataset.product));
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickFromMenu(card.dataset.product); } });
  });

  /* ---------- init ---------- */
  measure(); render();
  addEventListener('resize', () => { measure(); render(); });
  // gentle hint spin when the tray first scrolls into view
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); if (!hinted) { pos = -1.2; go(0); } } }, { threshold: .5 });
    io.observe(tray);
  }
})();
