// Raporlar: sürükle-bırak dinamik rapor (pivot), hazır raporlar ve performans göstergeleri.
// Pivot çıktısının biçimi (satırda Hastalık › Yıl, sütunda Vaka Tipi, kırmızı ısı renklendirme,
// "Toplam Vaka Sayısı" satır/sütunu) HSGM'nin Klimik 2026 sunumundaki İZCİ rapor görüntüsünü izler.
import { $, $$, el, esc, GUN, sayi, AYLAR, epiHafta, haftaBasi, isiRenk, indir, csvYap, isoGun, modal, bildir, trKarsilastir, cubukGrafik, RENK, degisti } from '../util.js';
import { durum, vakalar, bugun, H, HASTALIKLAR, VAKA_TIPI, TEYIT, INCELEME, KURUM_TIPI, ILLER, IL, ilAd, ilceler, yasGrubu, YAS_GRUPLARI, gostergeler, kapsamAd } from '../veri.js';
import { sayfaBas, yuzde } from '../ortak.js';
import { sablonZiyaret } from './egitim.js';

const TIP_SIRA = ['KESİN VAKA', 'OLASI VAKA', 'ŞÜPHELİ VAKA'];
const ZAMAN = ['İlk 6 saat', '6–24 saat', '24 saatten uzun'];
const sabitSira = (l) => (a, b) => l.indexOf(a) - l.indexOf(b);
export const ALANLAR = [
  { k: 'hastalik', ad: 'Hastalık', al: (c) => H[c.h].ad },
  { k: 'yil', ad: 'Yıl', al: (c) => String(new Date(c.bildirim).getFullYear()) },
  { k: 'ay', ad: 'Ay', al: (c) => AYLAR[new Date(c.bildirim).getMonth()], sira: sabitSira(AYLAR) },
  { k: 'hafta', ad: 'Epidemiyolojik Hafta', al: (c) => epiHafta(c.belirti).etiket },
  { k: 'il', ad: 'İl', al: (c) => ilAd(c.il) },
  { k: 'ilce', ad: 'İlçe', al: (c) => c.ilce },
  { k: 'vakaTipi', ad: 'Vaka Tipi', al: (c) => VAKA_TIPI[c.vakaTipi].toLocaleUpperCase('tr'), sira: sabitSira(TIP_SIRA) },
  { k: 'cins', ad: 'Cinsiyet', al: (c) => (c.cins === 'E' ? 'Erkek' : 'Kadın') },
  { k: 'yasGrubu', ad: 'Yaş Grubu', al: (c) => yasGrubu(c.yas), sira: sabitSira(YAS_GRUPLARI) },
  { k: 'sonuc', ad: 'Vaka Durumu', al: (c) => c.sonuc },
  { k: 'uyruk', ad: 'Uyruk', al: (c) => c.uyruk },
  { k: 'kurumTip', ad: 'Kurum Tipi', al: (c) => KURUM_TIPI[c.kurumTip] },
  { k: 'kurum', ad: 'Kurum', al: (c) => c.kurum },
  { k: 'kaynak', ad: 'Veri Kaynağı', al: (c) => c.kaynak },
  { k: 'teyit', ad: 'Teyit Durumu', al: (c) => TEYIT[c.teyit] },
  { k: 'inceleme', ad: 'İnceleme Durumu', al: (c) => INCELEME[c.inceleme] },
  { k: 'zaman', ad: 'Bildirim Zamanlılığı', al: (c) => { const s = (c.bildirim - c.tani) / 3600000; return s <= 6 ? ZAMAN[0] : s <= 24 ? ZAMAN[1] : ZAMAN[2]; }, sira: sabitSira(ZAMAN) },
];
const A = Object.fromEntries(ALANLAR.map((a) => [a.k, a]));

export const SABLONLAR = [
  { k: 'tip', ad: 'Hastalık × Yıl × Vaka Tipi', ack: 'HSGM sunumundaki örnek tablonun düzeni: satırda hastalık ve yıl, sütunda kesin / olası / şüpheli vaka.', satir: ['hastalik', 'yil'], sutun: ['vakaTipi'] },
  { k: 'yer', ad: 'Yerleşim × Hastalık', ack: 'Kapsamınıza göre il veya ilçe satırlarında hastalıkların dağılımı.', satir: ['_yer'], sutun: ['hastalik'] },
  { k: 'ay', ad: 'Yıl × Ay (mevsimsellik)', ack: 'Bildirimlerin yıllara ve aylara göre dağılımı.', satir: ['hastalik', 'yil'], sutun: ['ay'] },
  { k: 'yas', ad: 'Yaş Grubu × Cinsiyet', ack: 'Hastalıklara göre yaş grubu ve cinsiyet dağılımı.', satir: ['hastalik', 'yasGrubu'], sutun: ['cins'] },
  { k: 'zaman', ad: 'Kurum Tipi × Bildirim Zamanlılığı', ack: 'Tanıdan bildirime geçen süre, kurum tipine göre.', satir: ['kurumTip'], sutun: ['zaman'] },
  { k: 'inc', ad: 'Hastalık × İnceleme Durumu', ack: 'Vaka inceleme formlarının tamamlanma durumu.', satir: ['hastalik'], sutun: ['inceleme'] },
];
const yerAlani = () => (durum.rol.tip === 'bakanlik' ? 'il' : durum.rol.tip === 'il' ? 'ilce' : 'kurum');
const sablonCoz = (s) => ({ satir: s.satir.map((x) => (x === '_yer' ? yerAlani() : x)), sutun: s.sutun.slice(), suzgec: {}, isi: true });

