// Bildirim Listesi ve manuel bildirim (Form 014) ekranları.
import { $, esc, GUN, sayi, fmtTarih, fmtTarihSaat, isoGun, isoDakika, isoCoz, trKucuk, trKarsilastir, indir, csvYap, bildir, degisti } from '../util.js';
import { durum, vakalar, bugun, simdi, H, HASTALIKLAR, VAKA_TIPI, TEYIT, INCELEME, KURUM_TIPI, ILLER, ilAd, ilceler, kurumlar, merkezIlce, kimlik, vakaEkle, kapsamAd, MAHALLE } from '../veri.js';
import { sayfaBas, vakaSatiri, VAKA_BASLIK } from '../ortak.js';

const SAYFA = 20;
let suz = null; // süzgeç durumu (liste–detay arasında korunur)
let sonSorgu = null;
const bosSuz = () => ({ bas: '', bit: '', h: '', tip: '', teyit: '', inceleme: '', il: '', ilce: '', kurumTip: '', ara: '', senaryo: '', sirala: 'bildirim', yon: -1, sayfa: 1 });

function uygula(v, s) {
  const bas = isoCoz(s.bas), bit = isoCoz(s.bit);
  const ara = trKucuk(s.ara.trim());
  let l = v.filter((c) => (!bas || c.bildirim >= bas) && (!bit || c.bildirim < bit + GUN)
    && (!s.h || c.h === s.h) && (!s.tip || c.vakaTipi === s.tip) && (!s.teyit || c.teyit === s.teyit) && (!s.inceleme || c.inceleme === s.inceleme)
    && (!s.il || c.il === s.il) && (!s.ilce || c.ilce === s.ilce) && (!s.kurumTip || c.kurumTip === s.kurumTip) && (!s.senaryo || c.senaryo)
    && (!ara || trKucuk(c.no).includes(ara) || trKucuk(c.kurum).includes(ara) || trKucuk(H[c.h].ad).includes(ara) || trKucuk(H[c.h].icd).includes(ara)));
  const al = { bildirim: (c) => c.bildirim, h: (c) => H[c.h].ad, tip: (c) => 'SOK'.indexOf(c.vakaTipi), yer: (c) => ilAd(c.il) + c.ilce, kurum: (c) => c.kurum, no: (c) => c.no }[s.sirala];
  l = l.slice().sort((a, b) => { const x = al(a), y = al(b); return (typeof x === 'number' ? x - y : trKarsilastir(x, y)) * s.yon; });
  return l;
}

