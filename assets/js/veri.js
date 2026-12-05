// Referans tanımlar, kurgusal (sentetik) veri üretimi ve tarayıcıda saklanan simülasyon durumu.
// DİKKAT: Bu dosyadaki tüm vaka, kişi ve kurum kayıtları rastgele üretilir; gerçek kişi/kurumla ilgisi yoktur.
import { ILLER } from '../data/geo.js';
import { rng, hash, GUN, gunBasi, epiHafta } from './util.js';

export { ILLER };
export const IL = Object.fromEntries(ILLER.map((i) => [i.k, i]));
export const ilAd = (k) => IL[k]?.ad ?? k;

/* ------------------------------------------------------------------ */
/* Hastalık kataloğu                                                   */
/* vif/tif: İZCİ'de Vaka / Temaslı İnceleme Formu olan hastalıklar     */
/*   (kaynak: HSGM – Klimik 2026 sunumu, "İZCİ-Vaka/Temaslı İnceleme   */
/*   Formları" tablosu).                                               */
/* teyit: "teyit gerektiren (özellikli) bildirim" — hangi hastalıkların */
/*   teyit gerektirdiği kamuya açık kaynaklarda listelenmediğinden     */
/*   bu işaret SİMÜLASYON VARSAYIMIDIR.                                */
/* yillik: simülasyondaki yıllık ülke geneli bildirim sayısı (kurgusal; */
/*   gerçek insidansı yansıtmaz).                                      */
/* ------------------------------------------------------------------ */
const DOGU = ['04', '12', '13', '21', '23', '24', '25', '30', '36', '44', '47', '49', '56', '62', '63', '65', '72', '73', '75', '76', '02', '27', '46', '79'];
const GDOGU = ['63', '21', '47', '27', '02', '01', '31', '80', '33', '46', '72', '56', '73', '79'];
const ICAN = ['60', '58', '19', '66', '40', '18', '37', '05', '55', '29', '69', '38', '71'];
const BUYUK = ['34', '06', '35', '07', '16', '01', '33', '41'];

