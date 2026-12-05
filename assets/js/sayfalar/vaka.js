// Vaka (bildirim) detay sayfası: Form 014 bilgileri, teyit, vaka tipi güncelleme,
// vaka / temaslı / saha inceleme formları, paket geçmişi ve işlem günlüğü.
import { $, $$, esc, GUN, fmtTarih, fmtTarihSaat, isoGun, isoCoz, modal, onayla, bildir, degisti, sayi, hash } from '../util.js';
import { durum, vakaGetir, vakaGuncelle, kapsamda, kimlik, paketler, H, VAKA_TIPI, TEYIT, KURUM_TIPI, ilAd, simdi, bugun, ROL_AD } from '../veri.js';
import { vakaFormu, temasliFormu, SAHA_FORMU, formCiz, formOku, doluluk, ornekYanit } from '../formlar.js';
import { tipRozet, teyitRozet, incRozet } from '../ortak.js';

let sekme = 'bildirim';
let sonId = null;
let ornekDeger = null; // "Örnek yanıtlarla doldur" ile üretilen, henüz kaydedilmemiş yanıtlar

export async function tanimGoster(ek1No) {
  const { EK1 } = await import('../../data/ek3.js');
  const k = EK1.find((x) => x.no === ek1No);
  modal({
    baslik: `Standart Vaka Tanımı – ${k.ad}`, genis: true,
    govde: `<p class="kucuk-metin metin-ikincil">Kaynak: Bulaşıcı Hastalıklar Sürveyans ve Kontrol Esasları Yönetmeliği, Ek-3 (Değişik: RG-4/5/2019-30764). Güncel metin için mevzuat.gov.tr'ye bakınız.</p><div class="vaka-tanimi">${esc(k.tanim || 'Bu başlık için Ek-3\'te ayrı bir vaka tanımı metni yer almamaktadır.')}</div>`,
  });
}

function yetki(c) {
  const r = durum.rol;
  const kendiKurumu = r.tip === 'hastane' && c.kurum === r.kurum;
  return {
    teyit: kendiKurumu || r.tip === 'il' || (r.tip === 'ilce' && ['asm', 'ozel'].includes(c.kurumTip)),
    form: r.tip !== 'bakanlik',
    saha: r.tip === 'ilce' || r.tip === 'il',
    tip: r.tip !== 'bakanlik',
  };
}