export function liste(kok, _p, sorgu) {
  const anahtar = JSON.stringify(sorgu);
  if (!suz || anahtar !== sonSorgu) {
    sonSorgu = anahtar;
    suz = bosSuz();
    if (sorgu.teyit) suz.teyit = sorgu.teyit;
    if (sorgu.inceleme) suz.inceleme = sorgu.inceleme;
    if (sorgu.h) suz.h = sorgu.h;
    if (sorgu.il) suz.il = sorgu.il;
    if (sorgu.senaryo) suz.senaryo = '1';
    if (sorgu.gun) suz.bas = isoGun(bugun() - (Number(sorgu.gun) - 1) * GUN);
  }
  const rol = durum.rol;
  const tum = vakalar();
  const ilGoster = rol.tip !== 'hastane';
  const baslik = suz.teyit === 'bekliyor' && sorgu.teyit ? 'Teyit Bekleyen Bildirimler' : suz.inceleme === 'bekliyor' && sorgu.inceleme ? 'İnceleme Bekleyen Bildirimler' : 'Bildirim Listesi';

  kok.innerHTML = `
    ${sayfaBas(baslik, `Kapsam: <b>${esc(kapsamAd())}</b> · Bildirimi zorunlu bulaşıcı hastalık bildirimleri (e-Nabız üzerinden gelen Form 014 paketleri ve manuel girişler)`,
      `<a class="dugme birincil" href="#/yeni">＋ Yeni Bildirim</a><button class="dugme mavi" id="excelBtn">⬇ Excel'e Aktar</button>`)}
    <div class="yigin">
      <form class="kart" id="suzForm"><div class="kart-govde"><div class="suzgec">
        <label>Bildirim tarihi (başlangıç)<input type="date" name="bas" value="${esc(suz.bas)}"></label>
        <label>Bildirim tarihi (bitiş)<input type="date" name="bit" value="${esc(suz.bit)}"></label>
        <label>Hastalık<select name="h"><option value="">Tümü</option>${HASTALIKLAR.slice().sort((a, b) => trKarsilastir(a.ad, b.ad)).map((h) => `<option value="${h.k}" ${suz.h === h.k ? 'selected' : ''}>${esc(h.ad)} (${h.icd})</option>`).join('')}</select></label>
        <label>Vaka tipi<select name="tip"><option value="">Tümü</option>${Object.entries(VAKA_TIPI).map(([k, a]) => `<option value="${k}" ${suz.tip === k ? 'selected' : ''}>${a}</option>`).join('')}</select></label>
        <label>Teyit durumu<select name="teyit"><option value="">Tümü</option>${Object.entries(TEYIT).map(([k, a]) => `<option value="${k}" ${suz.teyit === k ? 'selected' : ''}>${a}</option>`).join('')}</select></label>
        <label>İnceleme durumu<select name="inceleme"><option value="">Tümü</option>${Object.entries(INCELEME).map(([k, a]) => `<option value="${k}" ${suz.inceleme === k ? 'selected' : ''}>${a}</option>`).join('')}</select></label>
        ${rol.tip === 'bakanlik' ? `<label>İl<select name="il"><option value="">Tümü</option>${ILLER.map((i) => `<option value="${i.k}" ${suz.il === i.k ? 'selected' : ''}>${esc(i.ad)}</option>`).join('')}</select></label>` : ''}
        ${rol.tip === 'il' ? `<label>İlçe<select name="ilce"><option value="">Tümü</option>${ilceler(rol.il).map((x) => x.ad).sort(trKarsilastir).map((a) => `<option ${suz.ilce === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></label>` : ''}
        ${rol.tip !== 'hastane' ? `<label>Kurum tipi<select name="kurumTip"><option value="">Tümü</option>${Object.entries(KURUM_TIPI).map(([k, a]) => `<option value="${k}" ${suz.kurumTip === k ? 'selected' : ''}>${a}</option>`).join('')}</select></label>` : ''}
        <label>Ara (bildirim no, kurum, ICD-10)<input type="search" name="ara" value="${esc(suz.ara)}" placeholder="Örn. B05"></label>
        <label>Eğitim senaryosu<select name="senaryo"><option value="">Tüm bildirimler</option><option value="1" ${suz.senaryo ? 'selected' : ''}>Yalnız senaryo vakaları (★)</option></select></label>
        <div class="eylem"><button class="dugme birincil" type="submit">Sorgula</button><button class="dugme" type="button" id="temizBtn">Temizle</button></div>
      </div></div></form>
      <section class="kart"><div class="kart-govde sifir"><div class="tablo-kap" id="tabloKap"></div><div class="tablo-alt" id="tabloAlt"></div></div></section>
    </div>`;

  const f = $('#suzForm', kok);
  const tabloCiz = () => {
    const l = uygula(tum, suz);
    const sayfaSay = Math.max(1, Math.ceil(l.length / SAYFA));
    suz.sayfa = Math.min(suz.sayfa, sayfaSay);
    const i0 = (suz.sayfa - 1) * SAYFA;
    const dilim = l.slice(i0, i0 + SAYFA);
    const ok = (k) => (suz.sirala === k ? (suz.yon > 0 ? ' ▲' : ' ▼') : '');
    const bas = `<tr><th><button data-sirala="no">Bildirim No${ok('no')}</button></th><th><button data-sirala="bildirim">Bildirim Zamanı${ok('bildirim')}</button></th><th><button data-sirala="h">Hastalık (ICD-10)${ok('h')}</button></th><th><button data-sirala="tip">Vaka Tipi${ok('tip')}</button></th>${ilGoster ? `<th><button data-sirala="yer">İl / İlçe${ok('yer')}</button></th>` : ''}<th><button data-sirala="kurum">Bildirimi Yapan Kurum${ok('kurum')}</button></th><th>Teyit</th><th>İnceleme</th><th></th></tr>`;
    $('#tabloKap', kok).innerHTML = `<table class="tablo" id="bildirimTablo"><thead>${bas}</thead><tbody>${dilim.map((c) => vakaSatiri(c, { ilGoster })).join('') || `<tr><td colspan="9" class="bos">Ölçütlere uyan bildirim bulunamadı.</td></tr>`}</tbody></table>`;
    $('#tabloAlt', kok).innerHTML = `<span>${sayi(l.length)} kayıttan ${l.length ? sayi(i0 + 1) : 0} - ${sayi(Math.min(i0 + SAYFA, l.length))} arasındaki kayıtlar gösteriliyor</span>
      <span class="sayfalar"><button class="dugme kucuk" data-s="1" ${suz.sayfa <= 1 ? 'disabled' : ''}>« İlk</button><button class="dugme kucuk" data-s="${suz.sayfa - 1}" ${suz.sayfa <= 1 ? 'disabled' : ''}>‹ Önceki</button>
      <span>Sayfa ${suz.sayfa} / ${sayfaSay}</span><button class="dugme kucuk" data-s="${suz.sayfa + 1}" ${suz.sayfa >= sayfaSay ? 'disabled' : ''}>Sonraki ›</button><button class="dugme kucuk" data-s="${sayfaSay}" ${suz.sayfa >= sayfaSay ? 'disabled' : ''}>Son »</button></span>`;
    return l;
  };
  tabloCiz();

  f.addEventListener('submit', (e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)); Object.assign(suz, bosSuz(), d, { sirala: suz.sirala, yon: suz.yon, sayfa: 1 }); tabloCiz(); });
  $('#temizBtn', kok).addEventListener('click', () => { suz = null; liste(kok, [], sorgu); });
  kok.addEventListener('click', (e) => {
    const s = e.target.closest('[data-sirala]');
    if (s) { const k = s.dataset.sirala; if (suz.sirala === k) suz.yon *= -1; else { suz.sirala = k; suz.yon = k === 'bildirim' ? -1 : 1; } tabloCiz(); return; }
    const p = e.target.closest('[data-s]');
    if (p && !p.disabled) { suz.sayfa = Number(p.dataset.s); tabloCiz(); $('#tabloKap', kok).scrollIntoView({ block: 'nearest' }); }
  });
  $('#excelBtn', kok).addEventListener('click', () => {
    const l = uygula(tum, suz);
    const satir = [['Bildirim No', 'Bildirim Zamanı', 'Tanı Zamanı', 'Belirti Başlangıç Tarihi', 'Hastalık', 'ICD-10', 'Vaka Tipi', 'Vaka Durumu', 'İl', 'İlçe', 'Kurum', 'Kurum Tipi', 'Veri Kaynağı', 'Cinsiyet', 'Yaş', 'Uyruk', 'Teyit', 'İnceleme']];
    for (const c of l) satir.push([c.no, fmtTarihSaat(c.bildirim), fmtTarihSaat(c.tani), fmtTarih(c.belirti), H[c.h].ad, H[c.h].icd, VAKA_TIPI[c.vakaTipi], c.sonuc, ilAd(c.il), c.ilce, c.kurum, KURUM_TIPI[c.kurumTip], c.kaynak, c.cins === 'E' ? 'Erkek' : 'Kadın', c.yas, c.uyruk, TEYIT[c.teyit], INCELEME[c.inceleme]]);
    indir(`izci-sim_bildirim-listesi_${isoGun(bugun())}.csv`, csvYap(satir));
    bildir(`${sayi(l.length)} kayıt dışa aktarıldı (kimlik bilgisi içermez).`, 'basari');
  });
}