let pv = null; // pivot durumu

function hesapla(v, st) {
  const sz = Object.entries(st.suzgec).filter(([, l]) => l).map(([k, l]) => [A[k].al, new Set(l)]);
  const rf = st.satir.map((k) => A[k]), cf = st.sutun.map((k) => A[k]);
  const hucre = new Map(), rSet = new Map(), cSet = new Map();
  let toplam = 0;
  for (const c of v) {
    if (sz.some(([al, set]) => !set.has(al(c)))) continue;
    const r = rf.map((f) => f.al(c)), cc = cf.map((f) => f.al(c));
    const rk = r.join('\u0001'), ck = cc.join('\u0001');
    if (!rSet.has(rk)) rSet.set(rk, { d: r, n: 0 });
    if (!cSet.has(ck)) cSet.set(ck, { d: cc, n: 0 });
    rSet.get(rk).n++; cSet.get(ck).n++; toplam++;
    const hk = rk + '\u0002' + ck;
    hucre.set(hk, (hucre.get(hk) || 0) + 1);
  }
  const sirala = (alanlar) => (a, b) => { for (let i = 0; i < alanlar.length; i++) { const s = alanlar[i].sira ? alanlar[i].sira(a.d[i], b.d[i]) : trKarsilastir(a.d[i], b.d[i]); if (s) return s; } return 0; };
  const satirlar = [...rSet.entries()].map(([k, o]) => ({ k, ...o })).sort(sirala(rf));
  const sutunlar = [...cSet.entries()].map(([k, o]) => ({ k, ...o })).sort(sirala(cf));
  return { hucre, satirlar, sutunlar, toplam, rf, cf };
}

function tabloHtml(s, st) {
  const { hucre, satirlar, sutunlar, toplam, rf, cf } = s;
  if (!toplam) return '<div class="bos">Seçilen ölçütlere uyan bildirim yok.</div>';
  const SATIR_UST = 400, SUTUN_UST = 60;
  const rs = satirlar.slice(0, SATIR_UST), cs = sutunlar.slice(0, SUTUN_UST);
  let mx = 0; for (const n of hucre.values()) mx = Math.max(mx, n);
  const mxR = Math.max(...rs.map((r) => r.n)), mxC = Math.max(...cs.map((c) => c.n));
  const td = (n, oran, sinif = '') => { const r = st.isi ? isiRenk(n ? oran : 0) : { bg: '', fg: '' }; return `<td class="${sinif}" style="${st.isi && n ? `background:${r.bg};color:${r.fg}` : ''}">${n ? sayi(n) : ''}</td>`; };
  const rN = Math.max(1, rf.length);
  let h = '<table class="pivot" id="pivotTablo"><thead>';
  // sütun başlık satırları
  const cSeviye = Math.max(1, cf.length);
  for (let lv = 0; lv < cSeviye; lv++) {
    h += '<tr>';
    if (lv === 0) h += `<th colspan="${rN}" rowspan="${cSeviye}" style="text-align:right">${cf.length ? esc(cf.map((f) => f.ad).join(' › ')) : ''}</th>`;
    if (!cf.length) h += '<th>Vaka Sayısı</th>';
    else {
      let i = 0;
      while (i < cs.length) {
        let j = i + 1;
        if (lv < cf.length - 1) while (j < cs.length && cs[j].d.slice(0, lv + 1).join('\u0001') === cs[i].d.slice(0, lv + 1).join('\u0001')) j++;
        h += `<th colspan="${j - i}">${esc(cs[i].d[lv])}</th>`;
        i = j;
      }
    }
    if (lv === 0 && cf.length) h += `<th rowspan="${cSeviye}" class="toplam">Toplam Vaka Sayısı</th>`;
    h += '</tr>';
  }
  h += `<tr>${rf.length ? rf.map((f) => `<th style="text-align:left">${esc(f.ad)}</th>`).join('') : '<th></th>'}<th colspan="${(cf.length ? cs.length + 1 : 1)}"></th></tr></thead><tbody>`;
  // satırlar
  rs.forEach((r, i) => {
    h += '<tr>';
    if (!rf.length) h += '<th>Toplam</th>';
    for (let lv = 0; lv < rf.length; lv++) {
      const on = r.d.slice(0, lv + 1).join('\u0001');
      if (lv < rf.length - 1) {
        if (i > 0 && rs[i - 1].d.slice(0, lv + 1).join('\u0001') === on) continue;
        let j = i + 1; while (j < rs.length && rs[j].d.slice(0, lv + 1).join('\u0001') === on) j++;
        h += `<th rowspan="${j - i}">${esc(r.d[lv])}</th>`;
      } else h += `<th>${esc(r.d[lv])}</th>`;
    }
    if (cf.length) { for (const c of cs) { const n = hucre.get(r.k + '\u0002' + c.k) || 0; h += td(n, n / mx); } h += td(r.n, r.n / mxR, 'toplam'); } else h += td(r.n, r.n / mxR);
    h += '</tr>';
  });
  if (rf.length) {
    h += `<tr><th colspan="${rN}" class="toplam" style="text-align:right">Toplam Vaka Sayısı</th>`;
    if (cf.length) { for (const c of cs) h += td(c.n, c.n / mxC, 'toplam'); }
    h += `<td class="toplam">${sayi(toplam)}</td></tr>`;
  }
  h += '</tbody></table>';
  if (satirlar.length > SATIR_UST || sutunlar.length > SUTUN_UST) h += `<p class="kucuk-metin metin-ikincil">Tablo çok büyük: ${sayi(satirlar.length)} satır × ${sayi(sutunlar.length)} sütunun ilk ${SATIR_UST} × ${SUTUN_UST} bölümü gösteriliyor. Süzgeç ekleyerek daraltınız; "Excel'e Aktar" tümünü indirir.</p>`;
  return h;
}

