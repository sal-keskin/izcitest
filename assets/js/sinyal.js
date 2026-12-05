// Sendromik sürveyans: kurgusal günlük başvuru serileri ve C1–C4 sinyal hesabı.
//
// C1, C2, C3: ABD CDC "Early Aberration Reporting System (EARS)" algoritmalarının
//   yayımlanmış tanımları (Hutwagner ve ark.) esas alınmıştır.
//   C1: taban = t-7 … t-1 (7 gün);  istatistik = (x_t − ort) / ss ;  sinyal ≥ 3
//   C2: taban = t-9 … t-3 (2 gün gecikmeli 7 gün);                sinyal ≥ 3
//   C3: son 3 günün (t, t-1, t-2) max(0, C2 − 1) toplamı;         sinyal ≥ 2
// C4: Resmî tanımı kamuya açık kaynaklarda bulunamadı. Bu simülasyonda VARSAYIM olarak
//   "C3 sinyalinin art arda N gün (varsayılan 2) sürmesi" C4 kabul edilir; Ayarlar'dan değiştirilebilir.
import { ILLER, IL, ilceler, kurumlar, durum, kaydet, merkezIlce, MAHALLE, bugun } from './veri.js';
import { rng, hash, GUN, fmtTarih, isoGun } from './util.js';

export const SENDROMLAR = [
  { k: 'abe', ad: 'Akut Barsak Enfeksiyonu', kisa: 'ABE', oran: 16, tepe: 8, gen: 0.35, icd: [['A09', 'Enfeksiyöz kaynaklı olduğu tahmin edilen ishal ve gastroenterit', 58], ['K52', 'Enfektif olmayan gastroenterit ve kolit, diğer', 22], ['R11', 'Bulantı ve kusma', 10], ['A08.4', 'Viral barsak enfeksiyonu, tanımlanmamış', 7], ['A04.9', 'Bakteriyel barsak enfeksiyonu, tanımlanmamış', 3]] },
  { k: 'sye', ad: 'Solunum Yolu Enfeksiyonu', kisa: 'SYE', oran: 48, tepe: 1, gen: 0.55, icd: [['J06.9', 'Akut üst solunum yolu enfeksiyonu, tanımlanmamış', 55], ['J11', 'İnfluenza, virüs tanımlanmamış', 15], ['J20.9', 'Akut bronşit, tanımlanmamış', 14], ['J18.9', 'Pnömoni, tanımlanmamış', 8], ['R05', 'Öksürük', 8]] },
  { k: 'dokuntu', ad: 'Ateşli Döküntülü Hastalık', kisa: 'ADH', oran: 1.3, tepe: 4, gen: 0.4, icd: [['B09', 'Viral enfeksiyon, deri ve müköz membran lezyonlu, tanımlanmamış', 45], ['R21', 'Döküntü ve diğer spesifik olmayan deri döküntüsü', 35], ['R50.9', 'Ateş, tanımlanmamış', 20]] },
  { k: 'sarilik', ad: 'Akut Sarılık', kisa: 'SAR', oran: 0.5, tepe: 10, gen: 0.3, icd: [['R17', 'Sarılık, tanımlanmamış', 50], ['B19', 'Viral hepatit, tanımlanmamış', 40], ['B15.9', 'Akut hepatit A, hepatik koma olmadan', 10]] },
];
export const S = Object.fromEntries(SENDROMLAR.map((s) => [s.k, s]));
export const GUN_SAYISI = 60; // seri uzunluğu (bugün dahil)
export const DUZEYLER = ['C1', 'C2', 'C3', 'C4'];

export const VARSAYILAN_AYAR = { esikC1: 3, esikC2: 3, esikC3: 2, c4Ardisik: 2, asgariVaka: 5, ssTaban: 1 };
export const ayar = () => ({ ...VARSAYILAN_AYAR, ...(durum.sinyalAyar || {}) });
export function ayarKaydet(a) { durum.sinyalAyar = a; kaydet(); onbellek = {}; }