/* ------------------------------------------------------------------ */
/* Yeni Bildirim (Form 014) — manuel giriş                              */
/* ------------------------------------------------------------------ */
export function yeni(kok) {
  const rol = durum.rol;
  const il0 = rol.il;
  const ilce0 = rol.ilce || merkezIlce(il0);
  const kurum0 = rol.kurum || kurumlar(il0, ilce0)[0].ad;
  const simdiMs = simdi();
  kok.innerHTML = `
    ${sayfaBas('Yeni Bildirim (Form 014) – Manuel Giriş', 'Gerçekte bildirimler, hekim AHBS / HBYS / MBYS\'de bildirime esas bir ICD-10 kodu girdiğinde açılan Form 014 ile e-Nabız üzerinden kendiliğinden gelir. Elektronik altyapının kullanılamadığı durumlarda (ör. afet) manuel giriş yapılabilir.')}
    <form class="kart" id="yeniForm" novalidate>
      <div class="kart-govde yigin">
        <div class="uyari-kutu bilgi"><span class="ik">ℹ️</span><div>Kimlik alanları <b>kurgusaldır</b>; lütfen gerçek kişilere ait bilgi girmeyiniz. <span class="rozet gri">*</span> işaretli alanlar zorunludur.</div></div>
        <div id="hatalar" role="alert"></div>
        <div class="bilgi-izgara">
          <fieldset class="bilgi-kutu"><h3>:: Hastalık Bilgileri</h3><div class="kart-govde yigin">
            <label class="alan-ad">* Hastalık adı (ICD-10)<select name="h" required><option value="">Seçiniz…</option>${HASTALIKLAR.slice().sort((a, b) => trKarsilastir(a.ad, b.ad)).map((h) => `<option value="${h.k}">${esc(h.ad)} (${h.icd})</option>`).join('')}</select></label>
            <div id="tanimIpucu" class="kucuk-metin metin-ikincil"></div>
          </div></fieldset>
          <fieldset class="bilgi-kutu"><h3>:: Hastalık Durumu</h3><div class="kart-govde yigin">
            <label class="alan-ad">* Vaka tipi<select name="vakaTipi" required><option value="">Seçiniz…</option><option value="S">Şüpheli Vaka</option><option value="O">Olası Vaka</option><option value="K">Kesin Vaka</option></select></label>
            <label class="alan-ad">* Belirtilerin başlama tarihi<input type="date" name="belirti" required max="${isoGun(simdiMs)}"></label>
            <label class="alan-ad">* Tanı tarihi ve saati<input type="datetime-local" name="tani" required value="${isoDakika(simdiMs)}" max="${isoDakika(simdiMs)}"></label>
            <label class="alan-ad">* Vaka durumu<select name="sonuc"><option>Sağ</option><option>Ölü</option></select></label>
            <p class="kucuk-metin metin-ikincil">Bildirim zamanı kayıt anında sistem tarafından atanır: <b>${fmtTarihSaat(simdiMs)}</b></p>
          </div></fieldset>
          <fieldset class="bilgi-kutu"><h3>:: Bildirimi Yapan Kurum</h3><div class="kart-govde yigin">
            <label class="alan-ad">İl / İlçe<input type="text" value="${esc(ilAd(il0))} / ${esc(ilce0)}" disabled></label>
            <label class="alan-ad">* Kurum adı<select name="kurum">${kurumlar(il0, ilce0).map((k) => `<option value="${esc(k.ad)}" data-tip="${k.tip}" ${k.ad === kurum0 ? 'selected' : ''}>${esc(k.ad)}</option>`).join('')}</select></label>
            <label class="alan-ad">Bildirimi yapan kişi<input type="text" value="${esc(rol.ad)}" disabled></label>
          </div></fieldset>
          <fieldset class="bilgi-kutu"><h3>:: Hastanın Kimlik Bilgileri (kurgusal)</h3><div class="kart-govde yigin">
            <label class="alan-ad">* Adı Soyadı<input type="text" name="adSoyad" required maxlength="50" placeholder="Kurgusal bir ad yazınız"></label>
            <label class="alan-ad">* Cinsiyeti<select name="cins"><option value="K">Kadın</option><option value="E">Erkek</option></select></label>
            <label class="alan-ad">* Yaşı<input type="number" name="yas" min="0" max="110" required></label>
            <label class="alan-ad">Uyruğu<select name="uyruk"><option>T.C.</option><option>Yabancı uyruklu</option></select></label>
          </div></fieldset>
          <fieldset class="bilgi-kutu"><h3>:: Adres Bilgileri</h3><div class="kart-govde yigin">
            <label class="alan-ad">* Adres tipi<select name="adresTip" required><option value="">Seçiniz…</option><option>İkamet adresi</option><option>İş adresi</option><option>Geçici adres</option></select></label>
            <label class="alan-ad">Mahalle<select name="mahalle">${MAHALLE.map((m) => `<option>${m}</option>`).join('')}</select></label>
            <label class="alan-ad">Açık adres<input type="text" name="adres" maxlength="80" placeholder="Kurgusal adres"></label>
          </div></fieldset>
        </div>
        <div class="form-eylem"><button class="dugme birincil" type="submit">Bildirimi Kaydet</button><a class="dugme" href="#/bildirimler">Vazgeç</a></div>
      </div>
    </form>`;

  const f = $('#yeniForm', kok);
  f.h.addEventListener('change', () => {
    const h = H[f.h.value];
    if (!h) { $('#tanimIpucu', kok).textContent = ''; return; }
    const yok = ['S', 'O', 'K'].filter((t, i) => !h.tip[i]).map((t) => VAKA_TIPI[t]);
    $('#tanimIpucu', kok).innerHTML = `${h.vif ? '• Bu hastalık için İZCİ\'de <b>Vaka İnceleme Formu</b> doldurulur.' : '• Bu hastalık için vaka inceleme formu bulunmuyor.'}${h.tif ? '<br>• <b>Temaslı İnceleme Formu</b> da doldurulur.' : ''}${h.teyit ? '<br>• Teyit gerektiren (özellikli) bildirimdir.' : ''}${yok.length ? `<br>• Simülasyonda bu hastalık için tanımlanmamış vaka tipi: ${yok.join(', ')}.` : ''} <a href="#/tanimlar?h=${h.ek1}">Standart vaka tanımını aç</a>`;
  });

  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    const hata = [], uyari = [];
    const h = H[d.h];
    const belirti = isoCoz(d.belirti), tani = isoCoz(d.tani), yas = Number(d.yas);
    if (!h) hata.push('Hastalık seçilmelidir.');
    if (!d.vakaTipi) hata.push('Vaka tipi (şüpheli / olası / kesin) seçilmelidir.');
    if (!belirti) hata.push('Belirtilerin başlama tarihi girilmelidir.');
    if (!tani) hata.push('Tanı tarihi girilmelidir.');
    if (!d.adSoyad?.trim()) hata.push('Hastanın adı soyadı (kurgusal) girilmelidir.');
    if (d.yas === '' || Number.isNaN(yas) || yas < 0 || yas > 110) hata.push('Geçerli bir yaş girilmelidir.');
    if (!d.adresTip) hata.push('Adres tipi zorunludur.');
    if (belirti && tani && belirti > tani) hata.push('Belirtilerin başlama tarihi tanı tarihinden sonra olamaz. (Belirti başlangıç, tanı ve bildirim tarihleri birbirine karıştırılmamalıdır.)');
    if (tani && tani > simdi() + 60000) hata.push('Tanı zamanı ileri bir tarih olamaz.');
    if (h && d.vakaTipi && !h.tip['SOK'.indexOf(d.vakaTipi)]) hata.push(`"${h.ad}" için "${VAKA_TIPI[d.vakaTipi]}" sınıfı tanımlı değildir. Standart vaka tanımına (Yönetmelik Ek-3) göre vaka tipini seçiniz.`);
    if (h && ['konjsifiliz'].includes(h.k) && yas > 2) hata.push(`Mantıksal tutarsızlık: ${yas} yaşındaki bir kişide "${h.ad}" bildirilemez. ICD-10 kodunu kontrol ediniz.`);
    if (belirti && tani && tani - belirti > 60 * GUN) uyari.push('Belirti başlangıcı ile tanı arasında 60 günden uzun süre var; tarihleri kontrol ediniz.');
    if (tani && simdi() - tani > 24 * 3600000) uyari.push('Tanıdan sonra 24 saatten fazla zaman geçmiş: bu kayıt "gecikmiş bildirim" olarak işaretlenecektir.');
    const kutu = $('#hatalar', kok);
    if (hata.length) {
      kutu.innerHTML = `<div class="uyari-kutu hata"><span class="ik">⛔</span><div><b>Bildirim kaydedilemedi:</b><ul class="liste-sade">${hata.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`;
      kutu.scrollIntoView({ block: 'center' });
      return;
    }
    const opt = f.kurum.selectedOptions[0];
    const [ad, ...soy] = d.adSoyad.trim().split(/\s+/);
    const c = vakaEkle({
      h: h.k, il: il0, ilce: ilce0, kurum: d.kurum, kurumTip: opt.dataset.tip, kaynak: 'Manuel',
      tani, bildirim: simdi(), belirti, vakaTipi: d.vakaTipi, cins: d.cins, yas, uyruk: d.uyruk, sonuc: d.sonuc,
      teyit: h.teyit ? 'bekliyor' : 'gerekmez', inceleme: h.vif ? 'bekliyor' : 'gerekmez', mahalle: d.mahalle,
      kimlikSabit: { ad, soyad: soy.join(' '), adSoyad: d.adSoyad.trim(), baba: '—', tc: 'Kurgusal kayıt', dogum: null, telefon: '—', mahalle: d.mahalle, adres: `${d.mahalle} Mah. ${d.adres || ''} (${d.adresTip})`, hekim: rol.ad, islemNo: 'Manuel' },
    });
    degisti();
    bildir(`Bildirim kaydedildi: ${c.no}${uyari.length ? ' · ' + uyari[0] : ''}`, uyari.length ? 'bilgi' : 'basari');
    location.hash = `#/vaka/${c.id}`;
  });
}