export const HASTALIKLAR = [
  { k: 'sucicegi', ad: 'Suçiçeği (Varisella)', icd: 'B01', ek1: 62, yillik: 900, tepe: 4, gen: 0.6, yas: 'cocuk', vif: 1, tip: [0, 88, 12], ink: 21 },
  { k: 'kuduzrt', ad: 'Kuduz riskli temas', icd: 'Z20.3', ek1: 44, yillik: 700, tepe: 7, gen: 0.25, yas: 'genel', tip: [0, 0, 100] },
  { k: 'bruselloz', ad: 'Bruselloz', icd: 'A23', ek1: 7, yillik: 520, tepe: 6, gen: 0.5, yas: 'eriskin', vif: 1, bolge: [DOGU, 4], tip: [0, 55, 45] },
  { k: 'sifiliz', ad: 'Sifiliz', icd: 'A51', ek1: 59, yillik: 260, yas: 'genceriskin', vif: 1, bolge: [BUYUK, 2], tip: [0, 45, 55] },
  { k: 'kizamik', ad: 'Kızamık', icd: 'B05', ek1: 39, yillik: 220, tepe: 3, gen: 0.7, yas: 'cocuk', vif: 1, teyit: 1, tip: [38, 30, 32], ink: 21 },
  { k: 'sarkcibani', ad: 'Şark çıbanı (Kutanöz leishmaniasis)', icd: 'B55.1', ek1: 64, yillik: 180, tepe: 11, gen: 0.3, yas: 'genel', bolge: [GDOGU, 9], tip: [0, 40, 60] },
  { k: 'hepb', ad: 'Hepatit B', icd: 'B16', ek1: 26, yillik: 160, yas: 'eriskin', vif: 1, tip: [0, 0, 100] },
  { k: 'rotavirus', ad: 'Rotavirüs enfeksiyonu', icd: 'A08.0', ek1: 53, yillik: 160, tepe: 1, gen: 0.7, yas: 'bebek', lab: 1, tip: [0, 0, 100] },
  { k: 'bogmaca', ad: 'Boğmaca', icd: 'A37', ek1: 5, yillik: 150, tepe: 8, gen: 0.35, yas: 'bebek', vif: 1, teyit: 1, tip: [0, 60, 40], ink: 21 },
  { k: 'salmonella', ad: 'Salmonella spp. enfeksiyonu', icd: 'A02', ek1: 54, yillik: 150, tepe: 7, gen: 0.6, yas: 'genel', lab: 1, tip: [0, 10, 90] },
  { k: 'hepa', ad: 'Hepatit A', icd: 'B15', ek1: 25, yillik: 140, tepe: 10, gen: 0.4, yas: 'cocuk', tip: [0, 12, 88], bolge: [GDOGU, 2.5], ink: 50 },
  { k: 'kabakulak', ad: 'Kabakulak', icd: 'B26', ek1: 35, yillik: 110, tepe: 3, gen: 0.4, yas: 'cocuk', tip: [0, 85, 15], ink: 25 },
  { k: 'gonore', ad: 'Gonore', icd: 'A54', ek1: 23, yillik: 90, yas: 'genceriskin', bolge: [BUYUK, 2], tip: [0, 50, 50] },
  { k: 'giardia', ad: 'Giardia intestinalis enfeksiyonu', icd: 'A07.1', ek1: 22, yillik: 90, tepe: 8, gen: 0.3, yas: 'cocuk', lab: 1, tip: [0, 0, 100] },
  { k: 'ekinokokkoz', ad: 'Ekinokokkoz', icd: 'B67', ek1: 18, yillik: 90, yas: 'eriskin', bolge: [DOGU, 2.5], tip: [0, 50, 50] },
  { k: 'iph', ad: 'İnvaziv pnömokokal hastalıklar', icd: 'A40.3', ek1: 34, yillik: 80, tepe: 1, gen: 0.45, yas: 'uclar', vif: 1, tif: 1, teyit: 1, tip: [0, 35, 65], olum: 0.08 },
  { k: 'campylobacter', ad: 'Campylobacter spp. enfeksiyonu', icd: 'A04.5', ek1: 8, yillik: 70, tepe: 7, gen: 0.5, yas: 'cocuk', lab: 1, tip: [0, 0, 100] },
  { k: 'hepc', ad: 'Hepatit C', icd: 'B17.1', ek1: 27, yillik: 60, yas: 'eriskin', tip: [0, 0, 100] },
  { k: 'toksoplazmoz', ad: 'Toksoplazmoz', icd: 'B58', ek1: 67, yillik: 60, yas: 'genceriskin', vif: 1, tip: [0, 0, 100] },
  { k: 'norovirus', ad: 'Norovirüs enfeksiyonu', icd: 'A08.1', ek1: 51, yillik: 60, tepe: 12, gen: 0.5, yas: 'genel', lab: 1, tip: [0, 20, 80] },
  { k: 'amip', ad: 'Entamoeba histolytica (amipli dizanteri)', icd: 'A06', ek1: 19, yillik: 50, tepe: 8, gen: 0.4, yas: 'genel', lab: 1, bolge: [GDOGU, 3], tip: [0, 0, 100] },
  { k: 'sitma', ad: 'Sıtma', icd: 'B54', ek1: 58, yillik: 45, tepe: 8, gen: 0.3, yas: 'eriskin', teyit: 1, bolge: [BUYUK, 3], tip: [0, 0, 100], ithal: 0.9 },
  { k: 'imh', ad: 'İnvaziv meningokokal hastalık', icd: 'A39', ek1: 33, yillik: 45, tepe: 2, gen: 0.45, yas: 'cocukgenc', vif: 1, tif: 1, teyit: 1, tip: [0, 40, 60], olum: 0.1, ink: 10 },
  { k: 'shigella', ad: 'Shigella spp. enfeksiyonu', icd: 'A03', ek1: 57, yillik: 40, tepe: 8, gen: 0.5, yas: 'cocuk', lab: 1, tip: [0, 10, 90] },
  { k: 'lejyoner', ad: 'Lejyoner hastalığı', icd: 'A48.1', ek1: 45, yillik: 40, tepe: 8, gen: 0.5, yas: 'yasli', vif: 1, teyit: 1, bolge: [['07', '48', '09', '35'], 5], tip: [0, 25, 75], olum: 0.07 },
  { k: 'konjsifiliz', ad: 'Konjenital sifiliz', icd: 'A50', ek1: 61, yillik: 35, yas: 'yenidogan', vif: 1, teyit: 1, tip: [18, 42, 40] },
  { k: 'tifo', ad: 'Salmonella Typhi enfeksiyonu (Tifo)', icd: 'A01.0', ek1: 55, yillik: 35, tepe: 8, gen: 0.5, yas: 'genel', vif: 1, teyit: 1, bolge: [GDOGU, 3], tip: [0, 60, 40] },
  { k: 'bnv', ad: 'Batı Nil virüsü enfeksiyonu', icd: 'A92.3', ek1: 4, yillik: 30, tepe: 9, gen: 0.95, yas: 'yasli', teyit: 1, bolge: [['34', '22', '39', '59', '35', '45', '01'], 6], tip: [0, 35, 65], olum: 0.06 },
  { k: 'kizamikcik', ad: 'Kızamıkçık', icd: 'B06', ek1: 40, yillik: 25, tepe: 4, gen: 0.5, yas: 'cocuk', vif: 1, teyit: 1, tip: [45, 35, 20], ink: 23 },
  { k: 'sarbon', ad: 'Şarbon', icd: 'A22', ek1: 63, yillik: 25, tepe: 8, gen: 0.5, yas: 'eriskin', teyit: 1, bolge: [DOGU, 8], tip: [0, 55, 45] },
  { k: 'ihi', ad: 'İnvaziv Haemophilus influenzae hastalıkları', icd: 'A41.3', ek1: 32, yillik: 20, tepe: 1, gen: 0.4, yas: 'bebek', vif: 1, tif: 1, teyit: 1, tip: [0, 35, 65], ink: 10 },
  { k: 'qatesi', ad: 'Q ateşi', icd: 'A78', ek1: 52, yillik: 20, tepe: 5, gen: 0.4, yas: 'eriskin', bolge: [ICAN, 3], tip: [0, 50, 50] },
  { k: 'lyme', ad: 'Lyme hastalığı', icd: 'A69.2', ek1: 49, yillik: 15, tepe: 6, gen: 0.6, yas: 'eriskin', tip: [0, 55, 45] },
  { k: 'leptospiroz', ad: 'Leptospiroz', icd: 'A27', ek1: 47, yillik: 12, tepe: 8, gen: 0.5, yas: 'eriskin', tip: [0, 50, 50] },
  { k: 'tetanoz', ad: 'Tetanoz', icd: 'A35', ek1: 65, yillik: 10, yas: 'yasli', vif: 1, teyit: 1, tip: [0, 100, 0], olum: 0.2 },
  { k: 'kalaazar', ad: 'Kala-azar (Visseral leishmaniasis)', icd: 'B55.0', ek1: 36, yillik: 8, yas: 'cocuk', vif: 1, teyit: 1, tip: [0, 30, 70] },
  { k: 'botulismus', ad: 'Botulismus, besin kaynaklı', icd: 'A05.1', ek1: 6, yillik: 6, tepe: 9, gen: 0.4, yas: 'eriskin', teyit: 1, tip: [0, 70, 30], olum: 0.1 },
  { k: 'sspe', ad: 'Subakut sklerozan panensefalit', icd: 'A81.1', ek1: 60, yillik: 4, yas: 'cocukgenc', vif: 1, teyit: 1, tip: [0, 50, 50] },
  { k: 'lepra', ad: 'Lepra', icd: 'A30', ek1: 46, yillik: 3, yas: 'yasli', vif: 1, teyit: 1, tip: [0, 0, 100] },
  { k: 'difteri', ad: 'Difteri', icd: 'A36', ek1: 16, yillik: 2, yas: 'cocuk', vif: 1, tif: 1, teyit: 1, tip: [0, 80, 20], ink: 10 },
];
export const H = Object.fromEntries(HASTALIKLAR.map((h) => [h.k, h]));