/* ---- Kurgusal olaylar (başvuru artışları) ---- */
function olaylar() {
  const r = rng(771);
  const l = [];
  const ilK = durum.rol?.il || '06';
  // Eğitim senaryosu: seçilen ilin merkez ilçesinde su kaynaklı ABE artışı (C4'e ulaşır)
  l.push({ il: ilK, ilce: merkezIlce(ilK), s: 'abe', bas: 4, carpan: [1.5, 2.2, 3.0, 3.6, 3.3], tur: 'kume', mahalle: ['Çamlık', 'Esentepe'] });
  // Kodlama kaynaklı yapay artış (bir kurumda K52 kodunun yoğun kullanımı)
  const ikinci = ilceler(ilK)[Math.min(1, ilceler(ilK).length - 1)].ad;
  l.push({ il: ilK, ilce: ikinci, s: 'abe', bas: 9, carpan: [2.1, 2.6, 2.4, 1.2], tur: 'kodlama' });
  const turler = ['kume', 'kume', 'yaygin', 'kodlama'];
  for (let i = 0; i < 16; i++) {
    const il = r.agirlikli(ILLER, ILLER.map((x) => x.nufus)).k;
    const ilc = ilceler(il);
    const ilce = r.sec(ilc.slice(0, Math.max(1, Math.ceil(ilc.length / 2)))).ad;
    const s = r.agirlikli(SENDROMLAR, [5, 4, 2, 1.5]).k;
    const sure = r.int(3, 6);
    const tepe = 1.8 + r() * 1.8;
    const carpan = Array.from({ length: sure }, (_, j) => 1 + (tepe - 1) * Math.sin(((j + 1) / (sure + 1)) * Math.PI) * 1.15);
    l.push({ il, ilce, s, bas: r.int(sure - 1, 30), carpan, tur: r.sec(turler), mahalle: [r.sec(MAHALLE), r.sec(MAHALLE)] });
  }
  return l;
}

let onbellek = {};
function hazirla() {
  const anahtar = `${durum.anchor}|${durum.rol?.il || '06'}`;
  if (onbellek.anahtar === anahtar) return onbellek;
  onbellek = { anahtar, olaylar: olaylar(), seri: new Map(), sinyal: new Map() };
  return onbellek;
}

function mevsim(s, ms) {
  const ay = new Date(ms).getMonth() + 1 + new Date(ms).getDate() / 30;
  return 1 + s.gen * Math.cos(((ay - s.tepe) / 12) * 2 * Math.PI);
}
const HAFTA_ETKI = [0.62, 1.22, 1.1, 1.05, 1.02, 1.0, 0.7]; // Paz..Cmt

/** İlçe düzeyi günlük başvuru serisi (GUN_SAYISI uzunluğunda; son eleman bugün). */
export function ilceSeri(ilK, ilceAd, sk) {
  const o = hazirla();
  const a = `${sk}|${ilK}|${ilceAd}`;
  if (o.seri.has(a)) return o.seri.get(a);
  const s = S[sk];
  const ilce = ilceler(ilK).find((x) => x.ad === ilceAd);
  const r = rng(hash(a));
  const olay = o.olaylar.filter((e) => e.il === ilK && e.ilce === ilceAd && e.s === sk);
  const dizi = new Array(GUN_SAYISI);
  for (let i = 0; i < GUN_SAYISI; i++) {
    const geri = GUN_SAYISI - 1 - i;
    const ms = bugun() - geri * GUN;
    let lam = (ilce.nufus / 100000) * s.oran * mevsim(s, ms) * HAFTA_ETKI[new Date(ms).getDay()];
    for (const e of olay) {
      const j = e.bas - geri;
      if (j >= 0 && j < e.carpan.length) lam *= e.carpan[j];
    }
    dizi[i] = r.poisson(lam);
  }
  o.seri.set(a, dizi);
  return dizi;
}
export function ilSeri(ilK, sk) {
  const o = hazirla();
  const a = `${sk}|${ilK}|*`;
  if (o.seri.has(a)) return o.seri.get(a);
  const dizi = new Array(GUN_SAYISI).fill(0);
  for (const ilce of ilceler(ilK)) { const d = ilceSeri(ilK, ilce.ad, sk); for (let i = 0; i < GUN_SAYISI; i++) dizi[i] += d[i]; }
  o.seri.set(a, dizi);
  return dizi;
}
export const seriGetir = (ilK, ilceAd, sk) => (ilceAd && ilceAd !== '*' ? ilceSeri(ilK, ilceAd, sk) : ilSeri(ilK, sk));
export const gunMs = (i) => bugun() - (GUN_SAYISI - 1 - i) * GUN;

