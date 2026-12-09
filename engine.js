/* Faturam Ne Kadar? - hesaplama motoru (Android uygulamasındaki Engine/Tariff mantığının JavaScript karşılığı) */
(function (root) {
  'use strict';
  const DAY = 86400000;
  const KDV = 0.20;
  const TIER_START = '2026-04';

  const CITY_LIMITS = {
    'Denizli': [310.77, 307.46, 316.40, 185.61, 93.94, 31.05, 21.21, 18.88, 19.95, 25.48, 128.03, 260.93],
    'Aksaray': [268.33, 288.65, 278.15, 154.28, 92.14, 33.44, 24.97, 21.63, 22.14, 27.98, 265.79, 411.69],
    'Antalya': [221.24, 230.02, 220.43, 124.95, 55.37, 21.61, 16.33, 14.09, 14.93, 16.94, 41.86, 157.94],
    'Aydın': [273.05, 296.22, 268.08, 160.65, 66.24, 20.84, 16.54, 14.54, 15.23, 16.75, 86.42, 206.50],
    'Bolu': [304.85, 328.37, 287.65, 259.23, 133.49, 64.96, 21.86, 38.76, 26.78, 57.02, 318.92, 420.70],
    'Bursa': [273.84, 287.54, 256.13, 177.50, 92.75, 38.66, 27.18, 25.60, 25.55, 41.81, 183.30, 281.66],
    'Çankırı': [295.44, 311.27, 271.50, 237.18, 125.14, 48.41, 32.95, 25.66, 24.26, 32.95, 317.63, 436.63],
    'Çorum': [280.93, 300.49, 261.70, 227.76, 115.64, 51.15, 33.83, 29.23, 27.79, 33.44, 312.13, 437.06],
    'Erzincan': [326.06, 328.83, 291.95, 185.29, 106.16, 45.87, 29.52, 25.32, 25.74, 36.21, 350.56, 509.43],
    'Karabük': [277.85, 286.60, 251.06, 220.26, 133.30, 46.94, 31.43, 25.45, 24.01, 34.21, 285.43, 395.41],
    'Karaman': [275.47, 298.24, 300.65, 178.90, 101.17, 36.72, 22.98, 20.62, 21.35, 29.82, 264.15, 406.18],
    'Kastamonu': [306.06, 319.48, 281.37, 251.42, 147.39, 63.07, 35.21, 27.79, 26.39, 43.49, 361.17, 470.75],
    'Kırşehir': [262.01, 280.77, 247.66, 208.71, 94.45, 36.07, 24.10, 21.72, 20.83, 26.22, 304.57, 446.86],
    'Kocaeli': [270.62, 301.53, 272.90, 213.68, 127.26, 47.15, 32.67, 26.36, 27.34, 41.04, 136.71, 231.09],
    'Konya': [348.34, 381.40, 357.33, 233.08, 124.71, 44.40, 29.23, 26.30, 26.06, 37.15, 301.56, 454.56],
    'Nevşehir': [296.07, 306.37, 313.06, 192.29, 118.95, 42.33, 25.22, 20.86, 22.38, 36.96, 297.43, 437.94],
    'Niğde': [347.66, 342.02, 364.58, 221.13, 128.01, 39.94, 25.73, 22.87, 24.50, 33.37, 312.17, 445.73],
    'Tekirdağ': [253.00, 256.31, 284.32, 179.25, 108.89, 36.14, 25.08, 24.12, 23.24, 35.11, 172.17, 294.96],
    'Yalova': [213.06, 244.86, 228.71, 197.89, 111.14, 31.62, 42.91, 33.72, 25.78, 27.74, 156.63, 250.86],
    'Yozgat': [272.07, 289.40, 267.31, 242.17, 128.57, 53.88, 32.53, 27.62, 25.67, 33.78, 352.87, 481.86],
  };
  const DENIZLI_K1 = [10.801310, 10.826966, 10.967731, 13.911197, 13.479300, 13.592474, 13.640708, 13.669110, 13.720682, 13.774941, 13.830199, 13.909106];
  const DENIZLI_K2 = [10.801310, 10.826966, 10.967731, 21.286197, 20.854300, 20.967474, 21.015708, 21.044110, 21.095682, 21.149941, 21.205199, 21.284106];
  const DENIZLI_SG = [6.915416, 6.941072, 7.081837, 8.598697, 8.166800, 8.279974, 8.328208, 8.356610, 8.408182, 8.462441, 8.517699, 8.596606];

  const DEFAULT_SETTINGS = {
    city: 'Denizli', calendarPeriod: true, periodDays: 30,
    k1: 13.909106, k2: 21.284106, correction: 1.0, heatValue: 9573.10,
    sehitGazi: false, useOfficialTable: true, subsidyFreePrice: 59.4,
    openStartDate: '', openEndDate: '',
  };
  // Profil adı bilinen bir eve aitse değerler otomatik gelir
  const HOME_SEEDS = {
    UGUR: { correction: 0.978161, heatValue: 9570.16 },
    TUNA: { correction: 0.979342, heatValue: 9573.10 },
    ALPER: { correction: 0.979342, heatValue: 9573.1 },
  };

  /* ---------- tarih yardımcıları (yerel saat, gün başlangıcı) ---------- */
  const sod = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dateOf = (ts) => sod(new Date(ts));
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parseIso = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const daysBetween = (a, b) => Math.round((sod(b) - sod(a)) / DAY);
  const ymOf = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1);
  const ymParts = (ym) => { const [y, m] = ym.split('-').map(Number); return { y, m }; };
  const ymLen = (ym) => { const { y, m } = ymParts(ym); return new Date(y, m, 0).getDate(); };
  const ymAdd = (ym, n) => { const { y, m } = ymParts(ym); const d = new Date(y, m - 1 + n, 1); return ymOf(d); };
  const ymCmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  function addMonths(d, n) {
    const t = new Date(d.getFullYear(), d.getMonth() + n, 1);
    const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
    return new Date(t.getFullYear(), t.getMonth(), Math.min(d.getDate(), last));
  }
  const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const monthName = (ym) => MONTHS[ymParts(ym).m - 1];

  /* ---------- tarife ---------- */
  const round2 = (x) => Math.round(x * 100) / 100;
  const isTiered = (ym) => ymCmp(ym, TIER_START) >= 0;
  const cities = () => Object.keys(CITY_LIMITS);
  const monthlyLimit = (city, ym) => (CITY_LIMITS[city] || CITY_LIMITS['Denizli'])[ymParts(ym).m - 1];
  const dailyLimit = (city, ym) => round2(monthlyLimit(city, ym) / ymLen(ym));
  const heatFactor = (st) => st.heatValue / 9155.0;
  const hasOfficialPrice = (st, ym) => st.useOfficialTable && st.city === 'Denizli' && ymParts(ym).y === 2026;
  function netPrice(ym, tier, st) {
    const t = isTiered(ym) ? tier : 1;
    if (hasOfficialPrice(st, ym)) {
      const i = ymParts(ym).m - 1;
      if (t === 2) return DENIZLI_K2[i];
      return st.sehitGazi ? DENIZLI_SG[i] : DENIZLI_K1[i];
    }
    return t === 2 ? st.k2 : st.k1;
  }
  const gross = (st) => heatFactor(st) * (1 + KDV);
  const unsubsidized = (m3, st) => m3 * st.subsidyFreePrice * st.correction;

  /* ---------- okuma yardımcıları ---------- */
  // Okuma: { id, ts, value, kind }  kind: 0 ara, 1 ilk, 2 son
  const isStart = (r) => r.kind === 1;
  const isEnd = (r) => r.kind === 2;
  const sortR = (all) => all.slice().sort((a, b) => a.ts - b.ts || (b.kind === 2) - (a.kind === 2));

  function dailyUse(readings) {
    const s = sortR(readings);
    if (s.length < 2) return [];
    const map = new Map();
    for (let i = 0; i < s.length - 1; i++) {
      const a = s[i], b = s[i + 1];
      const dt = b.ts - a.ts;
      if (dt <= 0) continue;
      const dv = Math.max(0, b.value - a.value);
      let t = a.ts;
      while (t < b.ts) {
        const d = dateOf(t);
        const next = addDays(d, 1).getTime();
        const end = Math.min(next, b.ts);
        const k = iso(d);
        map.set(k, (map.get(k) || 0) + dv * (end - t) / dt);
        t = end;
      }
    }
    if (!map.size) return [];
    const keys = [...map.keys()].sort();
    const out = [];
    let d = parseIso(keys[0]);
    const last = parseIso(keys[keys.length - 1]);
    while (d <= last) { out.push({ date: d, m3: map.get(iso(d)) || 0 }); d = addDays(d, 1); }
    return out;
  }

  function flaggedStart(sorted) {
    const end = sorted[sorted.length - 1];
    if (!end) return null;
    const c = sorted.slice(0, -1).filter((r) => (isStart(r) || isEnd(r)) && end.ts - r.ts <= 45 * DAY);
    return c.length ? c[c.length - 1] : null;
  }
  function pickStart(sorted, endDate) {
    const f = flaggedStart(sorted);
    if (f) return f;
    const monthStart = new Date(endDate.getFullYear(), endDate.getMonth(), 1).getTime();
    return sorted.slice(0, -1).reduce((best, r) => (!best || Math.abs(r.ts - monthStart) < Math.abs(best.ts - monthStart) ? r : best), null);
  }
  function periodEndFor(startDate, st) {
    if (st.openStartDate === iso(startDate)) {
      const e = parseIso(st.openEndDate);
      if (e && e > startDate) return e;
    }
    return st.calendarPeriod ? addMonths(startDate, 1) : addDays(startDate, Math.min(120, Math.max(1, st.periodDays)));
  }

  function analyze(all, st) {
    const s = sortR(all);
    if (s.length < 2) return null;
    const end = s[s.length - 1];
    const endDate = dateOf(end.ts);
    const start = pickStart(s, endDate);
    if (!start) return null;
    const startDate = dateOf(start.ts);
    let periodEnd = periodEndFor(startDate, st);
    if (end.ts <= start.ts) return null;

    const inP = s.filter((r) => r.ts > start.ts && r.ts <= end.ts).concat([start]).sort((a, b) => a.ts - b.ts);
    const days = dailyUse(inP);
    const closed = periodEnd <= endDate || isEnd(end);
    if (closed) periodEnd = endDate > startDate ? endDate : addDays(endDate, 1);
    const totalDays = daysBetween(startDate, periodEnd);
    const elapsed = (end.ts - start.ts) / DAY;
    const remainingDays = Math.max(0, (periodEnd.getTime() - end.ts) / DAY);
    const used = Math.max(0, end.value - start.value);

    const ref = [...inP].reverse().find((r) => r.ts <= end.ts - 7 * DAY) || start;
    const span = (end.ts - ref.ts) / DAY;
    const avg = Math.max(0, end.value - ref.value) / Math.max(span, 1);

    const dayCount = new Map();
    for (let d = startDate; d < periodEnd; d = addDays(d, 1)) { const ym = ymOf(d); dayCount.set(ym, (dayCount.get(ym) || 0) + 1); }
    const endFrac = Math.min(1, Math.max(0, (end.ts - endDate.getTime()) / DAY));
    const factor = gross(st);
    const elBy = new Map();
    for (let x = startDate; x < endDate; x = addDays(x, 1)) elBy.set(ymOf(x), (elBy.get(ymOf(x)) || 0) + 1);
    elBy.set(ymOf(endDate), (elBy.get(ymOf(endDate)) || 0) + endFrac);
    if (closed) { elBy.clear(); dayCount.forEach((n, ym) => elBy.set(ym, n)); }
    let elTotal = 0; elBy.forEach((v) => (elTotal += v));
    const corr = st.correction;
    const parts = [];
    dayCount.forEach((n, ym) => {
      const usedM = corr * (elTotal > 0 ? used * (elBy.get(ym) || 0) / elTotal : days.filter((u) => ymOf(u.date) === ym).reduce((a, u) => a + u.m3, 0));
      let remM = 0;
      for (let x = endDate; x < periodEnd; x = addDays(x, 1)) if (ymOf(x) === ym) remM += (x.getTime() === endDate.getTime() ? 1 - endFrac : 1);
      const proj = totalDays > 0 ? corr * (used + avg * remainingDays) * n / totalDays : usedM + corr * avg * remM;
      const lim = dailyLimit(st.city, ym) * n;
      const tiered = isTiered(ym);
      const tNow = tiered && usedM > lim ? 2 : 1;
      const tProj = tiered && proj > lim ? 2 : 1;
      parts.push({
        ym, daysInPeriod: n, used: usedM, projected: proj, limit: lim, remainingDays: remM, tiered, tierNow: tNow, tierProjected: tProj,
        costNow: usedM * netPrice(ym, tNow, st) * factor, costProjected: proj * netPrice(ym, tProj, st) * factor,
      });
    });
    const curYm = ymOf(endDate);
    const current = parts.find((p) => p.ym === curYm) || parts[parts.length - 1];
    const sum = (k) => parts.reduce((a, p) => a + p[k], 0);
    let status = 'TIER1';
    if (parts.some((p) => p.tierNow === 2)) status = 'TIER2';
    else if (parts.some((p) => p.tierProjected === 2)) status = 'RISK';
    else if (current.limit > 0 && current.used / current.limit >= 0.85) status = 'NEAR';
    return {
      start, end, startDate, periodEnd, totalDays, elapsedDays: elapsed, remainingDays, used, avgDaily: avg,
      projectedUsed: sum('projected'), costNow: sum('costNow'), costProjected: sum('costProjected'),
      parts, current, status, days, closed,
    };
  }

  /* ---------- faturalar ---------- */
  const nameByEnd = (end) => ymOf(addDays(end, -3));
  const nameByStart = (start) => ymOf(addDays(start, 27));
  // Dönem adı: dönem günlerinin çoğunun düştüğü ay (5 Kas - 4 Ara => Kasım, 4 Ara - 4 Oca => Aralık)
  function nameOf(s, e) {
    const c = new Map();
    for (let d = s; d < e; d = addDays(d, 1)) c.set(ymOf(d), (c.get(ymOf(d)) || 0) + 1);
    let best = ymOf(s), n = -1;
    c.forEach((v, k) => { if (v > n) { n = v; best = k; } });
    return best;
  }

  function billManual(key, s, e, sv, ev, st) {
    const used = Math.max(0, ev - sv);
    const dayCount = new Map();
    for (let d = s; d < e; d = addDays(d, 1)) dayCount.set(ymOf(d), (dayCount.get(ymOf(d)) || 0) + 1);
    let total = 0; dayCount.forEach((n) => (total += n));
    total = Math.max(1, total);
    const parts = [];
    dayCount.forEach((n, ym) => {
      const u = used * st.correction * n / total;
      const lim = dailyLimit(st.city, ym) * n;
      const tiered = isTiered(ym);
      const tier = tiered && u > lim ? 2 : 1;
      const unit = netPrice(ym, tier, st);
      parts.push({ ym, days: n, used: u, limit: lim, tiered, tier, unitNet: unit, net: u * unit * heatFactor(st) });
    });
    const net = parts.reduce((a, p) => a + p.net, 0);
    const kdv = net * KDV;
    return { key, start: s, end: e, startValue: sv, endValue: ev, used, parts, net, kdv, total: net + kdv };
  }

  // Her "son okuma", kendisinden önceki en yakın işaretli okumayla (en çok 45 gün) bir fatura dönemi oluşturur
  function manualPairs(sorted) {
    const flagged = sorted.filter((r) => isStart(r) || isEnd(r));
    const out = [];
    flagged.forEach((last, i) => {
      if (!isEnd(last)) return;
      const prev = flagged.slice(0, i).filter((r) => r.ts < last.ts);
      const first = prev[prev.length - 1];
      if (!first) return;
      if (last.ts - first.ts > 45 * DAY || last.value < first.value) return;
      out.push({ first, last });
    });
    return out;
  }
  function completedBills(all, st) {
    const s = sortR(all);
    return manualPairs(s).map(({ first, last }) => {
      const sd = dateOf(first.ts);
      let ed = dateOf(last.ts);
      if (!(ed > sd)) ed = addDays(sd, 1);
      const b = billManual(iso(sd), sd, ed, first.value, last.value, st);
      b.name = nameOf(sd, ed);
      b.startId = first.id; b.endId = last.id;
      return b;
    }).sort((a, b) => a.start - b.start);
  }


  // Takvim aylarına göre toplam: biten faturalar + açık dönem payları (Android'deki Engine.monthly)
  function monthly(all, st) {
    const factor = gross(st);
    const acc = new Map();
    const add = (ym, used, lim, n, tiered, tier) => {
      const a = acc.get(ym) || { ym, used: 0, limit: 0, days: 0, tier: 1, cost: 0, tiered: false };
      a.used += used; a.limit += lim; a.days += n; a.tiered = a.tiered || tiered;
      if (tier === 2) a.tier = 2;
      a.cost += used * netPrice(ym, tier, st) * factor;
      acc.set(ym, a);
    };
    const bills = completedBills(all, st);
    bills.forEach((b) => b.parts.forEach((x) => add(x.ym, x.used, x.limit, x.days, x.tiered, x.tier)));
    const lastEnd = bills.length ? bills[bills.length - 1].end : null;
    const p = analyze(all, st);
    if (p && (!lastEnd || p.startDate >= lastEnd)) p.parts.forEach((x) => add(x.ym, x.used, x.limit, x.daysInPeriod, x.tiered, x.tierNow));
    return [...acc.values()].sort((a, b) => ymCmp(a.ym, b.ym));
  }

  const api = {
    DAY, KDV, MONTHS, CITY_LIMITS, DEFAULT_SETTINGS, HOME_SEEDS,
    sod, dateOf, addDays, addMonths, iso, parseIso, daysBetween, ymOf, ymParts, ymLen, ymAdd, ymCmp, monthName,
    isTiered, cities, monthlyLimit, dailyLimit, heatFactor, netPrice, gross, unsubsidized,
    dailyUse, flaggedStart, periodEndFor, analyze, billManual, manualPairs, completedBills, monthly, nameByEnd, nameByStart, nameOf, sortR,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
