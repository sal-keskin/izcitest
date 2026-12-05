// Bildirimi zorunlu bulaşıcı hastalıklar (Yönetmelik Ek-1) ve standart vaka tanımları (Ek-3).
// Liste ve tanım metinleri resmî mevzuat metninden alınmıştır (assets/data/ek3.js).
import { $, $$, esc, trKucuk } from '../util.js';
import { HASTALIKLAR, OZEL_SISTEMLER, H } from '../veri.js';
import { sayfaBas } from '../ortak.js';

let EK1 = null;
let arama = '';
let yalniz = '';

export function ciz(kok, _p, sorgu) {
  if (!EK1) {
    kok.innerHTML = `${sayfaBas('Hastalıklar ve Vaka Tanımları')}<div class="kart"><div class="bos">Vaka tanımları yükleniyor…</div></div>`;
    import('../../data/ek3.js').then((m) => { EK1 = m.EK1; if (document.body.contains(kok) && location.hash.startsWith('#/tanimlar')) ciz(kok, _p, sorgu); });
    return;
  }
  const simH = new Map(HASTALIKLAR.filter((h) => h.ek1).map((h) => [h.ek1, h]));
  const ozel = new Map(OZEL_SISTEMLER.map((o) => [o.ek1, o]));
  const secNo = Number(sorgu.h) || 0;
  const sec = EK1.find((x) => x.no === secNo);

  const satir = (x) => {
    const h = simH.get(x.no), o = ozel.get(x.no);
    return `<tr data-no="${x.no}" class="${x.no === secNo ? 'secili' : ''}" style="cursor:pointer">
      <td class="sayi">${x.no}</td>
      <td><a href="#/tanimlar?h=${x.no}">${esc(x.ad)}</a></td>
      <td class="dar">${h ? esc(h.icd) : '<span class="metin-ikincil">—</span>'}</td>
      <td class="dar">${h?.vif ? '<span class="rozet mavi">✔ Vaka</span>' : ''} ${h?.tif ? '<span class="rozet turuncu">✔ Temaslı</span>' : ''}</td>
      <td class="dar">${h?.teyit ? '<span class="rozet sari">Teyit</span>' : ''}</td>
      <td>${o ? `<span class="rozet koyu" title="${esc(o.sistem)}">Özel sistem</span>` : h ? '<span class="rozet yesil">Simülasyonda var</span>' : ''}</td>
    </tr>`;
  };
  const suz = (x) => {
    if (arama && !trKucuk(x.ad).includes(trKucuk(arama))) return false;
    const h = simH.get(x.no);
    if (yalniz === 'sim') return !!h;
    if (yalniz === 'vif') return !!h?.vif;
    if (yalniz === 'tif') return !!h?.tif;
    if (yalniz === 'teyit') return !!h?.teyit;
    if (yalniz === 'ozel') return ozel.has(x.no);
    return true;
  };

  kok.innerHTML = `
    ${sayfaBas('Hastalıklar ve Vaka Tanımları', 'Bulaşıcı Hastalıklar Sürveyans ve Kontrol Esasları Yönetmeliği <b>Ek-1</b> (bildirimi zorunlu 81 hastalık, etken ve durum) ve <b>Ek-3</b> (standart vaka tanımları).')}
    <div class="izgara k21">
      <section class="kart">
        <header><h2>Ek-1 · Bildirimi zorunlu bulaşıcı hastalıklar</h2></header>
        <div class="kart-govde"><div class="suzgec">
          <label>Hastalık adında ara<input type="search" id="tAra" value="${esc(arama)}" placeholder="ör. kızamık"></label>
          <label>Göster<select id="tYalniz">
            ${[['', 'Tümü (81)'], ['sim', 'Simülasyonda bildirimi üretilenler'], ['vif', 'Vaka inceleme formu olanlar'], ['tif', 'Temaslı inceleme formu olanlar'], ['teyit', 'Teyit gerektirenler (simülasyon varsayımı)'], ['ozel', 'Özel bildirim sistemi olanlar']].map(([k, ad]) => `<option value="${k}" ${yalniz === k ? 'selected' : ''}>${ad}</option>`).join('')}
          </select></label>
        </div></div>
        <div class="tablo-kap" style="max-height:62vh;overflow:auto"><table class="tablo" id="tanimTablo"><thead><tr><th class="sayi">No</th><th>Hastalık / etken / durum</th><th>ICD-10</th><th>İZCİ formu</th><th>Teyit</th><th>Durum</th></tr></thead>
          <tbody>${EK1.filter(suz).map(satir).join('') || '<tr><td colspan="6" class="bos">Eşleşen hastalık yok</td></tr>'}</tbody></table></div>
        <div class="tablo-alt"><span>ICD-10 kodları ve "teyit" işaretleri simülasyon içindir; gerçek bildirim kod listesi Sağlık Kodlama Referans Sunucusu'nda (SKRS) yayımlanır. Form sütunu HSGM'nin 2026 tarihli sunumundaki "İZCİ – Vaka/Temaslı İnceleme Formları" tablosuna dayanır.</span></div>
      </section>
      <section class="kart" id="tanimKart">
        ${sec ? `<header><h2>${sec.no}. ${esc(sec.ad)}</h2></header>
          <div class="kart-govde yigin">
            ${ozel.has(sec.no) ? `<div class="uyari-kutu bilgi"><span class="ik">ℹ️</span><div>Bu hastalık kendi özel sistemi üzerinden izlenir: <b>${esc(ozel.get(sec.no).sistem)}</b>. Simülasyonda bildirimi üretilmez.</div></div>` : ''}
            ${simH.has(sec.no) ? `<p class="kucuk-metin"><a class="dugme kucuk" href="#/bildirimler?h=${simH.get(sec.no).k}">Bildirimleri listele</a> <a class="dugme kucuk" href="#/raporlar?h=${simH.get(sec.no).k}">Hazır rapor</a> <a class="dugme kucuk" href="#/harita?h=${simH.get(sec.no).k}">Harita</a></p>` : ''}
            <div class="vaka-tanimi">${esc(sec.tanim || 'Bu başlık için Ek-3\'te ayrı bir vaka tanımı metni yer almamaktadır.')}</div>
            <p class="kucuk-metin metin-ikincil">Kaynak: Bulaşıcı Hastalıklar Sürveyans ve Kontrol Esasları Yönetmeliği, Ek-3 (Değişik: RG-4/5/2019-30764). Metin eğitim amacıyla aktarılmıştır; güncel ve bağlayıcı metin için <a href="https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=11347&MevzuatTur=7&MevzuatTertip=5" target="_blank" rel="noopener">mevzuat.gov.tr</a>'ye bakınız.</p>
          </div>`
    : `<header><h2>Standart vaka tanımı</h2></header><div class="kart-govde yigin">
          <p>Vaka tanımını görmek için soldaki listeden bir hastalık seçiniz.</p>
          <div class="uyari-kutu bilgi"><span class="ik">ℹ️</span><div><b>Vaka tipleri</b><ul class="liste-sade">
            <li><b>Şüpheli vaka:</b> Klinik tanımlamaya uyan vaka.</li>
            <li><b>Olası vaka:</b> Klinik tanımlamaya uyan ve epidemiyolojik bağlantısı olan ya da destekleyici laboratuvar bulgusu bulunan vaka.</li>
            <li><b>Kesin vaka:</b> Doğrulayıcı laboratuvar kriterleriyle doğrulanan vaka.</li></ul>
            Her hastalık için hangi vaka tiplerinin tanımlı olduğu ve ölçütleri Ek-3'te ayrı ayrı belirtilmiştir; yukarıdaki özet genel çerçevedir.</div></div>
          <h3 style="font-size:14px">Özel bildirim sistemi olan hastalıklar</h3>
          <ul class="liste-sade">${OZEL_SISTEMLER.map((o) => `<li><a href="#/tanimlar?h=${o.ek1}">${esc(o.ad)}</a> – ${esc(o.sistem)}</li>`).join('')}</ul>
        </div>`}
      </section>
    </div>`;

  const yeniden = () => ciz(kok, _p, sorgu);
  $('#tAra', kok).addEventListener('input', (e) => {
    arama = e.target.value;
    const tb = $('#tanimTablo tbody', kok);
    tb.innerHTML = EK1.filter(suz).map(satir).join('') || '<tr><td colspan="6" class="bos">Eşleşen hastalık yok</td></tr>';
  });
  $('#tYalniz', kok).addEventListener('change', (e) => { yalniz = e.target.value; yeniden(); });
  $('#tanimTablo', kok).addEventListener('click', (e) => { const tr = e.target.closest('tr[data-no]'); if (tr && !e.target.closest('a')) location.hash = `#/tanimlar?h=${tr.dataset.no}`; });
  if (sec) $('tr.secili', kok)?.scrollIntoView({ block: 'nearest' });
  void $$; void H;
}