/** EARS C1–C3 (+ varsayımsal C4) hesabı. Her gün için ayrıntı döndürür. */
export function earsHesapla(x, a = ayar()) {
  const n = x.length;
  const ort = (l) => l.reduce((s, v) => s + v, 0) / l.length;
  const ss = (l, m) => Math.sqrt(l.reduce((s, v) => s + (v - m) ** 2, 0) / (l.length - 1));
  const c2ham = new Array(n).fill(0);
  const out = [];
  let c3Ardisik = 0;
  for (let t = 0; t < n; t++) {
    const d = { x: x[t], c1: null, c2: null, c3: null, beklenen: null, esik: null, duzey: null, bayrak: [] };
    if (t >= 7) {
      const b1 = x.slice(t - 7, t), m1 = ort(b1), s1 = Math.max(a.ssTaban, ss(b1, m1));
      d.c1 = (x[t] - m1) / s1;
    }
    if (t >= 9) {
      const b2 = x.slice(t - 9, t - 2), m2 = ort(b2), s2 = Math.max(a.ssTaban, ss(b2, m2));
      d.c2 = (x[t] - m2) / s2; c2ham[t] = d.c2;
      d.beklenen = m2; d.esik = m2 + a.esikC2 * s2;
    }
    if (t >= 11) d.c3 = Math.max(0, c2ham[t] - 1) + Math.max(0, c2ham[t - 1] - 1) + Math.max(0, c2ham[t - 2] - 1);
    const yeter = x[t] >= a.asgariVaka;
    if (yeter && d.c1 != null && d.c1 >= a.esikC1) d.bayrak.push('C1');
    if (yeter && d.c2 != null && d.c2 >= a.esikC2) d.bayrak.push('C2');
    const c3 = yeter && d.c3 != null && d.c3 >= a.esikC3;
    if (c3) { d.bayrak.push('C3'); c3Ardisik++; } else c3Ardisik = 0;
    if (c3 && c3Ardisik >= a.c4Ardisik) d.bayrak.push('C4');
    d.duzey = d.bayrak.length ? d.bayrak[d.bayrak.length - 1] : null;
    out.push(d);
  }
  return out;
}

export function analiz(ilK, ilceAd, sk) {
  const o = hazirla();
  const a = `${sk}|${ilK}|${ilceAd || '*'}`;
  if (!o.sinyal.has(a)) o.sinyal.set(a, earsHesapla(seriGetir(ilK, ilceAd, sk)));
  return o.sinyal.get(a);
}

/** Grafik için nokta dizisi (son `gun` gün). */
export function noktalar(ilK, ilceAd, sk, gun = 30) {
  const an = analiz(ilK, ilceAd, sk);
  return an.slice(-gun).map((d, j) => {
    const i = an.length - gun + j;
    const ms = gunMs(i);
    return { etiket: fmtTarih(ms).slice(0, 5), ms, deger: d.x, esik: d.esik, sinyal: d.duzey, d };
  });
}

const duzeyNo = (c) => (c ? DUZEYLER.indexOf(c) + 1 : 0);

/**
 * Aktif sinyaller: son `pencere` gün içinde en az bir sinyal üreten birim–sendrom çiftleri.
 * birimler: [{il, ilce}] (ilce '*' ise il toplamı)
 */
export function aktifSinyaller(birimler, { pencere = 7, sendromlar = SENDROMLAR.map((s) => s.k) } = {}) {
  const l = [];
  for (const b of birimler) {
    for (const sk of sendromlar) {
      const an = analiz(b.il, b.ilce, sk);
      const son = an.slice(-pencere);
      let enYuksek = null, sonGun = -1;
      son.forEach((d, j) => { if (d.duzey) { sonGun = j; if (duzeyNo(d.duzey) > duzeyNo(enYuksek)) enYuksek = d.duzey; } });
      if (!enYuksek) continue;
      // epizodun başlangıcı: geriye doğru en fazla 1 gün boşlukla
      let ilk = an.length - pencere + sonGun, bosluk = 0;
      for (let i = ilk - 1; i >= 0; i--) { if (an[i].duzey) { ilk = i; bosluk = 0; } else if (++bosluk > 1) break; }
      const iSon = an.length - pencere + sonGun;
      const d = an[iSon];
      const id = `${sk}|${b.il}|${b.ilce || '*'}|${isoGun(gunMs(ilk))}`;
      l.push({
        id, il: b.il, ilce: b.ilce || '*', s: sk, duzey: enYuksek, sonDuzey: d.duzey, guncel: son[son.length - 1].duzey,
        ilkMs: gunMs(ilk), sonMs: gunMs(iSon), iSon, gozlenen: d.x, beklenen: d.beklenen, c1: d.c1, c2: d.c2, c3: d.c3,
        zincir: son.map((z) => z.duzey), deger: durum.sinyal[id] || null,
      });
    }
  }
  l.sort((a, b) => duzeyNo(b.duzey) - duzeyNo(a.duzey) || b.sonMs - a.sonMs || (b.c2 || 0) - (a.c2 || 0));
  return l;
}