// Kendi bildirim sistemi olan hastalıklar (İZCİ dışında izlenir) — kaynak: Klimik 2026 sunumu, ECDC 2025 raporu.
export const OZEL_SISTEMLER = [
  { ad: 'Kırım Kongo Kanamalı Ateşi', sistem: 'KKKA Bilgi Sistemi', ek1: 38 },
  { ad: 'Tularemi', sistem: 'Tularemi Bilgi Sistemi', ek1: 70 },
  { ad: 'Tüberküloz', sistem: 'Ulusal Tüberküloz Sistemi (UTS)', ek1: 71 },
  { ad: 'İnfluenza', sistem: 'İnfluenza Sürveyans Sistemi (HSYS)', ek1: 31 },
  { ad: 'HIV enfeksiyonu / AIDS', sistem: 'HIV/AIDS Bilgi Sistemi (HABS) – kodlu bildirim', ek1: 30 },
  { ad: 'Sağlık hizmeti ilişkili enfeksiyonlar', sistem: 'İNFLİNE', ek1: 79 },
];

export const VAKA_TIPI = { S: 'Şüpheli Vaka', O: 'Olası Vaka', K: 'Kesin Vaka' };
export const TEYIT = { gerekmez: 'Teyit gerekmez', bekliyor: 'Teyit bekliyor', teyitli: 'Teyit edildi', hatali: 'Hatalı tanı kodu' };
export const INCELEME = { gerekmez: 'Form yok', bekliyor: 'İnceleme bekliyor', devam: 'İnceleme sürüyor', tamam: 'İnceleme tamamlandı' };
export const ROL_AD = { bakanlik: 'Bakanlık (HSGM)', il: 'İl Sağlık Müdürlüğü', ilce: 'İlçe Sağlık Müdürlüğü / TSM', hastane: 'Hastane Sürveyans Birimi' };

/* ------------------------------------------------------------------ */
/* Kalıcı durum (localStorage)                                          */
/* ------------------------------------------------------------------ */
const ANAHTAR = 'izci-sim.v1';
function bosDurum() {
  return { anchor: gunBasi(Date.now()), rol: null, duzeltme: {}, yeni: [], sinyal: {}, sinyalAyar: null, gunluk: {}, senaryo: {}, sayac: 1 };
}
export let durum = bosDurum();
try {
  const s = JSON.parse(localStorage.getItem(ANAHTAR) || 'null');
  if (s && s.anchor) durum = { ...bosDurum(), ...s };
} catch { /* yoksay */ }

