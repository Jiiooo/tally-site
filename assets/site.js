/* Tally site demos. The parser (js/tally-parser.js) is the app's own; everything a demo shows as
   "read" comes from tallyEmail() and tallyQuick(). Motion here answers the visitor, so it runs
   whatever the reduced-motion setting says. Nothing is stored and nothing is sent. */
(() => {
  const EN = document.documentElement.lang === 'en';
  const t = (id, en) => (EN ? en : id);
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const OUT = 'cubic-bezier(.22,1,.36,1)';

  const rupiah = v => 'Rp ' + v.toLocaleString('id-ID', Number.isInteger(v) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const MONTHS = EN ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    : ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const ordinal = n => n + ([, 'st', 'nd', 'rd'][n % 100 >> 3 ^ 1 && n % 10] || 'th');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  /* ------------------------------------------------------------ the count */
  let count = 0, typedTotal = 0;
  function record(typed) {
    count++;
    typedTotal += typed;
    for (const mark of $$('[data-counter] .tm, .tm.big')) {
      $$('.stroke', mark).forEach((s, i) => s.classList.toggle('on', i < count || (mark.classList.contains('big') && s.classList.contains('on'))));
    }
    const logo = $('[data-counter]');
    logo.classList.remove('bump'); void logo.offsetWidth; logo.classList.add('bump');
    let say = t(`${count} dari 5 pengeluaran tercatat.`, `${count} of 5 records made.`);
    if (count >= 5) {
      const kali = typedTotal === 0 ? t('Kamu tidak mengetik apa pun.', 'You typed nothing at all.')
        : t(`Yang kamu ketik cuma ${typedTotal} huruf.`, `All you typed was ${typedTotal} characters.`);
      say = t(`${count} pengeluaran tercatat. `, `${count} records made. `) + kali;
      for (const box of $$('[data-five]')) { box.hidden = false; $('[data-five-text]', box).textContent = say; }
      $('[data-last-dl]').hidden = false;
    }
    $('#count-live').textContent = say;
    $('[data-close-text]').textContent = say;
  }

  /* ------------------------------------------------------------ the shared list */
  const CATS = {
    food: [t('Makan & Minum', 'Food & Drinks'), '#e7a368'], transport: [t('Transportasi', 'Transport'), '#8fc1e3'],
    shopping: [t('Belanja', 'Shopping'), '#c9a0dc'], bills: [t('Tagihan & Pulsa', 'Bills & Phone Credit'), '#9cc977'],
    other: [t('Lainnya', 'Other'), '#c6cad1'], income: [t('Uang masuk', 'Money in'), '#c8f560'],
  };
  const ICONS = {
    food: 'M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 2-3 8 0 10', transport: 'M5 17v2m14-2v2M4 12l2-6h12l2 6v5H4zM4 12h16',
    shopping: 'M5 8h14l-1 13H6zM9 10V6a3 3 0 0 1 6 0v4', bills: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
    other: 'M5 12h.1M12 12h.1M19 12h.1', income: 'M12 4v16M6 14l6 6 6-6',
  };
  const icon = d => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    path.setAttribute('d', d);
    svg.append(path);
    return svg;
  };
  // the app files a new record by words in the name; these are the few the samples need
  const category = name => {
    const n = ' ' + (name || '').toUpperCase() + ' ';
    const has = words => words.some(w => new RegExp(`[^A-Z]${w}[^A-Z]`).test(n));
    if (has(['KOPI', 'COFFEE'])) return 'food';
    if (has(['TELKOMSEL', 'PULSA', 'PLN'])) return 'bills';
    if (has(['TOKO', 'SHOPEE'])) return 'shopping';
    if (has(['GOJEK', 'GRAB', 'PARKIR'])) return 'transport';
    return 'other';
  };
  function addRow({ name, sub, amount, income, cat, delay = 0 }) {
    let first;
    for (const ledger of $$('[data-ledger]')) {
      const li = el('li', 'new');
      li.style.setProperty('--d', delay + 's');
      const av = el('span', 'av');
      av.append(icon(ICONS[cat]));
      av.style.setProperty('--c', CATS[cat][1]);
      av.setAttribute('aria-hidden', 'true');
      li.append(av, el('span', 'nm', name), el('span', 'am' + (income ? ' in' : ''), (income ? '+ ' : '') + rupiah(amount)),
        el('span', 'sub', `${CATS[cat][0]} · ${sub}`));
      $('.ledger__list', ledger).prepend(li);
      $('.ledger__empty', ledger).hidden = true;
      first ||= li;
    }
    const last = $('[data-last]');
    last.textContent = t('Terakhir dicatat: ', 'Last recorded: ') + `${name}, ${income ? '+ ' : ''}${rupiah(amount)} · ${CATS[cat][0]}`;
    last.parentElement.classList.remove('new'); void last.offsetWidth; last.parentElement.classList.add('new');
    return first;
  }

  /* ------------------------------------------------------------ reading an email */
  const BANK = { mandiri: 'Mandiri', bni: 'BNI', blu: 'blu', jago: 'Jago' };
  const KIND = { qris: 'QRIS', card: t('Kartu', 'Card'), topup: 'Top-up', transfer: 'Transfer', bifast: 'BI-FAST' };
  const ACCOUNT = ['kamu', 'contoh.example'].join('@');
  const read = new Set();
  const readBtn = $('[data-read]');
  const verdict = $('[data-verdict]');
  let open = $('.mail');

  function mailText(mail) { return $$('.mail__body .ln', mail).map(l => l.textContent).join('\n'); }

  function show(key) {
    for (const b of $$('[data-mail]')) b.setAttribute('aria-pressed', String(b.dataset.mail === key));
    for (const m of $$('.mail')) m.classList.toggle('is-open', m.dataset.key === key);
    open = $(`#mail-${key}`);
    verdict.textContent = ''; verdict.className = 'verdict';
    $('.stamp')?.remove();
    const done = read.has(key);
    readBtn.disabled = done;
    readBtn.textContent = done ? t('Sudah tercatat', 'Already recorded') : t('Baca dengan Tally', 'Read with Tally');
  }

  // wrap the first place a string stands in the message in <mark>
  function highlight(mail, needle, delay) {
    for (const line of $$('.mail__body .ln', mail)) {
      const node = [...line.childNodes].find(n => n.nodeType === 3 && n.textContent.includes(needle));
      if (!node) continue;
      const rest = node.splitText(node.textContent.indexOf(needle));
      rest.splitText(needle.length);
      const m = el('mark', '', needle);
      m.style.setProperty('--d', delay + 's');
      rest.replaceWith(m);
      return m;
    }
    return null;
  }

  // the words the parser used, found again from its own answer
  function usedWords(mail, r) {
    const body = mailText(mail);
    const at = new Date(Date.parse(r.at) + 7 * 3600e3);
    const two = n => String(n).padStart(2, '0');
    const money = r.amount.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const short = r.amount.toLocaleString('id-ID');
    const amount = [`Rp ${money}`, `Rp${money}`, `Rp ${short}`, `Rp${short}`].find(s => body.includes(s));
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const date = `${at.getUTCDate()} ${months[at.getUTCMonth()]} ${at.getUTCFullYear()}`;
    const clock = `${two(at.getUTCHours())}:${two(at.getUTCMinutes())}:${two(at.getUTCSeconds())}`;
    return [amount, r.merchant, date, clock].filter(s => s && body.includes(s));
  }

  function fly(from, to, delay) {
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    const ghost = el('span', 'fly', from.textContent);
    ghost.setAttribute('aria-hidden', 'true');
    document.body.append(ghost);
    ghost.style.left = a.left + 'px';
    ghost.style.top = a.top + 'px';
    ghost.animate([
      { transform: 'none', opacity: 0 },
      { transform: 'none', opacity: 1, offset: .05 },
      { transform: `translate(${b.left - a.left}px, ${b.top - a.top}px)`, opacity: 1, offset: .85 },
      { transform: `translate(${b.left - a.left}px, ${b.top - a.top}px)`, opacity: 0 },
    ], { duration: 750, delay: delay * 1000, easing: OUT, fill: 'both' }).onfinish = () => ghost.remove();
  }

  function readMail() {
    const key = open.dataset.key, dom = open.dataset.domain;
    const result = JSON.parse(window.tallyEmail(JSON.stringify({
      sender: open.dataset.sender,
      subject: $('.mail__subject', open).textContent,
      body: mailText(open),
      authResults: `mx.google.com; dkim=pass header.i=@${dom} header.s=x; dmarc=pass header.from=${dom}`,
      to: ACCOUNT,
      account: ACCOUNT,
    })));
    open.dataset.result = JSON.stringify(result);
    verdict.textContent = '';
    if (result.status !== 'parsed') {
      verdict.className = 'verdict is-bad';
      const spoof = result.reason === 'pengirim tidak terverifikasi';
      verdict.append(
        el('strong', '', t('Ditolak, tidak dicatat.', 'Refused, nothing recorded.')),
        el('span', '', spoof
          ? t(`Pengirimnya tidak bisa dibuktikan. Alamatnya mirip bank, tetapi tanda tangan emailnya milik ${dom}.`,
            `The sender could not be verified. The address looks like the bank’s, but the email is signed by ${dom}.`)
          : t('Email ini tidak bisa dibaca dengan pasti.', 'This email could not be read with confidence.')));
      open.append(el('span', 'stamp', t('Ditolak', 'Refused')));
      nearest(verdict);
      verdict.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 320 });
      return;
    }
    read.add(key);
    open.classList.add('is-read');
    readBtn.disabled = true;
    readBtn.textContent = t('Sudah tercatat', 'Already recorded');
    const marks = usedWords(open, result).map((w, i) => highlight(open, w, i * .12)).filter(Boolean);
    const at = new Date(Date.parse(result.at) + 7 * 3600e3);
    const two = n => String(n).padStart(2, '0');
    const when = `${at.getUTCDate()} ${MONTHS[at.getUTCMonth()]} ${two(at.getUTCHours())}:${two(at.getUTCMinutes())} WIB`;
    const arrive = .9;
    const row = addRow({
      name: result.merchant, amount: result.amount, cat: category(result.merchant), delay: arrive + .45,
      sub: `${KIND[result.type] || result.type} · ${BANK[result.bank] || result.bank} · ${when}`,
    });
    // on a phone the list sits below the button: fly toward it, it lands where the list is
    marks.slice(0, 2).forEach((m, i) => fly(m, $(i ? '.nm' : '.am', row), arrive + i * .08));
    verdict.append(el('strong', '', t('Tercatat.', 'Recorded.')),
      el('span', '', `${result.merchant}, ${rupiah(result.amount)}, ${when}. ${CATS[category(result.merchant)][0]}.`));
    record(0);
    nearest(verdict);
  }
  // on a phone the answer must be on screen without scrolling by hand
  const nearest = node => { if (innerWidth < 640) node.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };

  /* ------------------------------------------------------------ one line */
  const SOURCE = { mandiri: 'Mandiri', bni: 'BNI', blu: 'blu', jago: 'Jago', gopay: 'GoPay', ovo: 'OVO', dana: 'DANA', shopeepay: 'ShopeePay' };
  // the app's card colours, for the source word inside the sentence
  const TINT = { mandiri: ['#2456e0', '#fff'], bni: ['#ff7a45', '#1f0b02'], blu: ['#23262c', '#fff'], jago: ['#f2b705', '#1a1404'],
    gopay: ['#0a6e55', '#fff'], ovo: ['#5b34a8', '#fff'], dana: ['#08688f', '#fff'], shopeepay: ['#b4205a', '#fff'] };
  const form = $('[data-quick]');
  const line = $('.line'), mirror = $('.line__mirror span');
  let typed = false, auto = 0, autoFilled = false;
  const parse = () => JSON.parse(window.tallyQuick(form.q.value, EN));
  function hint(r) {
    if (!form.q.value.trim()) return t('Ketik di atas, atau pakai salah satu contoh.', 'Type above, or use one of the examples.');
    if (r.amount == null) return t('Nominalnya belum terbaca. Tulis seperti 20rb, 2 juta, atau 5jt.', 'No amount yet. Write it like 20k, 2 million or 5m.');
    if (!r.name) return t('Tambahkan namanya juga, misalnya “kopi”.', 'Add what it was for, for example “coffee”.');
    const src = r.source == null ? '' : `, ${SOURCE[r.source] || r.source}`;
    return t(`Terbaca: ${r.name}, ${rupiah(r.amount)}${src}${r.income ? ', uang masuk' : ''}.`, `Read as ${r.name}, ${rupiah(r.amount)}${src}${r.income ? ', money in' : ''}.`);
  }

  // colour the parts of the sentence the parser's answer came from
  function paint(r) {
    const text = form.q.value, spans = [];
    const take = (re, cls, label) => {
      for (const m of text.matchAll(re)) {
        const a = m.index, b = a + m[0].length;
        if (b > a && !spans.some(s => a < s.b && b > s.a)) { spans.push({ a, b, cls, label }); return true; }
      }
      return false;
    };
    const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (r.source != null) take(new RegExp(`\\b${esc(r.source)}\\b`, 'gi'), 's-source', t('Sumber', 'Source'));
    if (r.amount != null) {
      const n = '(?:rp\\.?\\s*)?\\d[\\d.,]*(?:\\s*(?:ribu|rb|k|juta|jt|million|thousand|hundred|ratus|m)\\b)?';
      take(new RegExp(`${n}(?:\\s+${n})*`, 'gi'), 's-amount', t('Nominal', 'Amount'));
    }
    if (r.name) {
      if (!take(new RegExp(esc(r.name), 'gi'), 's-name', t('Nama', 'Name')))
        for (const word of r.name.split(/\s+/)) take(new RegExp(esc(word), 'gi'), 's-name', t('Nama', 'Name'));
    }
    spans.sort((x, y) => x.a - y.a);
    mirror.textContent = '';
    let at = 0;
    for (const s of spans) {
      const part = el('b', s.cls, text.slice(s.a, s.b));
      part.dataset.l = s.label;
      if (s.cls === 's-source' && TINT[r.source]) { part.style.setProperty('--c', TINT[r.source][0]); part.style.setProperty('--ci', TINT[r.source][1]); }
      mirror.append(text.slice(at, s.a), part);
      at = s.b;
    }
    mirror.append(text.slice(at));
  }

  // one line at any width: the type shrinks before the sentence would run off
  function fit() {
    const base = Math.max(32, Math.min(84, innerWidth * .06));
    line.style.setProperty('--fs', base + 'px');
    const w = mirror.offsetWidth, room = line.clientWidth - 8;
    if (w > room) line.style.setProperty('--fs', Math.max(20, base * room / w) + 'px');
    scrollMirror();
  }
  function scrollMirror() { mirror.style.transform = `translateX(${-form.q.scrollLeft}px)`; }
  function preview() {
    const r = parse();
    paint(r);
    fit();
    const h = $('#q-hint');
    if (h.textContent !== hint(r)) h.textContent = hint(r);
    return r;
  }
  const stopAuto = () => { clearInterval(auto); auto = -1; };
  form.q.addEventListener('input', () => { stopAuto(); autoFilled = false; typed = true; preview(); });
  form.q.addEventListener('focus', () => { stopAuto(); if (autoFilled) { autoFilled = false; form.q.value = ''; preview(); } });
  form.addEventListener('pointerdown', stopAuto);
  for (const type of ['scroll', 'keyup', 'click']) form.q.addEventListener(type, scrollMirror);
  addEventListener('resize', fit);
  form.addEventListener('submit', e => {
    e.preventDefault();
    stopAuto();
    const r = preview();
    if (r.amount == null || r.amount <= 0) {
      form.q.setAttribute('aria-invalid', 'true');
      form.q.focus();
      line.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 320 });
      return;
    }
    form.q.removeAttribute('aria-invalid');
    const name = r.name || t('Tanpa nama', 'No name');
    addRow({
      name, amount: r.amount, income: r.income, cat: r.income ? 'income' : category(name),
      sub: `${r.source ? SOURCE[r.source] || r.source : t('Tunai atau lainnya', 'Cash or other')} · ${t('ditulis sendiri', 'typed by you')}`,
    });
    record(typed ? form.q.value.length : 0);
    form.q.value = '';
    typed = autoFilled = false;
    preview();
    $('#q-hint').textContent = t(`Tercatat: ${name}, ${rupiah(r.amount)}.`, `Recorded: ${name}, ${rupiah(r.amount)}.`);
  });
  for (const b of $$('[data-example]')) {
    b.addEventListener('click', () => { stopAuto(); form.q.value = b.textContent; typed = autoFilled = false; preview(); });
  }
  // the first time the line is seen empty, one example types itself; any touch stops it
  new IntersectionObserver((seen, obs) => {
    if (!seen[0].isIntersecting) return;
    obs.disconnect();
    if (auto || form.q.value) return;
    const sample = $('[data-example]').textContent;
    let n = 0;
    autoFilled = true;
    auto = setInterval(() => {
      form.q.value = sample.slice(0, ++n);
      preview();
      if (n >= sample.length) stopAuto();
    }, 90);
  }, { threshold: 1 }).observe(line);
  document.fonts.ready.then(fit);

  /* the parser is deferred before this script, so it is here */
  for (const b of $$('[data-mail]')) b.addEventListener('click', () => { show(b.dataset.mail); nearest(readBtn); });
  readBtn.addEventListener('click', readMail);
  show('mandiri');

  /* ------------------------------------------------------------ the card stack */
  const CARDS = [
    { name: t('Semua', 'All'), count: 21 },
    { name: 'Mandiri', count: 12 },
    { name: 'BNI', count: 6 },
    { name: 'blu', count: 3 },
  ];
  const M = [20000, 47000, 0, 85000, 23000, 0, 15000, 147000, 45000, 0, 228000, 34000, 118000, 47000, 63000];
  const B = [0, 18000, 12000, 0, 37000, 25000, 0, 0, 0, 37000, 21000, 0, 299000, 0, 22000];
  const U = [0, 0, 0, 54000, 0, 0, 0, 0, 16000, 0, 0, 86500, 0, 0, 0];
  [M.map((v, i) => v + B[i] + U[i]), M, B, U].forEach((d, i) => { CARDS[i].days = d; CARDS[i].total = d.reduce((a, b) => a + b, 0); });

  const stack = $('.stack');
  const cards = $$('.bcard', stack);
  const chips = $$('[data-card]');
  let index = 0, pos = 0, vel = 0, frame = 0;

  const width = () => stack.clientWidth;
  // the hero phone is zoomed on a desktop: pointer distances are in screen pixels
  const onScreen = () => stack.getBoundingClientRect().width;
  function place() {
    cards.forEach((c, i) => {
      const d = i - pos, behind = Math.max(0, d), gone = Math.min(0, d);
      c.style.visibility = d > -.98 && d < 2.5 ? 'visible' : 'hidden';
      const x = d < 0 ? d * (width() + 48) : behind * 14;
      c.style.transform = `translateX(${x}px) rotate(${gone * .1}rad) scale(${1 - behind * .07})`;
    });
  }
  function spring() {
    cancelAnimationFrame(frame);
    let last = performance.now();
    const k = 320, c = 2 * .78 * Math.sqrt(k);
    const step = now => {
      let dt = Math.min(.032, (now - last) / 1000);
      last = now;
      vel += (-k * (pos - index) - c * vel) * dt;
      pos += vel * dt;
      if (Math.abs(pos - index) < .001 && Math.abs(vel) < .01) { pos = index; vel = 0; place(); return; }
      place();
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  function countUp(node, to) {
    const from = +node.dataset.v || 0, start = performance.now();
    node.dataset.v = to;
    const step = now => {
      if (+node.dataset.v !== to) return;
      const p = Math.min(1, (now - start) / 900);
      const e = p === 1 ? 1 : 1 - 2 ** (-10 * p);
      node.textContent = rupiah(p === 1 ? to : Math.round(from + (to - from) * e));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function fill(i) {
    const card = CARDS[i];
    cards.forEach((c, j) => {
      c.toggleAttribute('aria-hidden', j !== i);
      if (j !== i) return;
      const body = $('.bcard__body', c);
      if (!body.firstElementChild) {
        body.append(el('span', 'bcard__label', t('Total pengeluaran', 'Total spending')), el('strong', 'bcard__total', rupiah(0)),
          el('span', 'bcard__count'));
      }
      $('.bcard__count', body).textContent = `${card.count} ${t('transaksi', 'transactions')}`;
      countUp($('.bcard__total', body), card.total);
    });
    const max = Math.max(...card.days), peak = card.days.indexOf(max);
    $('.app-sum').textContent = t(`Tertinggi ${rupiah(max)} pada tanggal ${peak + 1}.`, `Highest was ${rupiah(max)} on the ${ordinal(peak + 1)}.`);
    const bars = $('.bars');
    bars.classList.remove('grow');
    $$('i', bars).forEach((bar, d) => bar.style.setProperty('--v', d < 15 ? (card.days[d] / max).toFixed(3) : 0));
    void bars.offsetWidth;
    bars.classList.add('grow');
  }

  function go(i) {
    const next = Math.max(0, Math.min(CARDS.length - 1, i));
    const changed = next !== index;
    index = next;
    spring();
    if (!changed) return;
    chips.forEach((c, j) => c.setAttribute('aria-pressed', String(j === index)));
    fill(index);
    $('[data-card-status]').textContent = `${CARDS[index].name}: ${rupiah(CARDS[index].total)}, ${CARDS[index].count} ${t('transaksi', 'transactions')}`;
  }

  let drag = null;
  stack.addEventListener('pointerdown', e => {
    if (e.button) return;
    cancelAnimationFrame(frame);
    drag = { x: e.clientX, y: e.clientY, from: pos, start: index, lastX: e.clientX, lastT: e.timeStamp, v: 0, live: false };
  });
  stack.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.live) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
      drag.live = true;
      stack.setPointerCapture(e.pointerId);
    }
    let p = drag.from - dx / onScreen();
    if (p < 0) p *= .3;
    if (p > CARDS.length - 1) p = CARDS.length - 1 + (p - CARDS.length + 1) * .3;
    const dt = (e.timeStamp - drag.lastT) / 1000;
    if (dt > 0) drag.v = -(e.clientX - drag.lastX) / onScreen() / dt;
    drag.lastX = e.clientX; drag.lastT = e.timeStamp;
    pos = p;
    place();
  });
  const release = e => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (!d.live) return spring();
    vel = e.type === 'pointercancel' || e.timeStamp - d.lastT > 80 ? 0 : Math.max(-8, Math.min(8, d.v));
    go(Math.max(d.start - 1, Math.min(d.start + 1, Math.round(pos + vel * .18))));
  };
  stack.addEventListener('pointerup', release);
  stack.addEventListener('pointercancel', release);
  stack.addEventListener('keydown', e => {
    const to = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: CARDS.length - 1 }[e.key];
    if (to == null) return;
    e.preventDefault();
    go(to);
  });
  chips.forEach((c, i) => c.addEventListener('click', () => go(i)));
  $('.bcard__total', stack).dataset.v = CARDS[0].total;
  place();
  let touched = false;
  for (const type of ['pointerdown', 'keydown']) stack.parentElement.addEventListener(type, () => { touched = true; });
  setTimeout(() => {
    if (touched) return;
    const start = performance.now();
    const step = now => {
      if (touched) return;
      const p = Math.min(1, (now - start) / 900);
      pos = .2 * Math.sin(Math.PI * p);
      place();
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }, 1100);

  /* ------------------------------------------------------------ budget */
  const budget = $('[data-budget]');
  const limit = $('#limit'), comb = $('.comb'), strokes = $$('i', comb);
  const SPENT = 521000;
  let day = 15;
  function plan() {
    const max = +limit.value, left = max - SPENT, days = 31 - day + 1;
    const state = left < 0 ? 'over' : SPENT / max >= .8 ? 'nearly' : 'normal';
    budget.dataset.state = state;
    const perDay = Math.max(0, Math.floor(Math.floor(left / days) / 1000) * 1000);
    $('[data-b="big"]').textContent = rupiah(state === 'over' ? -left : perDay);
    $('[data-b="unit"]').textContent = state === 'over' ? t('lewat dari batas', 'over the limit') : t('per hari', 'per day');
    $('[data-b="of"]').textContent = `${t('dari', 'of')} ${rupiah(max)}`;
    $('[data-b="limit"]').textContent = rupiah(max);
    limit.setAttribute('aria-valuetext', rupiah(max));
    $('[data-b="day"]').textContent = t(`Hari ini ${day} Des`, `Today ${day} Dec`);
    comb.setAttribute('aria-valuenow', day);
    comb.setAttribute('aria-valuetext', t(`${day} Desember`, `${day} December`));
    strokes.forEach((s, i) => { s.className = i + 1 < day ? 'past' : i + 1 === day ? 'today' : ''; });
    $('[data-b="line"]').textContent = state === 'over' ? t(`Lewat ${rupiah(-left)} · ${days} hari lagi`, `Over by ${rupiah(-left)} · ${days} days to go`) : [
      ...(state === 'nearly' ? [t('Hampir habis', 'Almost used up')] : []),
      t(`Sisa ${rupiah(left)}`, `${rupiah(left)} left`),
      t(`${days} hari lagi`, `${days} ${days === 1 ? 'day' : 'days'} to go`),
    ].join(' · ');
  }
  const setDay = d => { day = Math.max(1, Math.min(31, d)); plan(); };
  const at = e => { const r = comb.getBoundingClientRect(); setDay(Math.floor((e.clientX - r.left) / r.width * 31) + 1); };
  comb.addEventListener('pointerdown', e => { if (e.button) return; comb.setPointerCapture(e.pointerId); at(e); });
  comb.addEventListener('pointermove', e => { if (comb.hasPointerCapture(e.pointerId)) at(e); });
  comb.addEventListener('keydown', e => {
    const to = { ArrowRight: day + 1, ArrowUp: day + 1, ArrowLeft: day - 1, ArrowDown: day - 1, PageUp: day + 7, PageDown: day - 7, Home: 1, End: 31 }[e.key];
    if (to == null) return;
    e.preventDefault();
    setDay(to);
  });
  limit.addEventListener('input', plan);
  plan();

  /* ------------------------------------------------------------ recurring bill */
  const bill = $('[data-bill]');
  const answer = yes => {
    const msg = yes ? t('Internet Contoh akan diingatkan', "You'll be reminded about Sample Internet")
      : t('Internet Contoh tidak disarankan lagi', "Sample Internet won't be suggested again");
    $('.bell').classList.toggle('on', yes);
    $('[data-bill-ask]', bill).hidden = true;
    const done = $('[data-bill-done]', bill);
    done.hidden = false;
    $('[data-bill-msg]', bill).textContent = msg;
    $('[data-bill-status]', bill).textContent = msg;
    done.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: OUT });
    $('[data-bill-undo]', bill).focus();
  };
  $('[data-bill-yes]').addEventListener('click', () => answer(true));
  $('[data-bill-no]').addEventListener('click', () => answer(false));
  $('[data-bill-undo]').addEventListener('click', () => {
    $('.bell').classList.remove('on');
    $('[data-bill-ask]', bill).hidden = false;
    $('[data-bill-done]', bill).hidden = true;
    $('[data-bill-status]', bill).textContent = '';
    $('[data-bill-yes]', bill).focus();
  });

  /* ------------------------------------------------------------ where data goes */
  const items = $$('[data-item]');
  let flying = null;
  function pick(btn, animate) {
    for (const b of items) b.setAttribute('aria-pressed', String(b === btn));
    for (const d of $$('[data-detail]')) d.classList.toggle('is-open', d.dataset.detail === btn.dataset.item);
    if (!animate) return;
    flying?.remove();
    const from = btn.getBoundingClientRect(), line = $('.border').getBoundingClientRect();
    const slot = $(`[data-slot="${btn.dataset.item}"]`);
    const ghost = flying = el('span', 'fly', btn.textContent);
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.left = from.left + 'px';
    ghost.style.top = from.top + 'px';
    document.body.append(ghost);
    const g = ghost.getBoundingClientRect();
    const across = line.left >= from.right - 1;   // side by side, or stacked on a phone
    if (slot) {
      const s = slot.getBoundingClientRect();
      ghost.animate([{ transform: 'none' }, { transform: `translate(${s.left + s.width / 2 - g.width / 2 - g.left}px, ${s.top + s.height / 2 - g.top}px)` }],
        { duration: 800, easing: OUT, fill: 'forwards' }).onfinish = () => {
        ghost.remove();
        slot.classList.remove('hit'); void slot.offsetWidth; slot.classList.add('full', 'hit');
      };
      return;
    }
    // it reaches the line, is stopped, and comes back
    const wall = across ? `translate(${line.left + line.width / 2 - g.width - g.left}px, 0)` : `translate(0, ${line.top + line.height / 2 - g.height - g.top}px)`;
    ghost.animate([{ transform: 'none' }, { transform: wall, offset: .45 }, { transform: wall, offset: .6 }, { transform: 'none' }],
      { duration: 1200, easing: 'ease-in-out' }).onfinish = () => ghost.remove();
  }
  for (const b of items) b.addEventListener('click', () => pick(b, true));
  pick(items[0], false);

  /* ------------------------------------------------------------ the closing strokes */
  let taps = 0;
  $('[data-tap]').addEventListener('click', () => {
    taps = Math.min(5, Math.max(taps, count) + 1);
    for (const mark of $$('.tm.big')) $$('.stroke', mark).forEach((s, i) => s.classList.toggle('on', i < taps));
    $('[data-close-text]').textContent = taps < 5 ? t(`${taps} dari 5 garis. Begitu cara Tally menghitung.`, `${taps} of 5 strokes. That is how Tally counts.`)
      : t('Lima garis, satu ikat. Di aplikasi, tiap garis adalah satu pengeluaran sungguhan.', 'Five strokes make a bundle. In the app, each one is a real record.');
  });
})();