export function sinyalBul(id) {
  const [sk, il, ilce] = id.split('|');
  return aktifSinyaller([{ il, ilce }], { pencere: 14, sendromlar: [sk] }).find((x) => x.id === id)
    || aktifSinyaller([{ il, ilce }], { pencere: GUN_SAYISI - 12, sendromlar: [sk] }).find((x) => x.id === id);
}

export const SINYAL_DURUM = {
  yeni: 'Yeni', inceleniyor: 'İnceleniyor', izlem: 'İzleme alındı', salgin: 'Salgın incelemesi başlatıldı', kapali: 'Kapatıldı – tehdit yok', yapay: 'Kapatıldı – veri/kodlama kaynaklı',
};
export function sinyalDegerKaydet(id, deger) { durum.sinyal[id] = deger; kaydet(); }

/**
 * Sinyale ait başvuruların anonim satır listesi ("C4 Sinyal Vakaları").
 * Sendromik sürveyans verisi kimliksizdir (bkz. ECDC 2025 ülke ziyareti raporu).
 */
export function sinyalBasvurulari(sig, gunSay = 3) {
  const o = hazirla();
  const s = S[sig.s];
  const an = analiz(sig.il, sig.ilce, sig.s);
  const olay = o.olaylar.find((e) => e.il === sig.il && e.s === sig.s && (sig.ilce === '*' || e.ilce === sig.ilce) && (GUN_SAYISI - 1 - sig.iSon) <= e.bas && (GUN_SAYISI - 1 - sig.iSon) > e.bas - e.carpan.length - 1);
  const tur = olay?.tur || 'rastlanti';
  const ilceAd = sig.ilce === '*' ? (olay?.ilce || merkezIlce(sig.il)) : sig.ilce;
  const kl = kurumlar(sig.il, ilceAd);
  const r = rng(hash(sig.id));
  const satirlar = [];
  for (let g = Math.max(0, sig.iSon - gunSay + 1); g <= sig.iSon; g++) {
    const n = an[g].x;
    const fazla = Math.max(0, n - Math.round(an[g].beklenen ?? n));
    for (let i = 0; i < n; i++) {
      const olayli = i < fazla && tur !== 'rastlanti';
      let icd = r.agirlikli(s.icd, s.icd.map((x) => x[2]));
      let kurum = r.agirlikli(kl, kl.map((k) => k.w));
      let mahalle = r.sec(MAHALLE);
      let yas = r() < 0.3 ? r.int(0, 14) : r() < 0.85 ? r.int(15, 64) : r.int(65, 90);
      if (olayli && tur === 'kodlama') { icd = s.icd[1]; kurum = kl[0]; }
      if (olayli && tur === 'kume') { mahalle = r() < 0.7 ? olay.mahalle[0] : olay.mahalle[1]; if (r() < 0.5) yas = r.int(3, 16); }
      satirlar.push({
        ms: gunMs(g) + r.int(0, 23 * 60 + 59) * 60000, ilce: ilceAd, mahalle, kurum: kurum.ad, kurumTip: kurum.tip,
        icd: icd[0], icdAd: icd[1], yas, cins: r() < 0.5 ? 'E' : 'K',
        yatis: r() < (olayli && tur === 'kume' ? 0.08 : 0.02) ? 'Evet' : 'Hayır',
      });
    }
  }
  satirlar.sort((a, b) => a.ms - b.ms);
  return { satirlar, tur };
}

/** Rolün izlediği birimler. */
export function rolBirimleri(rol = durum.rol, { ilDuzeyi = null } = {}) {
  if (!rol) return [];
  if (rol.tip === 'bakanlik') {
    if (ilDuzeyi) return ilceler(ilDuzeyi).map((x) => ({ il: ilDuzeyi, ilce: x.ad }));
    return ILLER.map((il) => ({ il: il.k, ilce: '*' }));
  }
  if (rol.tip === 'il') return [{ il: rol.il, ilce: '*' }, ...ilceler(rol.il).map((x) => ({ il: rol.il, ilce: x.ad }))];
  return [{ il: rol.il, ilce: rol.ilce }];
}
export const birimAd = (b) => (b.ilce === '*' ? `${IL[b.il].ad} (il geneli)` : `${IL[b.il].ad} / ${b.ilce}`);
