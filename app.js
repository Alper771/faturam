/* Faturam Ne Kadar? - PWA arayüzü. Veriler yalnızca bu cihazın tarayıcısında (localStorage) saklanır. */
(function () {
  'use strict';
  const E = window.Engine;
  const KEY = 'faturam.v1';
  const GREEN = '#2EAF70', AMBER = '#F4AD22', RED = '#E8312B';
  const $ = (s) => document.querySelector(s);

  /* ---------- veri ---------- */
  function blankProfile(i) { return { name: 'Ev ' + (i + 1), readings: [], settings: { ...E.DEFAULT_SETTINGS }, bills: {}, seeded: {} }; }
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d && Array.isArray(d.profiles) && d.profiles.length === 3) {
        d.profiles.forEach((p, i) => { p.settings = { ...E.DEFAULT_SETTINGS, ...(p.settings || {}) }; p.readings = p.readings || []; p.bills = p.bills || {}; p.seeded = p.seeded || {}; p.name = p.name || 'Ev ' + (i + 1); });
        return d;
      }
    } catch (e) { /* yoksay */ }
    return { active: 0, page: 'home', profiles: [0, 1, 2].map(blankProfile) };
  }
  let S = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Kaydedilemedi: depolama dolu olabilir'); } };
  const P = () => S.profiles[S.active];
  function applySeed(p, force) {
    const k = Object.keys(E.HOME_SEEDS).find((n) => n.toLowerCase() === p.name.trim().toLowerCase());
    if (!k) return;
    if (!force && p.seeded[k]) return;
    Object.assign(p.settings, E.HOME_SEEDS[k]);
    p.seeded[k] = true;
  }
  S.profiles.forEach((p) => applySeed(p, false));
  save();

  /* ---------- biçim ---------- */
  const nf = (n, d = 2) => Number(n).toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const tl = (n) => nf(n, 2) + ' ₺';
  const m3 = (n, d = 1) => nf(n, d) + ' m³';
  const MON3 = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const dm = (d) => d.getDate() + ' ' + MON3[d.getMonth()];
  const dmy = (d) => dm(d) + ' ' + d.getFullYear();
  const hm = (ts) => { const d = new Date(ts); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2200); }
  const num = (s) => { const v = parseFloat(String(s).trim().replace(/\./g, (m, i, str) => (str.includes(',') ? '' : '.')).replace(',', '.')); return isFinite(v) ? v : NaN; };

  /* ---------- hesap bağlamı ---------- */
  function ctx() {
    const p = P(); const st = p.settings;
    const R = p.readings.map((r) => ({ id: r.id, ts: r.ts, value: r.value, kind: r.kind || 0 }));
    return { p, st, R, an: E.analyze(R, st), bills: E.completedBills(R, st) };
  }
  function ceilOf(an, st) {
    const t = an.parts.filter((x) => x.tiered && x.limit > 0 && x.daysInPeriod > 0);
    if (!t.length) return null;
    const tight = t.reduce((a, b) => (a.limit / a.daysInPeriod <= b.limit / b.daysInPeriod ? a : b));
    return { m3: tight.limit / tight.daysInPeriod * an.totalDays / st.correction, ym: tight.ym };
  }

  /* ---------- simgeler ---------- */
  const ICON = {
    ok: '<svg class="ic" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>',
    warn: '<svg class="ic" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>',
    bad: '<svg class="ic" viewBox="0 0 24 24"><path d="M12 2C6.47 2 2 6.47 2 12s4.47 10 10 10 10-4.47 10-10S17.53 2 12 2zm5 13.59L15.59 17 12 13.41 8.41 17 7 15.59 10.59 12 7 8.41 8.41 7 12 10.59 15.59 7 17 8.41 13.41 12 17 15.59z"/></svg>',
  };
  const NAV = [
    ['home', 'Ana', 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z'],
    ['hist', 'Geçmiş', 'M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6a7 7 0 1 1 2.05 4.95L6.64 18.36A9 9 0 1 0 13 3zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8z'],
    ['stats', 'İstatistik', 'M5 9.2h3V19H5zM10.6 5h2.8v14h-2.8zm5.6 8H19v6h-2.8z'],
    ['set', 'Ayarlar', 'M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.59-.22l-2.39.96a7 7 0 0 0-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.48.48 0 0 0-.48.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.84a.48.48 0 0 0 .12.64l2.03 1.58c-.05.3-.07.63-.07.94s.02.64.07.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.48-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.5.5 0 0 0-.12-.64zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z'],
  ];

  /* ---------- ana sayfa ---------- */
  let lastShown = null;
  let subTier = 1;
  function home() {
    const { st, an } = ctx();
    if (!an) {
      return `<div class="card empty"><b>Henüz dönem yok</b><div class="muted">Faturandaki ilk endeksi <b>İlk okuma</b> olarak, sayaçtaki son değeri de ekle. En az iki okuma gerekir.</div><button class="fab" data-act="add">+ Yeni okuma</button></div>`;
    }
    const ceil = ceilOf(an, st);
    const used = an.used;
    const rem = an.remainingDays;
    const remWhole = Math.ceil(rem);
    const projM = rem > 0 ? used + an.avgDaily * rem : used;
    const over = an.parts.some((x) => x.tierNow === 2) || (ceil && used > ceil.m3);
    const risk = !over && (an.status === 'RISK' || (ceil && projM > ceil.m3));
    const tone = over ? RED : risk ? AMBER : GREEN;
    const icon = over ? 'bad' : risk ? 'warn' : 'ok';
    const cost = an.costNow;
    const bc = tone === RED ? ['#E8312B', '#FF7A59'] : tone === AMBER ? ['#F2A516', '#FFC857'] : ['#1FA463', '#5BD39A'];
    const badgeTxt = an.parts.length > 1
      ? an.parts.map((x) => `${MON3[E.ymParts(x.ym).m - 1]} <b>${x.tiered ? x.tierNow : '–'}</b>`).join(' &nbsp;·&nbsp; ')
      : `Kademe <b>${over ? 2 : 1}</b>`;
    const partsTxt = an.parts.length > 1
      ? 'Dönem: ' + an.parts.map((x) => `${E.monthName(x.ym)} (${x.daysInPeriod} gün)`).join(' ve ')
      : '';

    let bar = '';
    if (ceil) {
      const scale = ceil.m3 / 0.75;
      const fill = Math.min(1, used / scale) * 100;
      const dot = Math.min(1, projM / scale) * 100;
      const left = ceil.m3 - used;
      bar = `
      <div class="meterhead">
        <div class="l"><div class="used"><span class="big">${nf(used, 1)}<small style="font-size:14px;font-weight:600;color:var(--muted)"> m³</small></span>
          <span class="pill"><b>${remWhole}</b>${remWhole > 0 ? 'gün kaldı' : 'dönem bitti'}</span></div>
          <div class="small muted">kullanıldı · Kademe 1 sınırı ${nf(ceil.m3, 0)} m³</div></div>
        <div class="ceil" style="color:${used > ceil.m3 ? RED : GREEN}">${nf(ceil.m3, 0)}<small style="font-size:14px"> m³</small></div>
      </div>
      <div class="bar"><div class="over"></div><div class="fill" style="width:${fill}%;background:${used > ceil.m3 ? RED : GREEN}"></div><div class="tick"></div><div class="dot" style="left:${dot}%;background:${projM > ceil.m3 ? RED : '#1B2A41'}"></div></div>
      ${partsTxt ? `<div class="cap">${partsTxt}</div>` : ''}
      <div class="cap">${E.monthName(ceil.ym)} sınırı · ${left >= 0 ? 'kalan ' + nf(left, 1) + ' m³' : 'aşım ' + nf(-left, 1) + ' m³'}</div>`;
    }

    // kota takibi
    let quota = '';
    if (ceil) {
      const left = ceil.m3 - used;
      const perDay = rem > 0 && left > 0 ? left / remWhole : 0;
      quota = `<div class="card"><div class="h">Kota takibi</div>
        <div class="small muted">${left <= 0 ? 'Kademe 1 sınırı aşıldı' : "Kalan günlerde Kademe 1'de kalmak için günde en fazla"}</div>
        <div style="font-size:34px;font-weight:900;color:${left <= 0 ? RED : GREEN}">${left <= 0 ? nf(-left, 1) + ' m³ <span class="small muted" style="font-weight:600">fazla</span>' : nf(perDay, 1) + ' m³ <span class="small muted" style="font-weight:600">/ gün</span>'}</div>
        ${left > 0 && rem > 0 ? `<div class="small muted">Kalan ${remWhole} günde toplam ${nf(left, 1)} m³ kullanabilirsin.</div>` : ''}
      </div>`;
    }
    const dLimit = ceil ? ceil.m3 / an.totalDays : 0;
    const quotaPerDay = ceil && rem > 0 ? (ceil.m3 - used) / remWhole : dLimit;
    const fullQ = ceil ? an.parts.reduce((a, x) => a + ceil.m3 * st.correction * x.daysInPeriod / an.totalDays * E.netPrice(x.ym, 1, st), 0) * E.gross(st) : null;

    // Sayaç göstergesi: elle girilen kullanım yalnızca son okuma değişmediyse geçerlidir
    const man = ctx().p.manual;
    const manual = man && man.endTs === an.end.ts ? man.used : null;
    const odoVal = manual != null ? manual : used;
    const units = Math.min(9999999, Math.round(odoVal * 1000));
    const drum = (k) => `<div class="drum"><div class="strip" data-d="${Math.floor(units / Math.pow(10, k)) % 10}" style="transform:translateY(0)">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<div>${n}</div>`).join('')}</div></div>`;
    const odo = `<div class="odo"><div class="grp">${[6, 5, 4, 3].map(drum).join('')}<span class="comma">,</span></div><div class="grp dec"><div class="in">${[2, 1, 0].map(drum).join('')}</div></div></div>
      <div class="odocap" data-act="setused">${manual != null ? 'Elle girilen dönem tüketimi' : 'Bu dönem kullandığınız gaz'} · değiştirmek için dokunun</div>`;
    // Devlet desteği kartı
    const ym0 = an.current.ym;
    const perM3 = st.correction * E.netPrice(ym0, subTier, st) * E.gross(st);
    const vFull = ceil ? ceil.m3 : used;
    const sup = (v) => v * perM3, fre = (v) => E.unsubsidized(v, st);
    const subRow = (lab, a, b, color, bold) => `<tr style="color:${color};${bold ? 'font-weight:800' : ''}"><td>${lab}</td><td>${tl(a)}</td><td>${tl(b)}</td></tr>`;
    const share = fre(used) > 0 ? sup(used) / fre(used) * 100 : 0;
    const subsidy = `<div class="card"><div class="h">Devlet desteği</div>
      <div style="text-align:center"><div class="seg2"><button data-sub="1" class="${subTier === 1 ? 'on' : ''}">Kademe 1</button><button data-sub="2" class="${subTier === 2 ? 'on' : ''}">Kademe 2</button></div></div>
      <table class="sub"><tr><th></th><th>Şu ana kadar</th><th>Kota dolunca</th></tr>
        ${subRow('Desteksiz tutar', fre(used), fre(vFull), 'inherit')}
        ${subRow('Devlet öder', Math.max(0, fre(used) - sup(used)), Math.max(0, fre(vFull) - sup(vFull)), GREEN)}
        ${subRow('Sen ödersin', sup(used), sup(vFull), '#8E1B3A', true)}</table>
      <div class="small muted" style="margin-top:8px">Seçili kademede senin payın yaklaşık %${nf(share, 0)}. Tutarlar KDV dahil tahmindir; tüm tüketim seçili kademeden hesaplanır.</div></div>`;
    return `
    <div class="row spread"><div class="muted small" style="font-weight:600">📅 ${dm(an.startDate)} – ${dm(an.periodEnd)} dönemi</div>
      <span class="badge" style="--c1:${bc[0]};--c2:${bc[1]}"><i></i><span>${badgeTxt}</span></span></div>
    ${odo}
    <div class="card" style="margin-top:6px">
      <div class="sep"></div>
      <div class="bill" id="bill" style="--tone:${tone}"><div class="bg"><div class="ring"></div><div class="ring"></div><div class="ring"></div>${ICON[icon]}</div>
        <div class="in"><div class="lab"><span>🧾</span>Şu ana kadarki faturanız</div>
          <div class="amt" id="amt" data-v="${cost}"><span class="w">${nf(cost, 2).split(',')[0]}</span><span class="c">,${nf(cost, 2).split(',')[1]} ₺</span></div></div></div>
      <div class="sep"></div>
      <div style="margin-top:14px">${bar || '<div class="muted small">Kademeli tarife için ay sınırı bulunamadı.</div>'}</div>
      <div class="row spread" style="margin-top:12px"><div class="small muted">${nf(an.start.value, 3)} → ${nf(an.end.value, 3)}</div>
        <button class="btn p" data-act="add" style="padding:6px 14px;font-size:12px;border-radius:99px">+ Yeni okuma</button></div>
    </div>
    ${quota}
    <div class="card"><div class="stats">
      <div><div class="t">${ceil ? 'Günlük kota' : '—'}</div><div class="v" style="color:var(--blue)">${ceil ? (ceil.m3 - used < 0 ? 'Aşıldı' : nf(quotaPerDay, 1) + ' m³') : '—'}</div></div>
      <div><div class="t">Ortalama kullanım</div><div class="v" style="color:${ceil && an.avgDaily > dLimit ? RED : GREEN}">${nf(an.avgDaily, 1)} m³</div></div>
      <div><div class="t">Kalan gün</div><div class="v">${remWhole}</div></div></div>
      <div class="hair"></div>
      <div class="two"><div><div class="t small muted">Dönem sonu tahmini tüketim</div><div class="v">${nf(projM, 0)} m³</div><div style="color:var(--accent);font-weight:700">${tl(an.costProjected)}</div><div class="small muted">destekli fiyatla</div></div>
        <div class="div"></div>
        <div><div class="t small muted">Kota tamamen kullanılırsa</div><div class="v" style="color:var(--accent)">${fullQ != null ? tl(fullQ) : '—'}</div></div></div>
    </div>${subsidy}`;
  }
  function animateDrums() {
    const strips = document.querySelectorAll('.drum .strip');
    if (!strips.length) return;
    requestAnimationFrame(() => requestAnimationFrame(() => strips.forEach((el) => { el.style.transform = `translateY(${-el.dataset.d * 1.25}em)`; })));
  }
  function animateAmount() {
    const el = $('#amt'); if (!el) return;
    const target = parseFloat(el.dataset.v);
    if (lastShown === target) return;
    lastShown = target;
    const w = el.querySelector('.w'), c = el.querySelector('.c');
    const t0 = performance.now(), dur = 1200;
    (function step(t) {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      const s = nf(target * e, 2).split(',');
      w.textContent = s[0]; c.textContent = ',' + s[1] + ' ₺';
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---------- geçmiş ---------- */
  let histTab = 'rd';
  function hist() {
    const { p, st, R, bills } = ctx();
    const seg = `<div class="seg"><button data-tab="rd" class="${histTab === 'rd' ? 'on' : ''}">Okumalar</button><button data-tab="bl" class="${histTab === 'bl' ? 'on' : ''}">Faturalar</button></div>`;
    if (histTab === 'bl') {
      if (!bills.length) return seg + '<div class="card empty muted">Henüz kesilmiş fatura yok. Bir dönemi <b>İlk okuma</b> ile başlat, <b>Son okuma</b> ile kapat.</div>';
      return seg + bills.slice().reverse().map((b) => {
        const t2 = b.parts.some((x) => x.tier === 2);
        const meta = p.bills[b.key] || {};
        return `<div class="bc ${t2 ? 'bad' : 'ok'}"><div class="row spread"><b>${E.monthName(b.name)} ${E.ymParts(b.name).y} dönemi faturası</b><span class="tot">${tl(b.total)}</span></div>
          <div class="small muted">${dmy(b.start)} – ${dmy(b.end)} · ${nf(b.used, 3)} m³ · ${meta.paid ? '✅ Ödendi' : 'Ödenmedi'}${meta.actual != null ? ' · Gerçek: ' + tl(meta.actual) : ''}</div>
          <table>${b.parts.map((x) => `<tr><td>${E.monthName(x.ym)} · ${x.days} gün · ${nf(x.used, 1)} / ${nf(x.limit, 1)} m³ sınır · Kademe ${x.tier}</td><td>${tl(x.net * (1 + E.KDV))}</td></tr>`).join('')}</table>
          <div class="row" style="margin-top:10px;gap:8px"><button class="btn" data-paid="${b.key}">${meta.paid ? 'Ödenmedi yap' : 'Ödendi işaretle'}</button><button class="btn" data-actual="${b.key}">Gerçek tutar</button></div></div>`;
      }).join('');
    }
    if (!R.length) return seg + '<div class="card empty muted">Henüz okuma yok.</div>';
    const sorted = E.sortR(R);
    const rows = sorted.slice().reverse();
    let html = seg, lastG = '';
    rows.forEach((r) => {
      const d = new Date(r.ts);
      const g = E.MONTHS[d.getMonth()] + ' ' + d.getFullYear();
      if (g !== lastG) { html += `<div class="grp">${g}</div>`; lastG = g; }
      const idx = sorted.indexOf(r);
      const prev = idx > 0 ? sorted[idx - 1] : null;
      let line = '';
      if (prev) {
        const dv = Math.max(0, r.value - prev.value), days = (r.ts - prev.ts) / E.DAY;
        line = `<div class="small" style="color:#E08A00">+${nf(dv, 2)} m³${days > 0.05 ? ` · ${nf(dv / Math.max(days, 1), 2)} m³/gün · ${nf(days, 1)} gün` : ''}</div>`;
      }
      const chip = r.kind === 1 ? '<span class="chip k1">İlk okuma</span>' : r.kind === 2 ? '<span class="chip k2">Son okuma</span>' : '';
      html += `<div class="rd"><div class="m"><div class="val">${nf(r.value, 3)} m³${chip}</div><div class="small muted">${dmy(d)}, ${hm(r.ts)}</div>${line}</div>
        <button class="ibtn" data-edit="${r.id}" aria-label="Düzenle">✎</button><button class="ibtn" data-del="${r.id}" aria-label="Sil">🗑</button></div>`;
    });
    return html;
  }

  /* ---------- istatistik ---------- */
  function stats() {
    const { st, an, bills } = ctx();
    const entries = bills.map((b) => ({ ym: b.name, start: b.start, end: b.end, used: b.used, cost: b.total, t2: b.parts.some((x) => x.tier === 2), open: false }));
    const lastEnd = bills.length ? bills[bills.length - 1].end : null;
    if (an && (!lastEnd || an.startDate >= lastEnd)) {
      entries.push({ ym: E.nameOf(an.startDate, an.periodEnd), start: an.startDate, end: an.periodEnd, used: an.used, cost: an.costNow, t2: an.parts.some((x) => x.tierNow === 2), open: true });
    }
    let html = '<div class="card"><div class="h">Dönemlere göre tüketim</div>';
    if (!entries.length) html += '<div class="muted small">Dönem tüketimi için en az iki okuma gerekiyor.</div>';
    else {
      const max = Math.max(...entries.map((e) => e.used), 1);
      const tot = entries.reduce((a, e) => a + e.used, 0), totc = entries.reduce((a, e) => a + e.cost, 0);
      html += `<div class="row spread small muted" style="margin-bottom:10px"><span>Toplam ${nf(tot, 1)} m³</span><span>${tl(totc)}</span></div>`;
      html += entries.slice().reverse().map((e) => `<div class="prow"><div class="row spread"><b>${E.monthName(e.ym)} ${E.ymParts(e.ym).y}${e.open ? ' <span class="chip k1">devam ediyor</span>' : ''}</b><span>${nf(e.used, 1)} m³</span></div>
        <div class="small muted">${dm(e.start)} – ${dm(e.end)} · ${tl(e.cost)}</div><div class="pbar"><i style="width:${e.used / max * 100}%;background:${e.t2 ? RED : GREEN}"></i></div></div>`).join('');
    }
    html += '</div>';
    const months = E.monthly(ctx().R, st).slice(-12);
    if (months.length) {
      const mx = Math.max(...months.map((m) => Math.max(m.used, m.limit)), 1);
      html += `<div class="card"><div class="h">Aylık tüketim</div><div class="cols">${months.map((m) => {
        const c = m.tier === 2 ? RED : m.limit > 0 && m.used / m.limit >= 0.85 ? AMBER : GREEN;
        return `<div class="col"><div class="v">${nf(m.used, 0)}</div><div style="position:relative;width:100%;height:150px"><div class="bx" style="position:absolute;left:15%;right:15%;bottom:0;width:auto;height:${m.used / mx * 150}px;background:${c}"></div>${m.limit > 0 ? `<div class="lm" style="bottom:${m.limit / mx * 150}px;left:5%;right:5%"></div>` : ''}</div><div class="lb">${MON3[E.ymParts(m.ym).m - 1]}</div></div>`;
      }).join('')}</div><div class="small muted" style="margin-top:6px">Kesik çizgi: aylık Kademe 1 sınırı · Kırmızı: Kademe 2 · Sarı: sınıra yakın · Yeşil: sınırın altında</div></div>`;
      const yr = new Date().getFullYear();
      const ym = E.monthly(ctx().R, st).filter((m) => E.ymParts(m.ym).y === yr);
      html += `<div class="card"><div class="small muted">${yr} toplamı</div><div style="font-size:26px;font-weight:800">${nf(ym.reduce((a, m) => a + m.used, 0), 0)} m³</div><div style="color:var(--accent);font-weight:700">${tl(ym.reduce((a, m) => a + m.cost, 0))}</div></div>`;
    }
    const cur = new Date().getMonth();
    const lim = E.CITY_LIMITS[st.city] || E.CITY_LIMITS['Denizli'];
    const row = (i) => `<tr class="${i === cur ? 'cur' : ''}"><td>${E.MONTHS[i]}</td><td style="text-align:right">${nf(lim[i], 2)} Sm³</td></tr>`;
    html += `<div class="card"><div class="h">${esc(st.city)} · aylık Kademe 1 sınırları</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
      <table class="qt">${[0, 1, 2, 3, 4, 5].map(row).join('')}</table><table class="qt">${[6, 7, 8, 9, 10, 11].map(row).join('')}</table></div></div>`;
    return html;
  }

  /* ---------- ayarlar ---------- */
  function settings() {
    const p = P(), st = p.settings;
    const fld = (k, label, hint) => `<label class="f"><span>${label}</span><input type="text" inputmode="decimal" data-set="${k}" value="${String(st[k]).replace('.', ',')}">${hint ? `<span style="margin-top:4px">${hint}</span>` : ''}</label>`;
    const chk = (k, label) => `<div class="sw"><span>${label}</span><input type="checkbox" data-chk="${k}" ${st[k] ? 'checked' : ''}></div>`;
    const an = ctx().an;
    return `
    <div class="card"><div class="h">Profil</div>
      <label class="f"><span>Ev adı (UGUR, TUNA, ALPER yazılırsa değerler otomatik gelir)</span><input type="text" id="pname" maxlength="14" value="${esc(p.name)}"></label></div>
    <div class="card"><div class="h">Tarife</div>
      <label class="f"><span>İl</span><select data-city>${E.cities().map((c) => `<option ${c === st.city ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      ${fld('correction', 'Düzeltme katsayısı', 'Faturada "Basınç Düzeltme Katsayısı" olarak yazar (örn. 0,979342); bilmiyorsanız 1 bırakın.')}
      ${fld('heatValue', 'Fiili üst ısı değeri (kcal/m³)')}
      ${chk('useOfficialTable', 'Resmi Denizli 2026 fiyat tablosunu kullan')}
      ${chk('sehitGazi', 'Şehit / gazi indirimi')}
      ${fld('k1', 'Kademe 1 fiyatı (KDV hariç, ₺/m³)', 'Resmi tablo dışındaki aylar için.')}
      ${fld('k2', 'Kademe 2 fiyatı (KDV hariç, ₺/m³)')}</div>
    <div class="card"><div class="h">Dönem</div>
      ${chk('calendarPeriod', 'Dönem takvim ayını izler (başlangıçtan bir ay sonrası)')}
      ${st.calendarPeriod ? '' : fld('periodDays', 'Sabit dönem uzunluğu (gün)')}
      ${an ? `<label class="f"><span>Açık dönemin bitiş günü (${dm(an.startDate)} dönemi için)</span><input type="date" id="openEnd" value="${st.openStartDate === E.iso(an.startDate) ? st.openEndDate : ''}"></label>
      <button class="btn" data-act="autoend">Otomatik</button>` : ''}</div>
    <div class="card"><div class="h">Yedek</div>
      <div class="row" style="flex-wrap:wrap"><button class="btn" data-act="export">Verileri indir</button><button class="btn" data-act="import">Yedekten yükle</button></div>
      <input type="file" id="file" accept="application/json" hidden>
      <div class="small muted" style="margin-top:8px">Veriler yalnızca bu cihazdaki tarayıcıda saklanır. Safari verilerini temizlersen silinir; ara sıra yedek indir.</div></div>
    <div class="card"><div class="h">Tehlikeli bölge</div><button class="btn d w" data-act="wipe">Bu evin tüm okumalarını sil</button></div>
    <div class="small muted" style="text-align:center">Faturam Ne Kadar? · PWA</div>`;
  }

  /* ---------- diyaloglar ---------- */
  const dlg = $('#dlg');
  function localInput(ts) { const d = new Date(ts); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; }
  function openAdd(id) {
    const p = P(); const r = id ? p.readings.find((x) => x.id === id) : null;
    const last = p.readings.slice().sort((a, b) => a.ts - b.ts).pop();
    dlg.innerHTML = `<form method="dialog" id="rform"><div class="h" style="font-size:18px">${r ? 'Okumayı düzenle' : 'Yeni okuma'}</div>
      <label class="f"><span>Sayaç endeksi (m³)</span><input type="text" inputmode="decimal" id="rv" placeholder="${last ? nf(last.value, 3) : '0,000'}" value="${r ? String(r.value).replace('.', ',') : ''}" autofocus></label>
      <label class="f"><span>Tarih ve saat</span><input type="datetime-local" id="rt" value="${localInput(r ? r.ts : Date.now())}"></label>
      <label class="f"><span>Tür</span><select id="rk"><option value="0">Ara okuma</option><option value="1">İlk okuma (dönem başlar)</option><option value="2">Son okuma (dönem kapanır)</option></select></label>
      ${r ? '' : '<div class="sw" id="nxtw" style="display:none"><span>Aynı endeksle yeni dönemi de başlat</span><input type="checkbox" id="nxt" checked></div>'}
      <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn" value="x" type="button" id="cx">İptal</button><button class="btn p" id="rs" type="button">Kaydet</button></div></form>`;
    dlg.showModal();
    const k = $('#rk'); k.value = String(r ? r.kind || 0 : 0);
    const sync = () => { const w = $('#nxtw'); if (w) w.style.display = k.value === '2' ? 'flex' : 'none'; };
    k.onchange = sync; sync();
    $('#cx').onclick = () => dlg.close();
    $('#rs').onclick = () => {
      const v = num($('#rv').value), t = new Date($('#rt').value).getTime();
      if (!isFinite(v) || v < 0) return toast('Geçerli bir endeks gir');
      if (!isFinite(t)) return toast('Geçerli bir tarih gir');
      const kind = parseInt(k.value, 10);
      if (r) { r.value = v; r.ts = t; r.kind = kind; }
      else {
        p.readings.push({ id: Date.now() + Math.floor(Math.random() * 1000), ts: t, value: v, kind });
        if (kind === 2 && $('#nxt') && $('#nxt').checked) p.readings.push({ id: Date.now() + 1 + Math.floor(Math.random() * 1000), ts: t, value: v, kind: 1 });
      }
      save(); dlg.close(); render();
    };
  }
  function openUsed() {
    const { p, an } = ctx(); if (!an) return;
    const man = p.manual && p.manual.endTs === an.end.ts ? p.manual.used : null;
    dlg.innerHTML = `<div class="h" style="font-size:18px">Dönem tüketimi (m³)</div><label class="f"><span>Sayaçta göstermek için kullanılan m³</span><input type="text" inputmode="decimal" id="uv" value="${man != null ? String(man).replace('.', ',') : ''}" autofocus></label>
      <div class="row" style="justify-content:flex-end;flex-wrap:wrap"><button class="btn" id="uc" type="button">Okumaya dön</button><button class="btn" id="cx" type="button">İptal</button><button class="btn p" id="us" type="button">Uygula</button></div>`;
    dlg.showModal();
    $('#cx').onclick = () => dlg.close();
    $('#uc').onclick = () => { delete p.manual; save(); dlg.close(); render(); };
    $('#us').onclick = () => { const v = num($('#uv').value); if (!isFinite(v) || v < 0) return toast('Geçerli bir değer gir'); p.manual = { used: v, endTs: an.end.ts }; save(); dlg.close(); render(); };
  }
  function openActual(key) {
    const p = P(); const cur = (p.bills[key] || {}).actual;
    dlg.innerHTML = `<div class="h" style="font-size:18px">Gerçek fatura tutarı</div><label class="f"><span>Faturada yazan ödenecek tutar (₺)</span><input type="text" inputmode="decimal" id="av" value="${cur != null ? String(cur).replace('.', ',') : ''}" autofocus></label>
      <div class="row" style="justify-content:flex-end"><button class="btn" id="cx" type="button">İptal</button><button class="btn p" id="as" type="button">Kaydet</button></div>`;
    dlg.showModal();
    $('#cx').onclick = () => dlg.close();
    $('#as').onclick = () => { const v = num($('#av').value); p.bills[key] = { ...(p.bills[key] || {}), actual: isFinite(v) ? v : null }; save(); dlg.close(); render(); };
  }
  function confirmBox(msg, ok) {
    dlg.innerHTML = `<div style="margin-bottom:14px">${msg}</div><div class="row" style="justify-content:flex-end"><button class="btn" id="cx" type="button">Vazgeç</button><button class="btn d" id="ok" type="button">Evet</button></div>`;
    dlg.showModal(); $('#cx').onclick = () => dlg.close(); $('#ok').onclick = () => { dlg.close(); ok(); };
  }

  /* ---------- çizim ve olaylar ---------- */
  function render() {
    const page = S.page || 'home';
    $('#nav').innerHTML = NAV.map(([k, l, d]) => `<button data-nav="${k}" class="${page === k ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="${d}"/></svg>${l}</button>`).join('');
    const tabs = `<div class="tabs">${S.profiles.map((p, i) => `<button class="tab ${i === S.active ? 'on' : ''}" data-prof="${i}">${esc(p.name)}</button>`).join('')}</div>`;
    const body = page === 'home' ? home() : page === 'hist' ? hist() : page === 'stats' ? stats() : settings();
    const fabAdd = page === 'hist' && histTab === 'rd' ? '<button class="fab" data-act="add">+ Yeni okuma</button>' : '';
    $('#app').innerHTML = tabs + body + fabAdd;
    if (page === 'home') { animateAmount(); animateDrums(); }
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-nav],[data-prof],[data-tab],[data-act],[data-sub],[data-edit],[data-del],[data-paid],[data-actual]');
    if (!t) return;
    const p = P();
    if (t.dataset.nav) { S.page = t.dataset.nav; save(); render(); window.scrollTo(0, 0); }
    else if (t.dataset.prof) { S.active = +t.dataset.prof; save(); lastShown = null; render(); }
    else if (t.dataset.tab) { histTab = t.dataset.tab; render(); }
    else if (t.dataset.edit) openAdd(+t.dataset.edit);
    else if (t.dataset.del) confirmBox('Bu okuma silinsin mi?', () => { p.readings = p.readings.filter((r) => r.id !== +t.dataset.del); save(); render(); });
    else if (t.dataset.paid) { const m = p.bills[t.dataset.paid] || {}; m.paid = !m.paid; p.bills[t.dataset.paid] = m; save(); render(); }
    else if (t.dataset.actual) openActual(t.dataset.actual);
    else if (t.dataset.act === 'add') openAdd();
    else if (t.dataset.act === 'setused') openUsed();
    else if (t.dataset.sub) { subTier = +t.dataset.sub; render(); }
    else if (t.dataset.act === 'autoend') { p.settings.openStartDate = ''; p.settings.openEndDate = ''; save(); render(); }
    else if (t.dataset.act === 'export') {
      const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'faturam-yedek-' + E.iso(new Date()) + '.json'; a.click();
    } else if (t.dataset.act === 'import') $('#file').click();
    else if (t.dataset.act === 'wipe') confirmBox('Bu evin tüm okumaları silinecek. Emin misin?', () => { p.readings = []; p.bills = {}; save(); render(); });
  });
  document.addEventListener('change', (e) => {
    const t = e.target, p = P();
    if (t.id === 'file' && t.files[0]) {
      const fr = new FileReader();
      fr.onload = () => { try { const d = JSON.parse(fr.result); if (!d.profiles || d.profiles.length !== 3) throw 0; localStorage.setItem(KEY, JSON.stringify(d)); S = load(); toast('Yedek yüklendi'); render(); } catch (x) { toast('Geçersiz yedek dosyası'); } };
      fr.readAsText(t.files[0]); return;
    }
    if (t.id === 'pname') { p.name = t.value.trim().slice(0, 14) || 'Ev ' + (S.active + 1); applySeed(p, true); save(); render(); toast('Kaydedildi'); }
    else if (t.dataset.city !== undefined) { p.settings.city = t.value; save(); render(); }
    else if (t.dataset.set) { const v = num(t.value); if (isFinite(v) && v > 0) { p.settings[t.dataset.set] = t.dataset.set === 'periodDays' ? Math.round(v) : v; save(); toast('Kaydedildi'); } render(); }
    else if (t.dataset.chk) { p.settings[t.dataset.chk] = t.checked; save(); render(); }
    else if (t.id === 'openEnd') { const an = ctx().an; if (an) { p.settings.openStartDate = E.iso(an.startDate); p.settings.openEndDate = t.value; save(); render(); } }
  });
  render();
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* yoksay */ }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
