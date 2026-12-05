// Genel yardımcılar: DOM, tarih, rastgele sayı, dışa aktarım, grafikler.

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

/* ---------- Rastgele (tohumlu) ---------- */
export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
export function rng(seed) {
  let a = (typeof seed === 'string' ? hash(seed) : seed) >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.sec = (arr) => arr[Math.floor(f() * arr.length)];
  f.agirlikli = (arr, w) => {
    let top = 0;
    for (const x of w) top += x;
    let r = f() * top;
    for (let i = 0; i < arr.length; i++) {
      r -= w[i];
      if (r <= 0) return arr[i];
    }
    return arr[arr.length - 1];
  };
  f.poisson = (lam) => {
    if (lam <= 0) return 0;
    if (lam > 40) {
      // normal yaklaşım
      const u = Math.max(1e-9, f()), v = f();
      const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
      return Math.max(0, Math.round(lam + z * Math.sqrt(lam)));
    }
    const L = Math.exp(-lam);
    let k = 0, p = 1;
    do { k++; p *= f(); } while (p > L);
    return k - 1;
  };
  return f;
}

/* ---------- Tarih ---------- */
export const GUN = 86400000;
const p2 = (n) => String(n).padStart(2, '0');
export const gunBasi = (ms) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const fmtTarih = (ms) => { if (ms == null || ms === '') return '—'; const d = new Date(ms); return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()}`; };
export const fmtSaat = (ms) => { const d = new Date(ms); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
export const fmtTarihSaat = (ms) => (ms == null ? '—' : `${fmtTarih(ms)} ${fmtSaat(ms)}`);
export const isoGun = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
export const isoDakika = (ms) => `${isoGun(ms)}T${fmtSaat(ms)}`;
export const isoCoz = (s) => { if (!s) return null; const t = new Date(s.length <= 10 ? s + 'T00:00' : s).getTime(); return Number.isNaN(t) ? null : t; };
export const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const GUNLER = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
// ISO 8601 epidemiyolojik hafta
export function epiHafta(ms) {
  const d = new Date(ms); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const yil = d.getFullYear();
  const h1 = new Date(yil, 0, 4);
  const hafta = 1 + Math.round(((d - h1) / GUN - 3 + ((h1.getDay() + 6) % 7)) / 7);
  return { yil, hafta, etiket: `${yil}-H${p2(hafta)}` };
}
export const haftaBasi = (ms) => { const d = new Date(gunBasi(ms)); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };

export const sayi = (n, ond = 0) => Number(n).toLocaleString('tr-TR', { minimumFractionDigits: ond, maximumFractionDigits: ond });
export const trKarsilastir = (a, b) => String(a).localeCompare(String(b), 'tr', { numeric: true });
export const trKucuk = (s) => String(s ?? '').toLocaleLowerCase('tr');

/* ---------- Bildirim / diyalog ---------- */
export function bildir(mesaj, tur = 'bilgi') {
  let kap = $('#tostlar');
  if (!kap) { kap = el('<div id="tostlar" role="status" aria-live="polite"></div>'); document.body.append(kap); }
  const t = el(`<div class="tost tost-${tur}">${esc(mesaj)}</div>`);
  kap.append(t);
  setTimeout(() => t.classList.add('cik'), 3800);
  setTimeout(() => t.remove(), 4300);
}

export function modal({ baslik, govde, genis = false, dugmeler = [] }) {
  const d = el(`<dialog class="modal ${genis ? 'modal-genis' : ''}">
    <form method="dialog" class="modal-ic">
      <header><h3>${esc(baslik)}</h3><button class="ikon-dugme" value="kapat" aria-label="Kapat">✕</button></header>
      <div class="modal-govde"></div>
      <footer></footer>
    </form></dialog>`);
  const g = $('.modal-govde', d);
  if (typeof govde === 'string') g.innerHTML = govde; else g.append(govde);
  const f = $('footer', d);
  for (const b of dugmeler) {
    const btn = el(`<button type="button" class="dugme ${b.sinif || ''}">${esc(b.ad)}</button>`);
    btn.addEventListener('click', () => { if (b.tikla && b.tikla(d) === false) return; d.close(); });
    f.append(btn);
  }
  if (!dugmeler.length) f.append(el('<button class="dugme" value="kapat">Kapat</button>'));
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
  return d;
}

export function onayla(mesaj, evet = 'Evet') {
  return new Promise((coz) => {
    let sonuc = false;
    const d = modal({
      baslik: 'Onay', govde: `<p>${esc(mesaj)}</p>`,
      dugmeler: [{ ad: 'Vazgeç' }, { ad: evet, sinif: 'birincil', tikla: () => { sonuc = true; } }],
    });
    d.addEventListener('close', () => coz(sonuc));
  });
}

/* ---------- Dışa aktarım ---------- */
export function indir(dosyaAdi, icerik, tip = 'text/csv;charset=utf-8') {
  const blob = new Blob(['﻿' + icerik], { type: tip });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = dosyaAdi;
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
export function csvYap(satirlar) {
  return satirlar.map((r) => r.map((h) => { const s = String(h ?? ''); return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(';')).join('\r\n');
}

/* ---------- Grafikler (SVG) ---------- */
export const RENK = {
  seri: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'],
  kesin: '#257de0', olasi: '#f47230', supheli: '#00b894',
  izgara: '#e7e7e7', eksen: '#c2c2c2', ikincil: '#666666',
  kritik: '#dc3c3d', ciddi: '#f18a59', uyari: '#fbb315', iyi: '#0aac23',
};

function guzelUst(v) {
  if (v <= 5) return 5;
  const us = 10 ** Math.floor(Math.log10(v));
  for (const k of [1, 2, 2.5, 5, 10]) if (v <= k * us) return k * us;
  return 10 * us;
}

let ipucuEl;
function ipucu() {
  if (!ipucuEl) { ipucuEl = el('<div class="ipucu" hidden></div>'); document.body.append(ipucuEl); }
  return ipucuEl;
}
export function ipucuBagla(kok) {
  const t = ipucu();
  kok.addEventListener('pointermove', (e) => {
    const h = e.target.closest('[data-ipucu]');
    if (!h) { t.hidden = true; return; }
    t.innerHTML = h.dataset.ipucu;
    t.hidden = false;
    const r = t.getBoundingClientRect();
    let x = e.clientX + 14, y = e.clientY + 14;
    if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14;
    if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 14;
    t.style.left = x + 'px'; t.style.top = y + 'px';
  });
  kok.addEventListener('pointerleave', () => { t.hidden = true; });
}

/**
 * Yığılmış çubuk grafik (epidemi eğrisi vb.)
 * etiketler: x ekseni etiketleri; seriler: [{ad, renk, deger:[...]}]
 */
export function cubukGrafik({ etiketler, seriler, yukseklik = 220, yBaslik = '', xAdim = null, isaretler = [] }) {
  const W = 760, H = yukseklik, sol = 44, sag = 12, ust = 14, alt = 34;
  const n = etiketler.length;
  const toplam = etiketler.map((_, i) => seriler.reduce((s, r) => s + (r.deger[i] || 0), 0));
  const ymax = guzelUst(Math.max(1, ...toplam));
  const iw = W - sol - sag, ih = H - ust - alt;
  const bw = iw / n;
  const cub = Math.max(1, Math.min(26, bw - 2));
  const y = (v) => ust + ih - (v / ymax) * ih;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="grafik" role="img" aria-label="${esc(yBaslik || 'Grafik')}">`;
  for (let k = 0; k <= 4; k++) {
    const v = (ymax / 4) * k;
    s += `<line x1="${sol}" x2="${W - sag}" y1="${y(v)}" y2="${y(v)}" stroke="${k ? RENK.izgara : RENK.eksen}"/>`;
    s += `<text x="${sol - 6}" y="${y(v) + 4}" text-anchor="end" class="g-etiket">${sayi(v, v % 1 ? 1 : 0)}</text>`;
  }
  const adim = xAdim || Math.ceil(n / 12);
  etiketler.forEach((e, i) => {
    const x0 = sol + i * bw + (bw - cub) / 2;
    let taban = 0;
    const satirlar = seriler.map((r) => `<span class="ip-nokta" style="background:${r.renk}"></span>${esc(r.ad)}: <b>${sayi(r.deger[i] || 0)}</b>`).join('<br>');
    const ip = `<b>${esc(e)}</b><br>${satirlar}${seriler.length > 1 ? `<br>Toplam: <b>${sayi(toplam[i])}</b>` : ''}`;
    seriler.forEach((r) => {
      const v = r.deger[i] || 0;
      if (!v) return;
      const yy = y(taban + v), hh = y(taban) - yy;
      s += `<rect x="${x0.toFixed(1)}" y="${yy.toFixed(1)}" width="${cub.toFixed(1)}" height="${Math.max(0.5, hh - (taban ? 1 : 0)).toFixed(1)}" fill="${r.renk}" rx="${Math.min(2, cub / 3)}"/>`;
      taban += v;
    });
    s += `<rect x="${(sol + i * bw).toFixed(1)}" y="${ust}" width="${bw.toFixed(1)}" height="${ih}" fill="transparent" data-ipucu="${esc(ip)}"/>`;
    if (i % adim === 0) s += `<text x="${(sol + i * bw + bw / 2).toFixed(1)}" y="${H - alt + 15}" text-anchor="middle" class="g-etiket">${esc(e)}</text>`;
  });
  for (const m of isaretler) {
    const x = sol + m.i * bw + bw / 2;
    s += `<g data-ipucu="${esc(m.ipucu || '')}"><line x1="${x}" x2="${x}" y1="${ust}" y2="${ust + ih}" stroke="${m.renk || RENK.kritik}" stroke-dasharray="3 3"/><circle cx="${x}" cy="${ust + 4}" r="5" fill="${m.renk || RENK.kritik}" stroke="#fff" stroke-width="2"/></g>`;
  }
  if (yBaslik) s += `<text x="${sol}" y="10" class="g-etiket">${esc(yBaslik)}</text>`;
  s += '</svg>';
  let lej = '';
  if (seriler.length > 1) lej = `<div class="lejant">${seriler.map((r) => `<span><i style="background:${r.renk}"></i>${esc(r.ad)}</span>`).join('')}</div>`;
  return `<div class="grafik-kap">${lej}${s}</div>`;
}