export function kaydet() {
  try { localStorage.setItem(ANAHTAR, JSON.stringify(durum)); } catch { /* depolama kapalı olabilir */ }
}
export function sifirla() {
  const rol = durum.rol;
  durum = bosDurum();
  durum.rol = rol;
  kaydet();
  onbellek = null;
}
export const bugun = () => durum.anchor;
export const simdi = () => durum.anchor + (Date.now() - gunBasi(Date.now()));

/* ------------------------------------------------------------------ */
/* İlçe ağırlıkları ve kurgusal kurumlar                                */
/* ------------------------------------------------------------------ */
const ilceBilgi = {};
export function ilceler(ilK) {
  if (ilceBilgi[ilK]) return ilceBilgi[ilK];
  const il = IL[ilK];
  const sirali = il.ilceler.map((ad) => ({ ad, h: hash(ilK + ad) })).sort((a, b) => (b.ad === 'Merkez') - (a.ad === 'Merkez') || a.h - b.h);
  const liste = sirali.map((x, i) => ({ ad: x.ad, w: 1 / Math.pow(i + 1, 0.85) }));
  const top = liste.reduce((s, x) => s + x.w, 0);
  liste.forEach((x) => { x.pay = x.w / top; x.nufus = Math.round(il.nufus * x.pay); });
  ilceBilgi[ilK] = liste; // ağırlığa göre azalan sırada; ilk ilçe "merkez" kabul edilir
  return liste;
}
export const merkezIlce = (ilK) => ilceler(ilK)[0].ad;

export const KURUM_TIPI = { dh: 'Devlet Hastanesi', eah: 'Eğitim ve Araştırma Hastanesi', uni: 'Üniversite Hastanesi', asm: 'Aile Sağlığı Merkezi', ozel: 'Özel Sağlık Kuruluşu' };
// Kurum adlarındaki "Örnek" sözcüğü, adların kurgusal olduğunu belirtir.
export function kurumlar(ilK, ilceAd) {
  const merkez = merkezIlce(ilK) === ilceAd;
  const l = [
    { ad: `${ilceAd} Örnek Devlet Hastanesi`, tip: 'dh', kaynak: 'HBYS', w: 5 },
    { ad: `${ilceAd} Örnek 1 No'lu ASM`, tip: 'asm', kaynak: 'AHBS', w: 2 },
    { ad: `${ilceAd} Örnek 2 No'lu ASM`, tip: 'asm', kaynak: 'AHBS', w: 1.5 },
    { ad: `${ilceAd} Örnek 3 No'lu ASM`, tip: 'asm', kaynak: 'AHBS', w: 1 },
    { ad: `Özel Örnek Tıp Merkezi (${ilceAd})`, tip: 'ozel', kaynak: 'MBYS', w: 1 },
  ];
  if (merkez) {
    l.push({ ad: `${IL[ilK].ad} Örnek Eğitim ve Araştırma Hastanesi`, tip: 'eah', kaynak: 'HBYS', w: 6 });
    l.push({ ad: `${IL[ilK].ad} Örnek Üniversite Hastanesi`, tip: 'uni', kaynak: 'HBYS', w: 3 });
  }
  return l;
}

/* ------------------------------------------------------------------ */
/* Kurgusal kişi bilgileri                                              */
/* ------------------------------------------------------------------ */
const ERKEK = ['Ahmet', 'Mehmet', 'Mustafa', 'Ali', 'Hüseyin', 'Hasan', 'İbrahim', 'Yusuf', 'Ömer', 'Emre', 'Burak', 'Murat', 'Kerem', 'Eymen', 'Mert', 'Can', 'Halil', 'Ramazan', 'Serkan', 'Onur', 'Tolga', 'Barış', 'Kaan', 'Furkan', 'Yiğit', 'Deniz', 'Umut', 'Selim', 'Cem', 'Volkan'];
const KADIN = ['Fatma', 'Ayşe', 'Emine', 'Hatice', 'Zeynep', 'Elif', 'Meryem', 'Zehra', 'Sultan', 'Hacer', 'Esra', 'Merve', 'Büşra', 'Defne', 'Ecrin', 'Nisa', 'Ela', 'Selin', 'Derya', 'Gül', 'Sevgi', 'Pınar', 'Özlem', 'Ebru', 'Aslı', 'İrem', 'Melis', 'Nur', 'Songül', 'Yasemin'];
const SOYAD = ['Yılmaz', 'Kaya', 'Demir', 'Çelik', 'Şahin', 'Yıldız', 'Yıldırım', 'Öztürk', 'Aydın', 'Özdemir', 'Arslan', 'Doğan', 'Kılıç', 'Aslan', 'Çetin', 'Kara', 'Koç', 'Kurt', 'Özkan', 'Şimşek', 'Polat', 'Korkmaz', 'Erdoğan', 'Güneş', 'Aksoy', 'Bulut', 'Taş', 'Keskinoğlu', 'Akın', 'Bozkurt', 'Tekin', 'Uçar', 'Güler', 'Avcı', 'Türkmen', 'Sarı', 'Ateş', 'Yavuz', 'Altun', 'Işık'];
const MAHALLE = ['Cumhuriyet', 'Atatürk', 'Yeni', 'Fatih', 'Bahçelievler', 'Hürriyet', 'İstiklal', 'Zafer', 'Yıldız', 'Gazi', 'Barış', 'Esentepe', 'Karşıyaka', 'Çamlık', 'Güneşli', 'Yeşiltepe', 'Kültür', 'Mimar Sinan', 'Yunus Emre', 'Şirinevler'];
const SOKAK = ['Lale', 'Gül', 'Menekşe', 'Çınar', 'Okul', 'Park', 'Pınar', 'Dere', 'Çiçek', 'Zeytin', 'Ihlamur', 'Karanfil'];
export const UYRUK = ['T.C.', 'Yabancı uyruklu'];
export { MAHALLE };