function pivotCsv(s) {
  const { hucre, satirlar, sutunlar, toplam, rf, cf } = s;
  const out = [[...rf.map((f) => f.ad), ...(cf.length ? sutunlar.map((c) => c.d.join(' / ')) : []), 'Toplam Vaka Sayısı']];
  for (const r of satirlar) out.push([...r.d, ...(cf.length ? sutunlar.map((c) => hucre.get(r.k + '\u0002' + c.k) || 0) : []), r.n]);
  out.push([...rf.map((_, i) => (i ? '' : 'Toplam Vaka Sayısı')), ...(cf.length ? sutunlar.map((c) => c.n) : []), toplam]);
  return csvYap(out);
}

export function pivot(kok, _p, sorgu) {
  const sb = SABLONLAR.find((x) => x.k === sorgu.s);
  if (sb) { pv = sablonCoz(sb); sablonZiyaret(sb.k); if (sorgu.h && H[sorgu.h]) pv.suzgec.hastalik = [H[sorgu.h].ad]; history.replaceState(null, '', '#/pivot'); }
  if (!pv) pv = sablonCoz(SABLONLAR[0]);
  const v = vakalar().filter((c) => c.teyit !== 'hatali');

  kok.innerHTML = `
    ${sayfaBas('Dinamik Rapor (Pivot)', `Alanları sürükleyip <b>Satırlar</b>, <b>Sütunlar</b> ve <b>Süzgeçler</b> alanına bırakarak kendi tablonuzu oluşturunuz. Kapsam: <b>${esc(kapsamAd())}</b> · hatalı tanı kodu olarak işaretlenen bildirimler hariç.`,
      `<label class="kucuk-metin"><input type="checkbox" id="isiKutu" ${pv.isi ? 'checked' : ''}> Isı renklendirme</label><button class="dugme mavi" id="pvExcel">⬇ Excel'e Aktar</button>`)}
    <div class="yigin">
      <section class="kart"><div class="kart-govde"><div class="birak-etiket">Hazır şablonlar</div><div style="display:flex;gap:8px;flex-wrap:wrap" id="sablonlar">
        ${SABLONLAR.map((s) => `<button class="dugme kucuk" data-sablon="${s.k}" title="${esc(s.ack)}">${esc(s.ad)}</button>`).join('')}<button class="dugme kucuk" data-sablon="_bos">Temizle</button></div></div></section>
      <div class="pivot-duzen">
        <section class="kart"><header><h2>Alanlar</h2></header><div class="kart-govde"><div class="alan-havuzu" data-bolge="havuz" id="havuz"></div>
          <p class="kucuk-metin metin-ikincil" style="margin-top:8px">Fare ile sürükleyiniz ya da alan üzerindeki <b>⋮</b> düğmesiyle taşıyınız (klavye ve dokunmatik ekran için).</p></div></section>
        <section class="kart"><div class="kart-govde yigin">
          <div><div class="birak-etiket">Süzgeçler</div><div class="birak-alani" data-bolge="suzgec" id="bSuzgec"></div></div>
          <div class="pivot-ust">
            <div><div class="birak-etiket">Satırlar</div><div class="birak-alani" data-bolge="satir" id="bSatir"></div></div>
            <div><div class="birak-etiket">Sütunlar</div><div class="birak-alani" data-bolge="sutun" id="bSutun"></div></div>
          </div>
          <div class="tablo-kap" id="pivotKap"></div>
          <div class="tablo-alt" id="pivotAlt" style="padding-left:0"></div>
        </div></section>
      </div>
    </div>`;

  let sonuc;
  const suzgecAlanlari = () => Object.keys(pv.suzgec);
  const bolgeDizi = (b) => (b === 'satir' ? pv.satir : b === 'sutun' ? pv.sutun : null);
  const nerede = (k) => (pv.satir.includes(k) ? 'satir' : pv.sutun.includes(k) ? 'sutun' : k in pv.suzgec ? 'suzgec' : 'havuz');
  const pul = (k, bolge) => {
    const f = A[k]; const sz = pv.suzgec[k];
    return `<span class="pul ${sz ? 'suzgecli' : ''}" draggable="true" data-alan="${k}" data-bolge="${bolge}"><span class="tut" aria-hidden="true">⋮⋮</span>${esc(f.ad)}${sz ? ` <b>(${sz.length})</b>` : ''}<button type="button" data-menu="${k}" aria-label="${esc(f.ad)} alanı için seçenekler" aria-haspopup="menu">⋮</button></span>`;
  };
  const yenile = () => {
    $('#havuz', kok).innerHTML = ALANLAR.filter((f) => nerede(f.k) === 'havuz').map((f) => pul(f.k, 'havuz')).join('') || '<span class="metin-ikincil kucuk-metin">Tüm alanlar kullanılıyor</span>';
    $('#bSatir', kok).innerHTML = pv.satir.map((k) => pul(k, 'satir')).join('') || '<span class="metin-ikincil kucuk-metin">Alanı buraya bırakınız</span>';
    $('#bSutun', kok).innerHTML = pv.sutun.map((k) => pul(k, 'sutun')).join('') || '<span class="metin-ikincil kucuk-metin">Alanı buraya bırakınız</span>';
    $('#bSuzgec', kok).innerHTML = suzgecAlanlari().filter((k) => nerede(k) === 'suzgec').map((k) => pul(k, 'suzgec')).join('') || '<span class="metin-ikincil kucuk-metin">Süzmek istediğiniz alanı buraya bırakınız, sonra ⋮ ile değer seçiniz</span>';
    sonuc = hesapla(v, pv);
    $('#pivotKap', kok).innerHTML = tabloHtml(sonuc, pv);
    $('#pivotAlt', kok).innerHTML = `<span>${sayi(sonuc.toplam)} bildirim · ${sayi(sonuc.satirlar.length)} satır × ${sayi(sonuc.sutunlar.length)} sütun</span>`;
  };

  const tasi = (k, hedef, onceki = null) => {
    pv.satir = pv.satir.filter((x) => x !== k); pv.sutun = pv.sutun.filter((x) => x !== k);
    const szVar = pv.suzgec[k];
    if (hedef === 'havuz') delete pv.suzgec[k];
    else if (hedef === 'suzgec') { if (!(k in pv.suzgec)) pv.suzgec[k] = null; }
    else {
      if (k in pv.suzgec && !szVar) delete pv.suzgec[k];
      const d = bolgeDizi(hedef); const i = onceki ? d.indexOf(onceki) : -1;
      if (i >= 0) d.splice(i, 0, k); else d.push(k);
    }
    yenile();
  };

  /* sürükle – bırak */
  kok.addEventListener('dragstart', (e) => { const p = e.target.closest('.pul'); if (!p) return; e.dataTransfer.setData('text/plain', p.dataset.alan); e.dataTransfer.effectAllowed = 'move'; p.classList.add('suruklenen'); });
  kok.addEventListener('dragend', (e) => { e.target.closest('.pul')?.classList.remove('suruklenen'); $$('.ustunde', kok).forEach((x) => x.classList.remove('ustunde')); });
  kok.addEventListener('dragover', (e) => { const b = e.target.closest('[data-bolge]:not(.pul)'); if (!b) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; $$('.ustunde', kok).forEach((x) => x !== b && x.classList.remove('ustunde')); b.classList.add('ustunde'); });
  kok.addEventListener('drop', (e) => {
    const b = e.target.closest('.birak-alani, .alan-havuzu'); if (!b) return; e.preventDefault();
    const k = e.dataTransfer.getData('text/plain'); if (!A[k]) return;
    const hedefPul = e.target.closest('.pul');
    tasi(k, b.dataset.bolge, hedefPul && hedefPul.dataset.alan !== k ? hedefPul.dataset.alan : null);
  });

  /* ⋮ menüsü (klavye / dokunmatik) */
  const menuKapat = () => $('.pivot-menu')?.remove();
  const degerSec = (k) => {
    const f = A[k];
    const tum = [...new Set(v.map(f.al))].sort(f.sira || trKarsilastir);
    const secili = new Set(pv.suzgec[k] || tum);
    const d = modal({
      baslik: `${f.ad} – değer seçimi`,
      govde: `<p><button type="button" class="dugme kucuk" id="hepsi">Tümünü seç</button> <button type="button" class="dugme kucuk" id="hicbiri">Tümünü kaldır</button> <span class="metin-ikincil kucuk-metin">${tum.length} değer</span></p><div style="max-height:46vh;overflow:auto" id="degerler">${tum.map((x, i) => `<label style="display:flex;gap:8px;padding:2px 0"><input type="checkbox" value="${i}" ${secili.has(x) ? 'checked' : ''}> ${esc(x)}</label>`).join('')}</div>`,
      dugmeler: [{ ad: 'Vazgeç' }, { ad: 'Uygula', sinif: 'birincil', tikla: (dlg) => {
        const sec = $$('#degerler input:checked', dlg).map((i) => tum[Number(i.value)]);
        if (!sec.length) { bildir('En az bir değer seçilmelidir.', 'hata'); return false; }
        pv.suzgec[k] = sec.length === tum.length ? null : sec;
        if (pv.suzgec[k] === null && nerede(k) !== 'suzgec') delete pv.suzgec[k];
        yenile(); return true;
      } }],
    });
    $('#hepsi', d).addEventListener('click', () => $$('#degerler input', d).forEach((i) => { i.checked = true; }));
    $('#hicbiri', d).addEventListener('click', () => $$('#degerler input', d).forEach((i) => { i.checked = false; }));
  };
  kok.addEventListener('click', (e) => {
    const mb = e.target.closest('[data-menu]');
    if (mb) {
      e.stopPropagation(); menuKapat();
      const k = mb.dataset.menu; const yer = nerede(k);
      const r = mb.getBoundingClientRect();
      const m = el(`<div class="pivot-menu" role="menu" style="position:fixed;left:${Math.min(r.left, innerWidth - 230)}px;top:${Math.min(r.bottom + 4, innerHeight - 230)}px">
        ${yer !== 'satir' ? '<button class="oge" role="menuitem" data-git="satir">→ Satırlara taşı</button>' : ''}
        ${yer !== 'sutun' ? '<button class="oge" role="menuitem" data-git="sutun">→ Sütunlara taşı</button>' : ''}
        ${yer !== 'suzgec' ? '<button class="oge" role="menuitem" data-git="suzgec">→ Süzgeçlere taşı</button>' : ''}
        ${yer === 'satir' || yer === 'sutun' ? '<button class="oge" role="menuitem" data-git="one">↑ Öne al</button>' : ''}
        <hr><button class="oge" role="menuitem" data-git="deger">☑ Değerleri süz…</button>
        ${yer !== 'havuz' ? '<button class="oge" role="menuitem" data-git="havuz">✕ Kaldır</button>' : ''}</div>`);
      document.body.append(m);
      m.querySelector('button').focus();
      m.addEventListener('click', (ev) => {
        const g = ev.target.closest('[data-git]')?.dataset.git; if (!g) return; menuKapat();
        if (g === 'deger') degerSec(k);
        else if (g === 'one') { const d = bolgeDizi(yer); const i = d.indexOf(k); if (i > 0) { d.splice(i, 1); d.splice(i - 1, 0, k); } yenile(); } else tasi(k, g);
      });
      m.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { menuKapat(); mb.focus(); } });
      return;
    }
    const sb2 = e.target.closest('[data-sablon]');
    if (sb2) { const s = SABLONLAR.find((x) => x.k === sb2.dataset.sablon); pv = s ? sablonCoz(s) : { satir: [], sutun: [], suzgec: {}, isi: pv.isi }; if (s) { sablonZiyaret(s.k); degisti(); } $('#isiKutu', kok).checked = pv.isi; yenile(); }
  });
  const disTik = (e) => { if (!document.body.contains(kok)) { document.removeEventListener('click', disTik); return; } if (!e.target.closest('.pivot-menu')) menuKapat(); };
  document.addEventListener('click', disTik);
  window.addEventListener('hashchange', menuKapat, { once: true });

  $('#isiKutu', kok).addEventListener('change', (e) => { pv.isi = e.target.checked; yenile(); });
  $('#pvExcel', kok).addEventListener('click', () => { indir(`izci-sim_dinamik-rapor_${isoGun(bugun())}.csv`, pivotCsv(sonuc)); bildir('Tablo dışa aktarıldı.', 'basari'); });
  yenile();
}

/* ------------------------------------------------------------------ */
/* Hazır raporlar                                                       */
/* ------------------------------------------------------------------ */
export function hazir(kok, _p, sorgu) {
  const hk = H[sorgu.h] ? sorgu.h : 'kizamik';
  const donem = [90, 365, 1095].includes(Number(sorgu.d)) ? Number(sorgu.d) : 365;
  const h = H[hk];
  const t = bugun();
  const v = vakalar().filter((c) => c.h === hk && c.teyit !== 'hatali' && c.belirti >= t - donem * GUN);
  // haftalık eğri
  const hb = haftaBasi(t), n = Math.ceil(donem / 7);
  const haftalar = Array.from({ length: n }, (_, i) => hb - (n - 1 - i) * 7 * GUN);
  const say = { K: haftalar.map(() => 0), O: haftalar.map(() => 0), S: haftalar.map(() => 0) };
  for (const c of v) { const i = Math.floor((haftaBasi(c.belirti) - haftalar[0]) / (7 * GUN)); if (i >= 0 && i < n) say[c.vakaTipi][i]++; }
  // yaş – cinsiyet
  const yc = { E: YAS_GRUPLARI.map(() => 0), K: YAS_GRUPLARI.map(() => 0) };
  for (const c of v) yc[c.cins][YAS_GRUPLARI.indexOf(yasGrubu(c.yas))]++;
  // yerleşim tablosu
  const rol = durum.rol;
  const yer = new Map();
  for (const c of v) { const k = rol.tip === 'bakanlik' ? c.il : rol.tip === 'il' ? c.ilce : c.kurum; if (!yer.has(k)) yer.set(k, { n: 0, K: 0, O: 0, S: 0 }); const o = yer.get(k); o.n++; o[c.vakaTipi]++; }
  const nufus = (k) => (rol.tip === 'bakanlik' ? IL[k].nufus : rol.tip === 'il' ? ilceler(rol.il).find((x) => x.ad === k)?.nufus : null);
  const yerL = [...yer.entries()].map(([k, o]) => ({ k, ad: rol.tip === 'bakanlik' ? ilAd(k) : k, ...o, hiz: nufus(k) ? (o.n / nufus(k)) * 100000 * (365 / donem) : null })).sort((a, b) => b.n - a.n);

  kok.innerHTML = `
    ${sayfaBas('Hazır Raporlar', `Seçilen hastalık için kişi – yer – zaman özelliklerine göre tanımlayıcı rapor · Kapsam: <b>${esc(kapsamAd())}</b>`, '<button class="dugme" onclick="window.print()">🖶 Yazdır</button>')}
    <div class="yigin">
      <form class="kart" id="rForm"><div class="kart-govde"><div class="suzgec">
        <label>Hastalık<select name="h">${HASTALIKLAR.slice().sort((a, b) => trKarsilastir(a.ad, b.ad)).map((x) => `<option value="${x.k}" ${x.k === hk ? 'selected' : ''}>${esc(x.ad)}</option>`).join('')}</select></label>
        <label>Dönem (belirti başlangıcına göre)<select name="d"><option value="90" ${donem === 90 ? 'selected' : ''}>Son 90 gün</option><option value="365" ${donem === 365 ? 'selected' : ''}>Son 1 yıl</option><option value="1095" ${donem === 1095 ? 'selected' : ''}>Son 3 yıl</option></select></label>
      </div></div></form>
      <div class="gostergeler">
        <div class="gosterge ana"><div class="ad">Toplam bildirim</div><div class="deger">${sayi(v.length)}</div><div class="alt">${esc(h.ad)} · ${esc(h.icd)}</div></div>
        <div class="gosterge"><div class="ad">Kesin vaka</div><div class="deger">${sayi(v.filter((c) => c.vakaTipi === 'K').length)}</div><div class="alt">${yuzde(v.filter((c) => c.vakaTipi === 'K').length, v.length)}</div></div>
        <div class="gosterge"><div class="ad">Olası / şüpheli vaka</div><div class="deger">${sayi(v.filter((c) => c.vakaTipi !== 'K').length)}</div><div class="alt">Vaka tipi güncellenmesi beklenenler dâhil</div></div>
        <div class="gosterge"><div class="ad">Ölüm</div><div class="deger">${sayi(v.filter((c) => c.sonuc === 'Ölü').length)}</div><div class="alt">Vaka durumu "Ölü"</div></div>
      </div>
      <section class="kart"><header><h2>Zaman – haftalık epidemi eğrisi (belirti başlangıç haftası)</h2></header><div class="kart-govde">${cubukGrafik({ etiketler: haftalar.map((x) => { const e = epiHafta(x); return `${String(e.yil).slice(2)}-H${String(e.hafta).padStart(2, '0')}`; }), seriler: [{ ad: 'Kesin Vaka', renk: RENK.kesin, deger: say.K }, { ad: 'Olası Vaka', renk: RENK.olasi, deger: say.O }, { ad: 'Şüpheli Vaka', renk: RENK.supheli, deger: say.S }], yBaslik: 'Vaka sayısı' })}</div></section>
      <div class="izgara k2">
        <section class="kart"><header><h2>Kişi – yaş grubu ve cinsiyet</h2></header><div class="kart-govde">${cubukGrafik({ etiketler: YAS_GRUPLARI, seriler: [{ ad: 'Erkek', renk: RENK.seri[0], deger: yc.E }, { ad: 'Kadın', renk: RENK.seri[1], deger: yc.K }], yBaslik: 'Vaka sayısı', xAdim: 1, yukseklik: 240 })}</div></section>
        <section class="kart"><header><h2>Yer – ${rol.tip === 'bakanlik' ? 'il' : rol.tip === 'il' ? 'ilçe' : 'kurum'} dağılımı</h2></header><div class="kart-govde sifir tablo-kap" style="max-height:300px;overflow:auto"><table class="tablo"><thead><tr><th>${rol.tip === 'bakanlik' ? 'İl' : rol.tip === 'il' ? 'İlçe' : 'Kurum'}</th><th class="sayi">Kesin</th><th class="sayi">Olası</th><th class="sayi">Şüpheli</th><th class="sayi">Toplam</th><th class="sayi">Hız (100.000'de, yıllık)</th></tr></thead><tbody>
          ${yerL.map((y) => `<tr><td>${esc(y.ad)}</td><td class="sayi">${sayi(y.K)}</td><td class="sayi">${sayi(y.O)}</td><td class="sayi">${sayi(y.S)}</td><td class="sayi"><b>${sayi(y.n)}</b></td><td class="sayi">${y.hiz == null ? '—' : sayi(y.hiz, 1)}</td></tr>`).join('') || '<tr><td colspan="6" class="bos">Kayıt yok</td></tr>'}
        </tbody></table></div></section>
      </div>
      <section class="kart"><header><h2>Dinamik rapor şablonları</h2></header><div class="kart-govde"><div class="izgara k3">
        ${SABLONLAR.map((s) => `<a class="gosterge" href="#/pivot?s=${s.k}"><div class="ad">Pivot şablonu</div><div style="font-weight:600;font-size:15px;margin:4px 0">${esc(s.ad)}</div><div class="alt">${esc(s.ack)}</div></a>`).join('')}
      </div><p class="kucuk-metin metin-ikincil" style="margin-top:10px">Bu hastalık için: <a href="#/pivot?s=tip&h=${hk}">"${esc(h.ad)}" – Yıl × Vaka Tipi tablosunu aç</a> · <a href="#/harita?h=${hk}&d=${donem === 1095 ? 0 : donem}">haritada göster</a></p></div></section>
    </div>`;
  $('#rForm', kok).addEventListener('change', (e) => { location.hash = '#/raporlar?' + new URLSearchParams(new FormData(e.currentTarget)); });
}

/* ------------------------------------------------------------------ */
/* Performans göstergeleri                                              */
/* ------------------------------------------------------------------ */
export function performans(kok, _p, sorgu) {
  const donem = [30, 90, 365].includes(Number(sorgu.d)) ? Number(sorgu.d) : 90;
  const rol = durum.rol;
  const t = bugun();
  const v = vakalar().filter((c) => c.bildirim >= t - donem * GUN);
  const g = gostergeler(v);
  const duzey = rol.tip === 'bakanlik' ? 'İl' : rol.tip === 'il' ? 'İlçe' : 'Kurum';
  const grup = new Map();
  for (const c of v) { const k = rol.tip === 'bakanlik' ? ilAd(c.il) : rol.tip === 'il' ? c.ilce : c.kurum; if (!grup.has(k)) grup.set(k, []); grup.get(k).push(c); }
  const satir = [...grup.entries()].map(([ad, l]) => ({ ad, g: gostergeler(l) })).sort((a, b) => b.g.toplam - a.g.toplam);
  const oranRozet = (a, b) => { if (!b) return '<span class="metin-ikincil">—</span>'; const o = (a / b) * 100; return `<span class="rozet ${o >= 90 ? 'yesil' : o >= 75 ? 'sari' : 'kirmizi'}">${o >= 90 ? '●' : o >= 75 ? '▲' : '▼'} %${sayi(o, 1)}</span>`; };

  kok.innerHTML = `
    ${sayfaBas('Performans Göstergeleri', `Bildirim ve inceleme süreçlerinin zamanlılık / tamlık göstergeleri · Kapsam: <b>${esc(kapsamAd())}</b>`, `<label class="kucuk-metin">Dönem <select id="pDonem"><option value="30" ${donem === 30 ? 'selected' : ''}>Son 30 gün</option><option value="90" ${donem === 90 ? 'selected' : ''}>Son 90 gün</option><option value="365" ${donem === 365 ? 'selected' : ''}>Son 1 yıl</option></select></label>`)}
    <div class="yigin">
      <div class="uyari-kutu bilgi"><span class="ik">ℹ️</span><div>Gerçekte bu göstergeler SİNA üzerindeki performans panosundan izlenir ve yönetici karnelerine yansır. Zamanlılık için birincil ölçüt, bildirimin <b>tanıdan sonraki ilk 6 saat</b> içinde yapılmasıdır; ayrıca inceleme gerektiren bildirimlerde <b>incelemenin tamamlanma oranı</b> izlenir.</div></div>
      <div class="gostergeler">
        <div class="gosterge ana"><div class="ad">Bildirim sayısı</div><div class="deger">${sayi(g.toplam)}</div><div class="alt">Son ${donem} gün</div></div>
        <div class="gosterge"><div class="ad">Zamanında bildirim (≤ 6 saat)</div><div class="deger">${yuzde(g.zamaninda, g.toplam)}</div><div class="alt">${sayi(g.zamaninda)} / ${sayi(g.toplam)}</div></div>
        <div class="gosterge"><div class="ad">Teyit tamamlama</div><div class="deger">${yuzde(g.teyitli, g.teyitGerek)}</div><div class="alt">${sayi(g.teyitli)} / ${sayi(g.teyitGerek)} teyit gerektiren bildirim</div></div>
        <div class="gosterge"><div class="ad">İnceleme tamamlama</div><div class="deger">${yuzde(g.incTamam, g.incGerek)}</div><div class="alt">${sayi(g.incTamam)} / ${sayi(g.incGerek)} form gerektiren bildirim</div></div>
        <div class="gosterge"><div class="ad">Kesin vaka oranı</div><div class="deger">${yuzde(g.kesin, g.toplam)}</div><div class="alt">Laboratuvarla doğrulama göstergesi</div></div>
      </div>
      <section class="kart"><header><h2>${duzey} bazında göstergeler</h2><div class="sag"><button class="dugme kucuk mavi" id="pExcel">⬇ Excel'e Aktar</button></div></header>
        <div class="kart-govde sifir tablo-kap"><table class="tablo"><thead><tr><th>${duzey}</th><th class="sayi">Bildirim</th><th>Zamanında bildirim</th><th>Teyit tamamlama</th><th>İnceleme tamamlama</th><th class="sayi">Kesin vaka oranı</th></tr></thead><tbody>
        ${satir.map((s) => `<tr><td>${esc(s.ad)}</td><td class="sayi">${sayi(s.g.toplam)}</td><td>${oranRozet(s.g.zamaninda, s.g.toplam)}</td><td>${oranRozet(s.g.teyitli, s.g.teyitGerek)}</td><td>${oranRozet(s.g.incTamam, s.g.incGerek)}</td><td class="sayi">${yuzde(s.g.kesin, s.g.toplam)}</td></tr>`).join('') || '<tr><td colspan="6" class="bos">Kayıt yok</td></tr>'}
        </tbody></table></div>
        <div class="tablo-alt"><span><span class="rozet yesil">● ≥ %90</span> <span class="rozet sari">▲ %75–90</span> <span class="rozet kirmizi">▼ &lt; %75</span> · Eşikler simülasyon içindir.</span></div></section>
    </div>`;
  $('#pDonem', kok).addEventListener('change', (e) => { location.hash = `#/performans?d=${e.target.value}`; });
  $('#pExcel', kok).addEventListener('click', () => {
    const r = [[duzey, 'Bildirim', 'Zamanında bildirim', 'Zamanında %', 'Teyit gerektiren', 'Teyidi tamamlanan', 'İnceleme gerektiren', 'İncelemesi tamamlanan', 'Kesin vaka']];
    for (const s of satir) r.push([s.ad, s.g.toplam, s.g.zamaninda, sayi(s.g.zamanindaOran * 100, 1), s.g.teyitGerek, s.g.teyitli, s.g.incGerek, s.g.incTamam, s.g.kesin]);
    indir(`izci-sim_performans_${isoGun(t)}.csv`, csvYap(r));
  });
}