/**
 * Çizgi grafik: gözlenen seri + isteğe bağlı eşik çizgisi + sinyal işaretleri.
 * noktalar: [{etiket, deger, esik?, sinyal?: 'C1'|'C2'|'C3'|'C4', ipucu?}]
 */
export function cizgiGrafik({ noktalar, yukseklik = 230, yBaslik = '', esikAd = 'Eşik', seriAd = 'Gözlenen', xAdim = null }) {
  const W = 760, H = yukseklik, sol = 44, sag = 14, ust = 16, alt = 34;
  const n = noktalar.length;
  const ymax = guzelUst(Math.max(1, ...noktalar.map((p) => Math.max(p.deger, p.esik || 0))));
  const iw = W - sol - sag, ih = H - ust - alt;
  const x = (i) => sol + (n === 1 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v) => ust + ih - (v / ymax) * ih;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="grafik" role="img" aria-label="${esc(yBaslik || 'Grafik')}">`;
  for (let k = 0; k <= 4; k++) {
    const v = (ymax / 4) * k;
    s += `<line x1="${sol}" x2="${W - sag}" y1="${y(v)}" y2="${y(v)}" stroke="${k ? RENK.izgara : RENK.eksen}"/>`;
    s += `<text x="${sol - 6}" y="${y(v) + 4}" text-anchor="end" class="g-etiket">${sayi(v, v % 1 ? 1 : 0)}</text>`;
  }
  const adim = xAdim || Math.ceil(n / 10);
  noktalar.forEach((p, i) => { if (i % adim === 0) s += `<text x="${x(i).toFixed(1)}" y="${H - alt + 15}" text-anchor="middle" class="g-etiket">${esc(p.etiket)}</text>`; });
  const esikli = noktalar.some((p) => p.esik != null);
  if (esikli) {
    const d = noktalar.map((p, i) => (p.esik == null ? '' : `${i && noktalar[i - 1].esik != null ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.esik).toFixed(1)}`)).join(' ');
    s += `<path d="${d}" fill="none" stroke="${RENK.ikincil}" stroke-width="1.5" stroke-dasharray="5 4"/>`;
  }
  s += `<path d="${noktalar.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.deger).toFixed(1)}`).join(' ')}" fill="none" stroke="${RENK.seri[0]}" stroke-width="2" stroke-linejoin="round"/>`;
  noktalar.forEach((p, i) => {
    if (p.sinyal) {
      const r = sinyalRenk(p.sinyal);
      s += `<circle cx="${x(i).toFixed(1)}" cy="${y(p.deger).toFixed(1)}" r="5.5" fill="${r}" stroke="#fff" stroke-width="2"/>`;
      if (p.sinyal === 'C4' || p.sinyal === 'C3') s += `<text x="${x(i).toFixed(1)}" y="${(y(p.deger) - 10).toFixed(1)}" text-anchor="middle" class="g-etiket g-koyu">${p.sinyal}</text>`;
    }
    const ip = p.ipucu || `<b>${esc(p.etiket)}</b><br>${esc(seriAd)}: <b>${sayi(p.deger)}</b>${p.esik != null ? `<br>${esc(esikAd)}: ${sayi(p.esik, 1)}` : ''}${p.sinyal ? `<br>Sinyal: <b>${p.sinyal}</b>` : ''}`;
    const gw = n === 1 ? iw : iw / (n - 1);
    s += `<rect x="${(x(i) - gw / 2).toFixed(1)}" y="${ust}" width="${gw.toFixed(1)}" height="${ih}" fill="transparent" data-ipucu="${esc(ip)}"/>`;
  });
  if (yBaslik) s += `<text x="${sol}" y="10" class="g-etiket">${esc(yBaslik)}</text>`;
  s += '</svg>';
  const lej = `<div class="lejant"><span><i class="cizgi" style="background:${RENK.seri[0]}"></i>${esc(seriAd)}</span>${esikli ? `<span><i class="cizgi kesik"></i>${esc(esikAd)}</span>` : ''}${['C1', 'C2', 'C3', 'C4'].filter((c) => noktalar.some((p) => p.sinyal === c)).map((c) => `<span><i class="yuvarlak" style="background:${sinyalRenk(c)}"></i>${c} sinyali</span>`).join('')}</div>`;
  return `<div class="grafik-kap">${lej}${s}</div>`;
}

export const sinyalRenk = (c) => ({ C1: '#fbb315', C2: '#f18a59', C3: '#dc3c3d', C4: '#8e1f2a' }[c] || '#9aa3ad');

/** Panel içi küçük zaman serisi (Hızlı Sinyal Takip). */
export function kivilcim(noktalar, { W = 300, H = 70 } = {}) {
  const n = noktalar.length;
  const ymax = Math.max(1, ...noktalar.map((p) => p.deger));
  const x = (i) => 4 + (i / Math.max(1, n - 1)) * (W - 8);
  const y = (v) => H - 6 - (v / ymax) * (H - 20);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="kivilcim" preserveAspectRatio="none" role="img" aria-label="Son ${n} gün başvuru sayısı">`;
  s += `<line x1="0" x2="${W}" y1="${H - 6}" y2="${H - 6}" stroke="${RENK.izgara}"/>`;
  s += `<path d="${noktalar.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.deger).toFixed(1)}`).join(' ')}" fill="none" stroke="${RENK.seri[0]}" stroke-width="1.6" vector-effect="non-scaling-stroke"/>`;
  noktalar.forEach((p, i) => {
    if (p.sinyal === 'C3' || p.sinyal === 'C4' || p.sinyal === 'C2') s += `<circle cx="${x(i).toFixed(1)}" cy="${y(p.deger).toFixed(1)}" r="${p.sinyal === 'C2' ? 3 : 4.5}" fill="${sinyalRenk(p.sinyal)}" stroke="#fff" stroke-width="1.2"><title>${esc(p.etiket)} · ${sayi(p.deger)} başvuru · ${p.sinyal}</title></circle>`;
  });
  return s + '</svg>';
}