export function kimlik(c) {
  if (c.kimlikSabit) return c.kimlikSabit;
  const r = rng((c.kisi ?? c.t) >>> 0);
  const ad = r.sec(c.cins === 'E' ? ERKEK : KADIN);
  const soyad = r.sec(SOYAD);
  const baba = r.sec(ERKEK);
  const tc = `${r.int(1, 9)}${r.int(0, 9)}•••••••${r.int(0, 9)}${r.int(0, 4) * 2}`;
  const dogum = c.tani - Math.round((c.yas + r()) * 365.25) * GUN;
  const mahalle = c.mahalle || r.sec(MAHALLE);
  return {
    ad, soyad, adSoyad: `${ad} ${soyad}`, baba, tc, dogum,
    telefon: `05${r.int(30, 59)} ••• ${r.int(10, 99)} ${r.int(10, 99)}`,
    mahalle, adres: `${mahalle} Mah. ${r.sec(SOKAK)} Sok. No:${r.int(1, 120)} D:${r.int(1, 16)}`,
    hekim: `Dr. ${r.sec([...ERKEK, ...KADIN])} ${r.sec(SOYAD)}`,
    islemNo: `${String.fromCharCode(65 + r.int(0, 5))}${r.int(1000000, 9999999)}`,
  };
}

function yasUret(r, tur) {
  switch (tur) {
    case 'yenidogan': return 0;
    case 'bebek': return r() < 0.7 ? r.int(0, 2) : r.int(3, 9);
    case 'cocuk': return r() < 0.8 ? r.int(1, 14) : r.int(15, 40);
    case 'cocukgenc': return r() < 0.75 ? r.int(1, 24) : r.int(25, 70);
    case 'genceriskin': return r.int(18, 45);
    case 'eriskin': return r() < 0.85 ? r.int(18, 64) : r.int(65, 85);
    case 'yasli': return r() < 0.75 ? r.int(55, 90) : r.int(25, 54);
    case 'uclar': return r() < 0.4 ? r.int(0, 4) : r() < 0.7 ? r.int(60, 92) : r.int(5, 59);
    default: return r() < 0.25 ? r.int(0, 14) : r() < 0.85 ? r.int(15, 64) : r.int(65, 90);
  }
}
export function yasGrubu(y) {
  if (y < 1) return '0';
  if (y <= 4) return '1-4';
  if (y <= 14) return '5-14';
  if (y <= 24) return '15-24';
  if (y <= 44) return '25-44';
  if (y <= 64) return '45-64';
  return '65+';
}
export const YAS_GRUPLARI = ['0', '1-4', '5-14', '15-24', '25-44', '45-64', '65+'];

/* ------------------------------------------------------------------ */
/* Sentetik bildirim üretimi                                            */
/* ------------------------------------------------------------------ */
const YIL_GUN = 365;
const SURE_GUN = 3 * YIL_GUN + 30;

function ilSecici(h) {
  const w = ILLER.map((il) => il.nufus * (h.bolge && h.bolge[0].includes(il.k) ? h.bolge[1] : 1));
  const kum = []; let t = 0;
  for (const x of w) { t += x; kum.push(t); }
  return (r) => {
    const v = r() * t;
    let lo = 0, hi = kum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (kum[m] < v) lo = m + 1; else hi = m; }
    return ILLER[lo].k;
  };
}

function durumAta(c, h, r, yasGun) {
  if (h.teyit) {
    const p = yasGun < 2 ? 0.7 : yasGun < 7 ? 0.25 : 0.03;
    c.teyit = r() < p ? 'bekliyor' : r() < 0.02 ? 'hatali' : 'teyitli';
  } else c.teyit = 'gerekmez';
  if (h.vif && c.teyit !== 'hatali') {
    const x = r();
    if (yasGun < 3) c.inceleme = x < 0.75 ? 'bekliyor' : x < 0.95 ? 'devam' : 'tamam';
    else if (yasGun < 10) c.inceleme = x < 0.25 ? 'bekliyor' : x < 0.55 ? 'devam' : 'tamam';
    else c.inceleme = x < 0.04 ? 'bekliyor' : x < 0.07 ? 'devam' : 'tamam';
  } else c.inceleme = 'gerekmez';
}