export function ciz(kok, [id]) {
  const c = vakaGetir(id);
  if (!c || !kapsamda(c)) {
    kok.innerHTML = `<div class="kart"><div class="bos">Bildirim bulunamadı veya rolünüzün kapsamı dışında. <a href="#/bildirimler">Bildirim listesine dön</a></div></div>`;
    return;
  }
  if (sonId !== id) { sekme = 'bildirim'; sonId = id; }
  const h = H[c.h];
  const k = kimlik(c);
  const y = yetki(c);
  const gecikmeSaat = (c.bildirim - c.tani) / 3600000;
  const tutarsiz = c.h === 'konjsifiliz' && c.yas > 2;
  const temasli = c.temaslilar || [];
  const sekmeler = [
    ['bildirim', 'Bildirim Bilgileri (Form 014)'],
    ['paket', `Bildirim Paketleri (${paketler(c).length})`],
    ...(h.vif ? [['vif', 'Vaka İnceleme Formu']] : []),
    ...(h.tif || h.ink ? [['temasli', `Temaslı Takibi (${temasli.length})`]] : []),
    ['saha', 'Saha İnceleme (Filyasyon)'],
    ['lab', 'Laboratuvar'],
    ['gecmis', 'İşlem Geçmişi'],
  ];
  if (!sekmeler.some((s) => s[0] === sekme)) sekme = 'bildirim';

  const uyarilar = [];
  if (c.senaryo) uyarilar.push(`<div class="uyari-kutu bilgi"><span class="ik">★</span><div><b>Eğitim senaryosu vakası.</b> ${esc(c.not || '')} <a href="#/egitim">Senaryolara git</a></div></div>`);
  if (c.teyit === 'bekliyor') uyarilar.push(`<div class="uyari-kutu dikkat"><span class="ik">⏳</span><div><b>Bu bildirim teyit bekliyor.</b> Teyit gerektiren bildirimlerde hastane sürveyans sorumlusu, tanıyı giren hekimle görüşerek tanıyı doğruladıktan sonra vakayı teyit eder. ICD-10 kodu yanlışlıkla girilmediği sürece hekimin koyduğu tüm tanılar (şüpheli / olası / kesin) "teyit edildi" olarak işaretlenir.${c.hataliKod ? `<br><i>${esc(c.hataliKod)}</i>` : ''}</div></div>`);
  if (c.teyit === 'hatali') uyarilar.push('<div class="uyari-kutu hata"><span class="ik">✖</span><div><b>Hatalı tanı kodu olarak işaretlendi.</b> Bu kayıt vaka sayılarına dâhil edilmez; doğru tanı kodu ile yeni bildirim kaynağında (HBYS / AHBS) yapılmalıdır.</div></div>');
  if (tutarsiz && c.teyit !== 'hatali') uyarilar.push(`<div class="uyari-kutu hata"><span class="ik">⚠️</span><div><b>Mantıksal tutarsızlık:</b> ${c.yas} yaşındaki kişide "${esc(h.ad)}" bildirimi. Sistem, vaka verileri arasındaki mantıksal bağlantı hatalarını işaretler; tanı kodunu hekimle görüşerek doğrulayınız.</div></div>`);
  if (c.mukerrer?.length) uyarilar.push(`<div class="uyari-kutu bilgi"><span class="ik">⧉</span><div><b>Olası mükerrer bildirim:</b> Aynı kişi için aynı hastalıktan başka bildirim(ler) var: ${c.mukerrer.map((m) => `<a href="#/vaka/${esc(m)}">${esc(vakaGetir(m)?.no || m)}</a>`).join(', ')}. Tekilleştirmeyi sistem yapar; mükerrer başvurulara yol açabilen hastalıklarda (ör. bruselloz) kaynağında bildirimi kısıtlamak doğru değildir.</div></div>`);
  if (gecikmeSaat > 24) uyarilar.push(`<div class="uyari-kutu dikkat"><span class="ik">🕐</span><div><b>Gecikmiş bildirim:</b> Tanı ile bildirim arasında ${sayi(gecikmeSaat / 24, 1)} gün var. Laboratuvar sonucu beklenerek bildirimin ertelenmesi en sık yapılan hatalardandır; şüpheli vakada bile bildirim zorunludur.</div></div>`);

  kok.innerHTML = `
    <div class="ekmek"><a href="#/bildirimler">Bildirim Listesi</a> › ${esc(c.no)}</div>
    <div class="sayfa-bas">
      <div><h1>${esc(h.ad)} <span class="metin-ikincil" style="font-weight:400">· ${esc(h.icd)}</span></h1>
        <p>Bildirim No <b>${esc(c.no)}</b> · ${tipRozet(c.vakaTipi)} ${teyitRozet(c.teyit)} ${incRozet(c.inceleme)}</p></div>
      <div class="sag">
        <button class="dugme" id="tanimBtn">§ Standart Vaka Tanımı</button>
        ${c.teyit === 'bekliyor' ? `<button class="dugme birincil" id="teyitBtn" ${y.teyit ? '' : 'disabled title="Teyit, bildirimi yapan kurumun sürveyans birimince (veya il sağlık müdürlüğünce) yapılır."'}>✔ Teyit Et</button><button class="dugme tehlike" id="hataliBtn" ${y.teyit ? '' : 'disabled'}>✖ Hatalı Tanı Kodu</button>` : ''}
        <button class="dugme" id="tipBtn" ${y.tip && c.teyit !== 'hatali' ? '' : 'disabled'}>⇅ Vaka Tipi Güncelle</button>
      </div>
    </div>
    <div class="yigin">
      ${uyarilar.join('')}
      <section class="kart">
        <div class="sekmeler" role="tablist">${sekmeler.map(([a, ad]) => `<button role="tab" data-sekme="${a}" aria-selected="${a === sekme}">${esc(ad)}</button>`).join('')}</div>
        <div class="kart-govde" id="sekmeGovde" role="tabpanel"></div>
      </section>
    </div>`;

  const yenile = () => { degisti(); ciz(kok, [id]); };
  const govde = $('#sekmeGovde', kok);
  $('.sekmeler', kok).addEventListener('click', (e) => { const b = e.target.closest('[data-sekme]'); if (b) { sekme = b.dataset.sekme; ciz(kok, [id]); } });
  $('#tanimBtn', kok).addEventListener('click', () => tanimGoster(h.ek1));

  $('#teyitBtn', kok)?.addEventListener('click', async () => {
    if (!(await onayla(`Tanıyı koyan hekim (${k.hekim}) ile görüşerek tanıyı doğruladınız mı? Bildirim "teyit edildi" olarak işaretlenecek.`, 'Teyit Et'))) return;
    vakaGuncelle(id, { teyit: 'teyitli' }, 'Bildirim teyit edildi', `Hekim ile görüşüldü: ${k.hekim}`);
    bildir('Bildirim teyit edildi.', 'basari'); yenile();
  });
  $('#hataliBtn', kok)?.addEventListener('click', async () => {
    if (!(await onayla('Bu seçenek yalnızca ICD-10 tanı kodu YANLIŞLIKLA girilmişse kullanılır. Hekimin koyduğu şüpheli/olası/kesin tanılar hatalı sayılmaz. Bildirim "hatalı tanı kodu" olarak işaretlensin mi?', 'Hatalı olarak işaretle'))) return;
    vakaGuncelle(id, { teyit: 'hatali', inceleme: 'gerekmez' }, 'Hatalı tanı kodu olarak işaretlendi', 'ICD-10 kodunun yanlışlıkla girildiği hekimle görüşülerek doğrulandı.');
    bildir('Bildirim hatalı tanı kodu olarak işaretlendi.', 'bilgi'); yenile();
  });
  $('#tipBtn', kok).addEventListener('click', () => tipGuncelle(c, h, yenile));

  /* ---------- sekme içerikleri ---------- */
  if (sekme === 'bildirim') {
    const dl = (ciftler) => `<dl>${ciftler.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
    govde.innerHTML = `<div class="bilgi-izgara">
      <div class="bilgi-kutu"><h3>:: Hastalık Bilgileri</h3>${dl([['Hastalık Adı', esc(h.ad)], ['ICD-10 Tanı Kodu', esc(h.icd)], ['Bildirim Şekli', esc(c.kaynak === 'Manuel' ? 'Manuel giriş' : `${c.kaynak} → e-Nabız → İZCİ`)], ['Vaka İnceleme Formu', h.vif ? 'Var' : 'Yok'], ['Temaslı İnceleme Formu', h.tif ? 'Var' : 'Yok']])}</div>
      <div class="bilgi-kutu"><h3>:: Hastalık Durumu</h3>${dl([['* Vaka Tipi', VAKA_TIPI[c.vakaTipi]], ['* Belirtilerin Baş. Tar.', fmtTarih(c.belirti)], ['* Vaka Durumu', esc(c.sonuc)], ['Tanı Tarihi / Saati', fmtTarihSaat(c.tani)], ['Bildirim Tarihi / Saati', fmtTarihSaat(c.bildirim)], ['Tanı → bildirim süresi', gecikmeSaat <= 6 ? `<span class="rozet yesil">${sayi(gecikmeSaat, 1)} saat · zamanında</span>` : `<span class="rozet ${gecikmeSaat > 24 ? 'kirmizi' : 'sari'}">${gecikmeSaat > 48 ? sayi(gecikmeSaat / 24, 1) + ' gün' : sayi(gecikmeSaat, 1) + ' saat'}</span>`], ['Teyit Durumu', TEYIT[c.teyit]]])}</div>
      <div class="bilgi-kutu"><h3>:: Bildirimi Yapan Kurum</h3>${dl([['İl / İlçe', `${esc(ilAd(c.il))} / ${esc(c.ilce)}`], ['Kurum Adı', esc(c.kurum)], ['Kurum Tipi', KURUM_TIPI[c.kurumTip]], ['Bildirimi Yapan Hekim', esc(k.hekim)]])}</div>
      <div class="bilgi-kutu"><h3>:: Hastanın Kimlik Bilgileri <span class="sim-rozet">KURGUSAL</span></h3>${dl([['İşlem No', esc(k.islemNo)], ['T.C. Kimlik No', esc(k.tc)], ['Adı Soyadı', esc(k.adSoyad)], ['Baba Adı', esc(k.baba)], ['Cinsiyeti', c.cins === 'E' ? 'Erkek' : 'Kadın'], ['Doğum Tarihi / Yaş', `${k.dogum ? fmtTarih(k.dogum) : '—'} · ${c.yas} yaş`], ['Uyruğu', esc(c.uyruk)]])}</div>
      <div class="bilgi-kutu"><h3>:: Adres Bilgileri</h3>${dl([['* Adres Tipi', 'İkamet adresi'], ['İl / İlçesi', `${esc(ilAd(c.il))} / ${esc(c.ilce)}`], ['Mahalle', esc(k.mahalle)], ['Açık Adresi', esc(k.adres)], ['Telefon', esc(k.telefon)], ...(c.okul ? [['Okul / Kurum', esc(c.okul)]] : [])])}</div>
    </div>`;
  } else if (sekme === 'paket') {
    const pk = paketler(c);
    govde.innerHTML = `<p class="metin-ikincil">Her bildirim, kaynağındaki bilgi sisteminden e-Nabız'a gönderilen bir <b>veri paketi</b>dir. Aynı kişinin aynı hastalık epizoduna ait paketler (ör. şüpheli → kesin) sistemce tekilleştirilir ve tek vaka olarak izlenir.</p>
      <div class="tablo-kap"><table class="tablo"><thead><tr><th>Paket No</th><th>Gönderim Zamanı</th><th>Paket</th><th>Vaka Tipi</th><th>Kaynak</th></tr></thead><tbody>
      ${pk.map((p) => `<tr><td>${esc(p.no)}</td><td>${fmtTarihSaat(p.z)}</td><td>${p.silme ? '<span class="rozet kirmizi">200 – Veri Paketi Silme Paketi</span>' : 'Bulaşıcı Hastalık Bildirim (Form 014)'}</td><td>${p.silme ? '—' : tipRozet(p.tip)}</td><td>${esc(p.kaynak)}</td></tr>`).join('')}
      </tbody></table></div>
      <p class="kucuk-metin metin-ikincil">Geçerli vaka tipi: <b>${VAKA_TIPI[c.vakaTipi]}</b> (en son geçerli paket).</p>`;
  } else if (sekme === 'vif') {
    const sema = vakaFormu(h);
    const kayitli = c.vif;
    const ornek = !kayitli && c.inceleme === 'tamam';
    const gecici = ornekDeger; ornekDeger = null;
    const deger = gecici || kayitli || (ornek ? ornekYanit(sema, hash(c.id), c.tani) : (c.h === 'kizamik' || c.h === 'kizamikcik') ? { onTani: h.k === 'kizamik' ? 'Kızamık' : 'Kızamıkçık', okul: c.okul || '' } : {});
    const kilitli = !y.form || c.inceleme === 'tamam';
    const dl = doluluk(sema, deger);
    govde.innerHTML = `
      ${ornek ? '<div class="uyari-kutu bilgi"><span class="ik">ℹ️</span><div>Bu inceleme daha önce tamamlanmıştır; aşağıdaki yanıtlar simülasyon tarafından örnek olarak üretilmiştir.</div></div><br>' : ''}
      ${!y.form ? '<div class="uyari-kutu bilgi"><span class="ik">ℹ️</span><div>Bakanlık rolünde formlar yalnızca görüntülenir.</div></div><br>' : ''}
      <form id="vifForm">${formCiz(sema, deger, { saltOkunur: kilitli })}
        <div class="form-eylem">
          ${kilitli ? (y.form ? '<button class="dugme" type="button" id="yenidenAc">✎ Formu yeniden aç</button>' : '') : '<button class="dugme" type="button" id="ornekBtn" title="Eğitim kolaylığı: boş alanları kurgusal yanıtlarla doldurur">✨ Örnek yanıtlarla doldur</button><button class="dugme" type="button" id="taslakBtn">Taslak olarak kaydet</button><button class="dugme birincil" type="submit">İncelemeyi tamamla</button>'}
          <span class="metin-ikincil kucuk-metin">Doluluk: ${dl.dolu} / ${dl.top} alan</span>
        </div></form>`;
    const f = $('#vifForm', govde);
    $('#ornekBtn', govde)?.addEventListener('click', () => {
      const girilen = Object.fromEntries(Object.entries(formOku(f, sema)).filter(([, x]) => (Array.isArray(x) ? x.length : x !== '' && x != null)));
      ornekDeger = { ...ornekYanit(sema, hash(c.id), c.tani), ...girilen };
      ciz(kok, [id]);
      bildir('Boş alanlar kurgusal örnek yanıtlarla dolduruldu. Gözden geçirip "İncelemeyi tamamla" ile kaydediniz.', 'bilgi');
    });
    $('#taslakBtn', govde)?.addEventListener('click', () => { vakaGuncelle(id, { vif: formOku(f, sema), inceleme: 'devam' }, 'Vaka inceleme formu taslak olarak kaydedildi'); bildir('Taslak kaydedildi.', 'basari'); yenile(); });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = formOku(f, sema), o = doluluk(sema, d);
      if (o.oran < 0.5) { bildir(`Form tamamlanamadı: alanların en az yarısı doldurulmalı (${o.dolu}/${o.top}). Taslak olarak kaydedebilirsiniz.`, 'hata'); return; }
      if ((c.h === 'kizamik' || c.h === 'kizamikcik') && !d.dokuntuBas) { bildir('Döküntü başlangıç tarihi zorunludur: filyasyon ve temaslı izlemi bu tarihe göre yürütülür.', 'hata'); f.querySelector('[name="dokuntuBas"]')?.focus(); return; }
      vakaGuncelle(id, { vif: d, inceleme: 'tamam' }, 'Vaka inceleme formu tamamlandı', `${o.dolu}/${o.top} alan dolduruldu`);
      bildir('Vaka incelemesi tamamlandı.', 'basari'); yenile();
    });
    $('#yenidenAc', govde)?.addEventListener('click', () => { vakaGuncelle(id, { vif: deger, inceleme: 'devam' }, 'Vaka inceleme formu yeniden açıldı', 'Sonradan ortaya çıkan bilgi/komplikasyon eklemek için'); yenile(); });
  } else if (sekme === 'temasli') {
    const izGun = h.ink || 10;
    govde.innerHTML = `
      <p class="metin-ikincil">${h.tif ? `Bu hastalık için İZCİ'de <b>Temaslı İnceleme Formu</b> doldurulur.` : 'Bu hastalık için ayrı bir temaslı inceleme formu yoktur; temaslılar filyasyon kapsamında listelenir (simülasyon).'} İzlem süresi: son temas tarihinden itibaren <b>${izGun} gün</b> (en uzun kuluçka süresi; simülasyon değeri).</p>
      <div class="tablo-kap"><table class="tablo"><thead><tr><th>Temaslı</th><th>Yaş</th><th>Riskli temas alanı</th><th>Kabul nedeni</th><th>Son temas</th><th>İzlem bitişi</th><th>Kemoprofilaksi</th><th>Belirti</th><th></th></tr></thead><tbody>
      ${temasli.map((t, i) => { const st = isoCoz(t.sonTemas); const bit = st ? st + izGun * GUN : null; return `<tr><td>${esc(t.adSoyad || '—')}</td><td>${esc(t.yas)}</td><td>${esc((t.alan || []).join(', ') || '—')}</td><td>${esc((t.neden || []).join('; ') || '—')}</td><td>${st ? fmtTarih(st) : '—'}</td><td>${bit ? `${fmtTarih(bit)} ${bit < bugun() ? '<span class="rozet gri">bitti</span>' : `<span class="rozet mavi">${Math.ceil((bit - bugun()) / GUN)} gün kaldı</span>`}` : '—'}</td><td>${esc(t.profilaksi || '—')}</td><td>${esc(t.belirti || '—')}</td><td class="dar">${y.form ? `<button class="dugme kucuk" data-duzenle="${i}">Düzenle</button> <button class="dugme kucuk tehlike" data-sil="${i}">Sil</button>` : ''}</td></tr>`; }).join('') || '<tr><td colspan="9" class="bos">Henüz temaslı kaydı yok.</td></tr>'}
      </tbody></table></div>
      <div class="form-eylem" style="margin-top:12px"><button class="dugme birincil" id="temasliEkle" ${y.form ? '' : 'disabled'}>＋ Temaslı Ekle</button></div>`;
    const ac = (i) => {
      const sema = temasliFormu(h);
      const mevcut = i == null ? { sonTemas: isoGun(c.belirti) } : temasli[i];
      const d = modal({
        baslik: i == null ? 'Temaslı Ekle' : 'Temaslı Düzenle', genis: true, govde: `<form id="tForm">${formCiz(sema, mevcut, { onEk: 't' })}</form>`,
        dugmeler: [{ ad: 'Vazgeç' }, { ad: 'Kaydet', sinif: 'birincil', tikla: (dlg) => {
          const v = formOku($('#tForm', dlg), sema);
          if (!v.adSoyad.trim()) { bildir('Temaslının adı (kurgusal) girilmelidir.', 'hata'); return false; }
          if (!v.alan.length) { bildir('Riskli temas alanı seçilmelidir.', 'hata'); return false; }
          const l = temasli.slice(); if (i == null) l.push(v); else l[i] = v;
          vakaGuncelle(id, { temaslilar: l }, i == null ? 'Temaslı eklendi' : 'Temaslı güncellendi', `${v.adSoyad} · ${v.alan.join(', ')}${v.profilaksi ? ' · Profilaksi: ' + v.profilaksi : ''}`);
          bildir('Temaslı kaydedildi.', 'basari'); yenile(); return true;
        } }],
      });
      return d;
    };
    $('#temasliEkle', govde).addEventListener('click', () => ac(null));
    govde.addEventListener('click', async (e) => {
      const dz = e.target.closest('[data-duzenle]'); if (dz) ac(Number(dz.dataset.duzenle));
      const sl = e.target.closest('[data-sil]');
      if (sl && await onayla('Temaslı kaydı silinsin mi?', 'Sil')) { const l = temasli.slice(); const [x] = l.splice(Number(sl.dataset.sil), 1); vakaGuncelle(id, { temaslilar: l }, 'Temaslı silindi', x.adSoyad); yenile(); }
    });
  } else if (sekme === 'saha') {
    const deger = c.saha || { tarih: isoGun(bugun()), ekip: durum.rol.ad };
    govde.innerHTML = `${y.saha ? '' : '<div class="uyari-kutu bilgi"><span class="ik">ℹ️</span><div>Saha incelemesi (filyasyon) ilçe sağlık müdürlüğü / TSM ve il sağlık müdürlüğü ekiplerince yürütülür; bu rolde form yalnızca görüntülenir.</div></div><br>'}
      <form id="sahaForm">${formCiz(SAHA_FORMU, deger, { saltOkunur: !y.saha, onEk: 's' })}
      <div class="form-eylem">${y.saha ? '<button class="dugme birincil" type="submit">Saha incelemesini kaydet</button>' : ''}${c.saha ? '<span class="rozet gri">✔ Kayıtlı</span>' : '<span class="metin-ikincil kucuk-metin">Henüz kaydedilmedi</span>'}</div></form>`;
    $('#sahaForm', govde).addEventListener('submit', (e) => {
      e.preventDefault();
      const d = formOku(e.target, SAHA_FORMU);
      if (!d.tarih) { bildir('Saha ziyareti tarihi girilmelidir.', 'hata'); return; }
      if (!d.onlem.length) { bildir('Alınan önlemlerden en az biri işaretlenmelidir.', 'hata'); return; }
      vakaGuncelle(id, { saha: d }, 'Saha incelemesi (filyasyon) kaydedildi', d.onlem.join('; '));
      bildir('Saha incelemesi kaydedildi.', 'basari'); yenile();
    });
  } else if (sekme === 'lab') {
    govde.innerHTML = `<div class="uyari-kutu bilgi"><span class="ik">ℹ️</span><div>Laboratuvar bilgi sistemleri ile İZCİ arasında doğrudan arayüz yoktur; laboratuvar sonuçları hastalığa özgü inceleme formları üzerinden elle girilir. Laboratuvar sürveyansına esas etkenler için laboratuvar Form 014-D ile bildirim yapar.</div></div><br>
      ${c.labSonuc ? `<div class="tablo-kap"><table class="tablo"><thead><tr><th>Sonuç Tarihi</th><th>Sonuç</th></tr></thead><tbody><tr><td class="dar">${fmtTarihSaat(c.labSonuc.tarih)}</td><td>${esc(c.labSonuc.metin)}</td></tr></tbody></table></div>
        ${c.vakaTipi !== 'K' ? '<br><div class="uyari-kutu dikkat"><span class="ik">🔬</span><div>Doğrulayıcı laboratuvar sonucu geldi; vaka tipi güncellenmelidir. Sağ üstteki <b>Vaka Tipi Güncelle</b> düğmesini kullanınız.</div></div>' : ''}` : `<div class="bos">${h.lab ? 'Etken, laboratuvar tarafından Form 014-D ile bildirilmiştir (laboratuvar sürveyansı).' : 'Bu bildirim için sisteme yansıyan laboratuvar sonucu yok.'}</div>`}`;
  } else if (sekme === 'gecmis') {
    const olay = [
      ...paketler(c).map((p) => ({ z: p.z, kim: `${p.kaynak} → e-Nabız`, islem: p.silme ? '200 – Veri Paketi Silme Paketi alındı' : `Bildirim paketi alındı (${VAKA_TIPI[p.tip]})`, ayrinti: p.no })),
      ...(durum.gunluk[id] || []),
    ].sort((a, b) => b.z - a.z);
    govde.innerHTML = `<ol class="zaman">${olay.map((o) => `<li><time>${fmtTarihSaat(o.z)} · ${esc(o.kim)}</time><b>${esc(o.islem)}</b>${o.ayrinti ? `<div class="metin-ikincil">${esc(o.ayrinti)}</div>` : ''}</li>`).join('')}</ol>`;
  }
}

function tipGuncelle(c, h, yenile) {
  const sira = 'SOK';
  const d = modal({
    baslik: 'Vaka Tipi Güncelle',
    govde: `<p>Geçerli vaka tipi: ${tipRozet(c.vakaTipi)}</p>
      <label class="alan-ad">Yeni vaka tipi<select id="yeniTip">${['S', 'O', 'K'].map((t, i) => `<option value="${t}" ${t === c.vakaTipi ? 'disabled' : ''} ${!h.tip[i] ? 'disabled' : ''}>${VAKA_TIPI[t]}${!h.tip[i] ? ' (bu hastalık için tanımlı değil)' : ''}</option>`).join('')}</select></label>
      <div id="tipAciklama" class="uyari-kutu bilgi" style="margin-top:10px"></div>
      <p class="kucuk-metin metin-ikincil" style="margin-top:10px">Vaka tipi, <a href="#/tanimlar?h=${h.ek1}">standart vaka tanımına</a> (Yönetmelik Ek-3) göre belirlenir. Gerçek sistemde bu işlem kaynağındaki HBYS / AHBS üzerinden yapılır; simülasyonda paket gönderimi canlandırılır.</p>`,
    dugmeler: [{ ad: 'Vazgeç' }, { ad: 'Güncelle', sinif: 'birincil', tikla: (dlg) => {
      const yeni = $('#yeniTip', dlg).value;
      if (!yeni || yeni === c.vakaTipi) { bildir('Farklı bir vaka tipi seçiniz.', 'hata'); return false; }
      const yukari = sira.indexOf(yeni) > sira.indexOf(c.vakaTipi);
      const z = simdi();
      const ek = (c.paketEk || []).slice();
      const no = () => `PKT-${(hash(c.id + z + ek.length) % 9000000) + 1000000}`;
      if (!yukari) ek.push({ z: z - 60000, silme: 1, tip: c.vakaTipi, kaynak: c.kaynak, no: no() });
      ek.push({ z, tip: yeni, kaynak: c.kaynak, no: no() });
      vakaGuncelle(c.id, { vakaTipi: yeni, paketEk: ek, ilkTip: c.ilkTip || c.vakaTipi },
        `Vaka tipi güncellendi: ${VAKA_TIPI[c.vakaTipi]} → ${VAKA_TIPI[yeni]}`,
        yukari ? 'Aynı tanı kodu ile yeni bildirim paketi gönderildi; yeni Form 014\'te güncel vaka tipi seçildi.' : 'Eski paket "200 – Veri Paketi Silme Paketi" ile e-Nabız\'dan silindi; güncel vaka tipiyle yeni bildirim yapıldı.');
      bildir('Vaka tipi güncellendi.', 'basari'); yenile(); return true;
    } }],
  });
  const sec = $('#yeniTip', d);
  const ilk = [...sec.options].find((o) => !o.disabled); if (ilk) sec.value = ilk.value;
  const acikla = () => {
    const yukari = sira.indexOf(sec.value) > sira.indexOf(c.vakaTipi);
    $('#tipAciklama', d).innerHTML = `<span class="ik">${yukari ? '⬆' : '⬇'}</span><div>${yukari
      ? '<b>Şüpheli → Olası → Kesin yönünde güncelleme:</b> aynı tanı kodu ile <b>yeni bildirim paketi</b> gönderilir ve yeni açılan Form 014\'te güncel vaka tipi seçilir.'
      : '<b>Kesin → Olası → Şüpheli yönünde güncelleme:</b> eski paket <b>"200 – Veri Paketi Silme Paketi"</b> ile e-Nabız\'dan silinir ve aynı tanı kodu ile güncel vaka tipinde yeni bildirim yapılır.'}</div>`;
  };
  sec.addEventListener('change', acikla); acikla();
}