/** Yatay çubuk listesi (sıralı büyüklük). */
export function yatayCubuk(ogeler, { renk = RENK.seri[0], birim = '' } = {}) {
  const mx = Math.max(1, ...ogeler.map((o) => o.deger));
  return `<div class="ycubuk">${ogeler.map((o) => `<div class="ycubuk-satir" ${o.ipucu ? `data-ipucu="${esc(o.ipucu)}"` : ''}>
    <span class="ycubuk-ad" title="${esc(o.ad)}">${esc(o.ad)}</span>
    <span class="ycubuk-iz"><i style="width:${Math.max(0.5, (o.deger / mx) * 100).toFixed(1)}%;background:${o.renk || renk}"></i></span>
    <span class="ycubuk-deger">${sayi(o.deger, o.ond || 0)}${birim}</span></div>`).join('')}</div>`;
}

/* Tek tonlu sıralı renk (kırmızı): İZCİ pivot çıktısındaki ısı renklendirmeye benzer. */
export function isiRenk(oran) {
  if (!(oran > 0)) return { bg: '#ffffff', fg: '#191919' };
  const t = Math.min(1, oran);
  const a = [255, 236, 234], b = [222, 40, 44];
  const k = Math.pow(t, 0.75);
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * k));
  return { bg: `rgb(${c.join(',')})`, fg: k > 0.62 ? '#ffffff' : '#191919' };
}
export function maviRenk(oran) {
  const adim = ['#eef5fe', '#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#1b64be', '#0e3d7e'];
  if (!(oran > 0)) return '#f3f4f6';
  return adim[Math.min(adim.length - 1, Math.floor(Math.min(0.9999, oran) * adim.length))];
}

/* Durum değişikliklerini (menü rozetleri, görev paneli) duyurur. */
export const degisti = () => document.dispatchEvent(new CustomEvent('izci:degisti'));