function uret(anchor) {
  const r = rng(20190201);
  const bas = anchor - SURE_GUN * GUN;
  const liste = [];
  let sira = 0;
  for (const h of HASTALIKLAR) {
    const sec = ilSecici(h);
    const n = Math.round(h.yillik * (SURE_GUN / YIL_GUN));
    for (let i = 0; i < n; i++) {
      // mevsimsellik: reddetme örneklemesi
      let gun, ms;
      for (;;) {
        gun = r.int(0, SURE_GUN - 1);
        ms = bas + gun * GUN;
        if (!h.tepe) break;
        const ay = new Date(ms).getMonth() + 1;
        const w = 1 + h.gen * Math.cos(((ay - h.tepe) / 12) * 2 * Math.PI);
        if (r() * (1 + h.gen) <= w) break;
      }
      const il = sec(r);
      const ilc = ilceler(il);
      const ilce = r.agirlikli(ilc, ilc.map((x) => x.pay)).ad;
      const kl = kurumlar(il, ilce).filter((k) => !(h.lab && k.tip === 'asm'));
      const kurum = r.agirlikli(kl, kl.map((k) => k.w));
      const yasGun = (anchor - ms) / GUN;
      const tani = ms + r.int(8 * 60, 22 * 60) * 60000;
      const gx = r();
      const gecikmeSaat = gx < 0.8 ? r() * 5.5 : gx < 0.93 ? 6 + r() * 30 : 36 + r() * 120;
      const c = {
        id: `B${String(++sira).padStart(6, '0')}`,
        h: h.k, il, ilce, kurum: kurum.ad, kurumTip: kurum.tip, kaynak: r() < 0.015 ? 'Manuel' : kurum.kaynak,
        tani, bildirim: Math.min(tani + gecikmeSaat * 3600000, anchor + 20 * 3600000),
        belirti: gunBasi(tani) - r.int(1, 9) * GUN,
        vakaTipi: r.agirlikli(['S', 'O', 'K'], h.tip),
        cins: r() < (h.k === 'bruselloz' || h.k === 'sarbon' ? 0.62 : 0.51) ? 'E' : 'K',
        yas: yasUret(r, h.yas),
        uyruk: r() < (h.ithal ? 0.45 : 0.05) ? 'Yabancı uyruklu' : 'T.C.',
        sonuc: r() < (h.olum || 0.001) ? 'Ölü' : 'Sağ',
        t: r.int(1, 2 ** 31 - 1),
      };
      durumAta(c, h, r, yasGun);
      liste.push(c);
    }
  }
  liste.sort((a, b) => a.bildirim - b.bildirim);
  liste.forEach((c, i) => { c.no = `${new Date(c.bildirim).getFullYear()}-${String(100000 + i).slice(1)}${String(hash(c.id) % 100).padStart(2, '0')}`; });
  return liste;
}

