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
      $$('.stroke', mark).forEach((s, i) => s.classList.toggle('on', i < count));
    }
    const logo = $('[data-counter]');
    logo.classList.remove('bump'); void logo.offsetWidth; logo.classList.add('bump');
    let say = t(`${count} dari 5 pengeluaran tercatat.`, `${count} of 5 records made.`);
    if (count >= 5) {
      const kali = typedTotal === 0 ? t('Kamu tidak mengetik apa pun.', 'You typed nothing at all.')
        : t(`Yang kamu ketik cuma ${typedTotal} huruf.`, `All you typed was ${typedTotal} characters.`);
      say = t(`${count} pengeluaran tercatat. `, `${count} records made. `) + kali;
      for (const box of $$('[data-five]')) { box.hidden = false; $('[data-five-text]', box).textContent = say; }
      $('[data-close-text]').textContent = say;
    }
    $('#count-live').textContent = say;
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
        el('span', '', (spoof
          ? t(`Pengirimnya tidak bisa dibuktikan. Alamatnya mirip bank, tetapi tanda tangan emailnya milik ${dom}. `,
            `The sender could not be verified. The address looks like the bank’s, but the email is signed by ${dom}. `)
          : '') + t(`Jawaban pembaca: “${result.reason}”.`, `The reader answered: “${result.reason}”.`)));
      verdict.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 320 });
      return;
    }
    read.add(key);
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
  }

  /* ------------------------------------------------------------ one line */
  const SOURCE = { mandiri: 'Mandiri', bni: 'BNI', blu: 'blu', jago: 'Jago', gopay: 'GoPay', ovo: 'OVO', dana: 'DANA', shopeepay: 'ShopeePay' };
  const form = $('[data-quick]');
  let typed = false;
  const parse = () => JSON.parse(window.tallyQuick(form.q.value, EN));
  function hint(r) {
    if (!form.q.value.trim()) return t('Ketik di atas, atau pakai salah satu contoh.', 'Type above, or use one of the examples.');
    if (r.amount == null) return t('Nominalnya belum terbaca. Tulis seperti 20rb, 2 juta, atau 5jt.', 'No amount yet. Write it like 20k, 2 million or 5m.');
    if (!r.name) return t('Tambahkan namanya juga, misalnya “kopi”.', 'Add what it was for, for example “coffee”.');
    return r.income ? t('Terbaca sebagai uang masuk.', 'Read as money in.') : t('Sudah terbaca. Tekan Catat.', 'Got it. Press Add.');
  }
  function preview() {
    const r = parse();
    const seen = {
      amount: r.amount == null ? null : rupiah(r.amount), name: r.name, source: r.source == null ? null : SOURCE[r.source] || r.source,
    };
    for (const [k, v] of Object.entries(seen)) {
      const dd = $(`[data-seen="${k}"]`);
      dd.textContent = v ?? '…';
      dd.parentElement.classList.toggle('got', v != null);
    }
    const h = $('#q-hint');
    if (h.textContent !== hint(r)) h.textContent = hint(r);
    return r;
  }
  form.q.addEventListener('input', () => { typed = true; preview(); });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const r = preview();
    if (r.amount == null || r.amount <= 0) {
      form.q.setAttribute('aria-invalid', 'true');
      form.q.focus();
      form.q.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 320 });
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
    typed = false;
    preview();
    $('#q-hint').textContent = t(`Tercatat: ${name}, ${rupiah(r.amount)}.`, `Recorded: ${name}, ${rupiah(r.amount)}.`);
  });
  for (const b of $$('[data-example]')) {
    b.addEventListener('click', () => { form.q.value = b.textContent; typed = false; preview(); });
  }

  /* the parser is deferred before this script, so it is here */
  for (const b of $$('[data-mail]')) b.addEventListener('click', () => show(b.dataset.mail));
  readBtn.addEventListener('click', readMail);
  show('mandiri');

  /* ------------------------------------------------------------ the card stack */
  const CARDS = [
    { name: t('Semua', 'All'), change: -6, count: 21 },
    { name: 'Mandiri', change: 11, count: 12 },
    { name: 'BNI', change: -18, count: 6 },
    { name: 'blu', change: 4, count: 3 },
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
          el('span', 'bcard__change'), el('span', 'bcard__count'));
      }
      const up = card.change > 0;
      const change = $('.bcard__change', body);
      change.textContent = `${up ? '↑' : '↓'} ` + t(`${Math.abs(card.change)}% lebih ${up ? 'tinggi' : 'rendah'} dari periode yang sama bulan lalu`,
        `${Math.abs(card.change)}% ${up ? 'higher' : 'lower'} than the same period last month`);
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
    let p = drag.from - dx / width();
    if (p < 0) p *= .3;
    if (p > CARDS.length - 1) p = CARDS.length - 1 + (p - CARDS.length + 1) * .3;
    const dt = (e.timeStamp - drag.lastT) / 1000;
    if (dt > 0) drag.v = -(e.clientX - drag.lastX) / width() / dt;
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

  /* ------------------------------------------------------------ budget */
  const budget = $('[data-budget]');
  const limit = $('#limit'), day = $('#day');
  const SPENT = 521000;
  function plan() {
    const max = +limit.value, d = +day.value, left = max - SPENT, days = 31 - d + 1;
    const state = left < 0 ? 'over' : SPENT / max >= .8 ? 'nearly' : 'normal';
    budget.dataset.state = state;
    budget.style.setProperty('--r', Math.min(1, SPENT / max));
    $('[data-b="of"]').textContent = `${t('dari', 'of')} ${rupiah(max)}`;
    $('[data-b="limit"]').textContent = rupiah(max);
    $('[data-b="day"]').textContent = t(`${d} Des`, `${d} Dec`);
    day.setAttribute('aria-valuetext', t(`${d} Desember`, `${d} December`));
    limit.setAttribute('aria-valuetext', rupiah(max));
    const perDay = Math.floor(Math.floor(left / days) / 1000) * 1000;
    let line;
    if (state === 'over') line = t(`Lewat ${rupiah(-left)}`, `Over by ${rupiah(-left)}`);
    else {
      line = [
        ...(state === 'nearly' ? [t('Hampir habis', 'Almost used up'), t(`sisa ${rupiah(left)}`, `${rupiah(left)} left`)]
          : [t(`Sisa ${rupiah(left)}`, `${rupiah(left)} left`)]),
        t(`${days} hari lagi`, `${days} ${days === 1 ? 'day' : 'days'} to go`),
        ...(perDay > 0 ? [t(`± ${rupiah(perDay)}/hari`, `± ${rupiah(perDay)}/day`)] : []),
      ].join(' · ');
    }
    $('[data-b="line"]').textContent = line;
  }
  limit.addEventListener('input', plan);
  day.addEventListener('input', plan);
  plan();

  /* ------------------------------------------------------------ recurring bill */
  const bill = $('[data-bill]');
  const answer = yes => {
    const msg = yes ? t('Internet Contoh akan diingatkan', "You'll be reminded about Sample Internet")
      : t('Internet Contoh tidak disarankan lagi', "Sample Internet won't be suggested again");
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
    $('[data-bill-ask]', bill).hidden = false;
    $('[data-bill-done]', bill).hidden = true;
    $('[data-bill-status]', bill).textContent = '';
    $('[data-bill-yes]', bill).focus();
  });

  /* ------------------------------------------------------------ where data goes */
  const items = $$('[data-item]');
  function pick(btn, animate) {
    for (const b of items) b.setAttribute('aria-pressed', String(b === btn));
    for (const d of $$('[data-detail]')) d.classList.toggle('is-open', d.dataset.detail === btn.dataset.item);
    if (!animate) return;
    btn.classList.remove('arrive'); void btn.offsetWidth;
    if (btn.dataset.where === 'phone') { btn.classList.add('arrive'); return; }
    // a copy leaves the phone box and lands on the saved item
    const from = $('.flow__phone').getBoundingClientRect(), to = btn.getBoundingClientRect();
    const ghost = el('span', 'fly', btn.textContent);
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.left = to.left + 'px';
    ghost.style.top = to.top + 'px';
    document.body.append(ghost);
    ghost.animate([
      { transform: `translate(${from.left + from.width / 2 - to.left - to.width / 2}px, ${from.top + from.height / 2 - to.top - to.height / 2}px)` },
      { transform: 'none' },
    ], { duration: 600, easing: OUT }).onfinish = () => { ghost.remove(); btn.classList.add('arrive'); };
  }
  for (const b of items) b.addEventListener('click', () => pick(b, true));
  pick(items[0], false);
})();