/* ---- Eğitim senaryosu vakaları (seçilen ilin merkez ilçesinde) ---- */
function senaryoVakalari(anchor, ilK) {
  const ilce = merkezIlce(ilK);
  const dh = `${ilce} Örnek Devlet Hastanesi`;
  const asm = `${ilce} Örnek 1 No'lu ASM`;
  const eah = `${IL[ilK].ad} Örnek Eğitim ve Araştırma Hastanesi`;
  const g = (n, saat = 10) => anchor - n * GUN + saat * 3600000;
  const v = (id, h, o) => ({
    id, no: `${new Date(anchor).getFullYear()}-SN${id.slice(3)}`, h, il: ilK, ilce, kurum: dh, kurumTip: 'dh', kaynak: 'HBYS',
    vakaTipi: 'S', cins: 'E', yas: 8, uyruk: 'T.C.', sonuc: 'Sağ', teyit: 'bekliyor', inceleme: 'bekliyor', t: hash(id), senaryo: 1, ...o,
  });
  return [
    // Kızamık kümesi
    v('SN-KZ1', 'kizamik', { tani: g(9), bildirim: g(9, 11), belirti: gunBasi(g(12)), vakaTipi: 'K', teyit: 'teyitli', inceleme: 'tamam', cins: 'K', yas: 7, mahalle: 'Çamlık', kurum: eah, kurumTip: 'eah', not: 'İndeks vaka. Kızamık IgM pozitif.', okul: 'Örnek İlkokulu 2/B' }),
    v('SN-KZ2', 'kizamik', { tani: g(1, 14), bildirim: g(1, 15), belirti: gunBasi(g(3)), vakaTipi: 'O', cins: 'E', yas: 7, mahalle: 'Çamlık', okul: 'Örnek İlkokulu 2/B' }),
    v('SN-KZ3', 'kizamik', { tani: g(0, 9), bildirim: g(0, 9.5), belirti: gunBasi(g(2)), vakaTipi: 'S', cins: 'K', yas: 4, mahalle: 'Çamlık' }),
    v('SN-KZ4', 'kizamik', { tani: g(0, 8), bildirim: g(0, 8.4), belirti: gunBasi(g(1)), vakaTipi: 'S', cins: 'E', yas: 34, mahalle: 'Gazi', kurum: asm, kurumTip: 'asm', kaynak: 'AHBS', hataliKod: 'Hekim notu: "Suçiçeği (B01) tanısı konuldu; ICD-10 kodu yanlışlıkla B05 seçilmiş."' }),
    // İnvaziv meningokokal hastalık
    v('SN-MN1', 'imh', { tani: g(0, 7), bildirim: g(0, 7.3), belirti: gunBasi(g(1)), vakaTipi: 'O', cins: 'E', yas: 17, mahalle: 'Kültür', kurum: eah, kurumTip: 'eah', not: 'Öğrenci yurdunda kalıyor. Ateş, peteşiyal döküntü, ense sertliği.', okul: 'Örnek Öğrenci Yurdu' }),
    // Bruselloz mükerrer bildirim
    v('SN-BR1', 'bruselloz', { tani: g(12), bildirim: g(12, 12), belirti: gunBasi(g(25)), vakaTipi: 'O', cins: 'E', yas: 46, kurum: asm, kurumTip: 'asm', kaynak: 'AHBS', kisi: 777001, teyit: 'gerekmez', inceleme: 'devam', mahalle: 'Yeşiltepe' }),
    v('SN-BR2', 'bruselloz', { tani: g(3), bildirim: g(3, 16), belirti: gunBasi(g(25)), vakaTipi: 'K', cins: 'E', yas: 46, kisi: 777001, teyit: 'gerekmez', inceleme: 'bekliyor', mahalle: 'Yeşiltepe' }),
    // Mantıksal tutarsızlık: 40 yaşında konjenital sifiliz
    v('SN-KS1', 'konjsifiliz', { tani: g(1, 13), bildirim: g(1, 13.2), belirti: gunBasi(g(6)), vakaTipi: 'O', cins: 'K', yas: 40, mahalle: 'Fatih', hataliKod: 'Hekim notu: "Erişkin hasta, sekonder sifiliz düşünülüyor (A51). A50 kodu hatalı seçilmiş."' }),
    // Hepatit A kümesi
    v('SN-HA1', 'hepa', { tani: g(6), bildirim: g(6, 12), belirti: gunBasi(g(10)), vakaTipi: 'K', cins: 'E', yas: 9, teyit: 'gerekmez', inceleme: 'gerekmez', mahalle: 'Güneşli', okul: 'Örnek Ortaokulu' }),
    v('SN-HA2', 'hepa', { tani: g(4), bildirim: g(4, 15), belirti: gunBasi(g(8)), vakaTipi: 'K', cins: 'K', yas: 10, teyit: 'gerekmez', inceleme: 'gerekmez', mahalle: 'Güneşli', okul: 'Örnek Ortaokulu', kurum: asm, kurumTip: 'asm', kaynak: 'AHBS' }),
    v('SN-HA3', 'hepa', { tani: g(2), bildirim: g(2, 11), belirti: gunBasi(g(5)), vakaTipi: 'O', cins: 'E', yas: 11, teyit: 'gerekmez', inceleme: 'gerekmez', mahalle: 'Güneşli', okul: 'Örnek Ortaokulu' }),
    // Tifo: olası → kesin güncellemesi
    v('SN-TF1', 'tifo', { tani: g(4), bildirim: g(4, 10), belirti: gunBasi(g(11)), vakaTipi: 'O', cins: 'K', yas: 29, teyit: 'teyitli', inceleme: 'devam', mahalle: 'Zafer', labSonuc: { tarih: g(1, 16), metin: 'Kan kültüründe Salmonella Typhi üredi (doğrulayıcı laboratuvar kriteri).' } }),
    // Gecikmiş bildirim
    v('SN-GC1', 'bogmaca', { tani: g(6, 9), bildirim: g(1, 17), belirti: gunBasi(g(14)), vakaTipi: 'O', cins: 'K', yas: 0, mahalle: 'Hürriyet', kurum: eah, kurumTip: 'eah', not: 'Tanı tarihinden 5 gün sonra bildirilmiş (gecikmiş bildirim).' }),
  ];
}

/* ---- Birleştirilmiş veri kümesi (önbellekli) ---- */
let onbellek = null;
function kur() {
  const ilK = durum.rol?.il || '06';
  const taban = uret(durum.anchor).concat(senaryoVakalari(durum.anchor, ilK), durum.yeni);
  const liste = taban.map((c) => (durum.duzeltme[c.id] ? { ...c, ...durum.duzeltme[c.id] } : c));
  liste.sort((a, b) => b.bildirim - a.bildirim);
  const harita = new Map(liste.map((c) => [c.id, c]));
  // olası mükerrer: aynı kişi + aynı hastalık
  const kisiler = new Map();
  for (const c of liste) {
    if (c.kisi == null) continue;
    const a = `${c.kisi}|${c.h}`;
    if (!kisiler.has(a)) kisiler.set(a, []);
    kisiler.get(a).push(c.id);
  }
  for (const ids of kisiler.values()) if (ids.length > 1) ids.forEach((id) => { harita.get(id).mukerrer = ids.filter((x) => x !== id); });
  onbellek = { ilK, liste, harita };
}
export function tumVakalar() { if (!onbellek || onbellek.ilK !== (durum.rol?.il || '06')) kur(); return onbellek.liste; }
export function vakaGetir(id) { tumVakalar(); return onbellek.harita.get(id); }
export function gecersiz() { onbellek = null; }

export function kapsamda(c, rol = durum.rol) {
  if (!rol || rol.tip === 'bakanlik') return true;
  if (c.il !== rol.il) return false;
  if (rol.tip === 'il') return true;
  if (rol.tip === 'ilce') return c.ilce === rol.ilce;
  return c.kurum === rol.kurum;
}
export const vakalar = () => tumVakalar().filter((c) => kapsamda(c));
export function kapsamAd(rol = durum.rol) {
  if (!rol) return '';
  if (rol.tip === 'bakanlik') return 'Türkiye geneli';
  if (rol.tip === 'il') return ilAd(rol.il);
  if (rol.tip === 'ilce') return `${ilAd(rol.il)} / ${rol.ilce}`;
  return rol.kurum;
}

export function gunlukEkle(id, islem, ayrinti = '') {
  (durum.gunluk[id] ||= []).push({ z: simdi(), kim: `${durum.rol?.ad || 'Kullanıcı'} (${ROL_AD[durum.rol?.tip] || ''})`, islem, ayrinti });
}
export function vakaGuncelle(id, yama, islem, ayrinti) {
  durum.duzeltme[id] = { ...(durum.duzeltme[id] || {}), ...yama };
  const y = durum.yeni.find((c) => c.id === id);
  if (y) Object.assign(y, yama);
  if (islem) gunlukEkle(id, islem, ayrinti);
  kaydet();
  onbellek = null;
}
export function vakaEkle(c) {
  c.id = `M${String(durum.sayac++).padStart(5, '0')}`;
  c.no = `${new Date(c.bildirim).getFullYear()}-M${c.id.slice(1)}`;
  c.t = hash(c.id + c.bildirim);
  durum.yeni.push(c);
  gunlukEkle(c.id, 'Manuel bildirim oluşturuldu', `${H[c.h].ad} – ${VAKA_TIPI[c.vakaTipi]}`);
  kaydet();
  onbellek = null;
  return c;
}

/* ---- Bildirim paketi geçmişi (e-Nabız'dan gelen paketler; kurgusal) ---- */
export function paketler(c) {
  const ek = c.paketEk || [];
  const r = rng(c.t ^ 0x5bd1e995);
  const temel = [];
  const pk = (z, tip, kaynak) => ({ z, tip, kaynak, no: `PKT-${(hash(c.id + z) % 9000000 + 1000000)}` });
  if (!c.senaryo && !c.id.startsWith('M') && c.vakaTipi === 'K' && H[c.h].tip[1] > 0 && r() < 0.3) {
    temel.push(pk(c.bildirim - r.int(2, 6) * GUN, H[c.h].tip[0] > 0 && r() < 0.5 ? 'S' : 'O', c.kaynak));
  }
  if (c.id === 'SN-KZ1') temel.push(pk(c.bildirim - 2 * GUN, 'S', c.kaynak));
  temel.push(pk(c.bildirim, c.ilkTip || c.vakaTipi, c.kaynak));
  return temel.concat(ek).sort((a, b) => a.z - b.z);
}

/* ---- Performans göstergeleri ---- */
export function gostergeler(liste) {
  const n = liste.length || 1;
  const zamaninda = liste.filter((c) => (c.bildirim - c.tani) / 3600000 <= 6).length;
  const teyitGerek = liste.filter((c) => c.teyit !== 'gerekmez');
  const incGerek = liste.filter((c) => c.inceleme !== 'gerekmez');
  return {
    toplam: liste.length,
    zamaninda, zamanindaOran: zamaninda / n,
    teyitGerek: teyitGerek.length, teyitli: teyitGerek.filter((c) => c.teyit !== 'bekliyor').length,
    incGerek: incGerek.length, incTamam: incGerek.filter((c) => c.inceleme === 'tamam').length,
    kesin: liste.filter((c) => c.vakaTipi === 'K').length,
  };
}

export const haftaEtiket = (ms) => epiHafta(ms).etiket;
