// Eğitim: senaryolar (görev paneli ile adım adım), sık yapılan hatalar, hakkında / kaynaklar.
import { $, el, esc, bildir, degisti } from '../util.js';
import { durum, kaydet, gecersiz, vakaGetir, kapsamda, merkezIlce, ilceler, ilAd, simdi, ROL_AD } from '../veri.js';
import { aktifSinyaller } from '../sinyal.js';
import { sayfaBas } from '../ortak.js';

/* ------------------------------------------------------------------ */
/* Senaryo tanımları                                                    */
/* ------------------------------------------------------------------ */
const sn = () => (durum.senaryo ||= {});
const ziyaret = (k) => !!sn().ziyaret?.[k];
const v = (id) => vakaGetir(id) || {};
const vakaBag = (id, sekme) => `#/vaka/${id}${sekme ? '' : ''}`;

function sinyalDeger(ilce) {
  const on = `abe|${durum.rol.il}|${ilce}|`;
  return Object.entries(durum.sinyal || {}).filter(([k]) => k.startsWith(on)).map(([, d]) => d).sort((a, b) => (b.z || 0) - (a.z || 0))[0];
}
function sinyalBag(ilce) {
  const l = aktifSinyaller([{ il: durum.rol.il, ilce }], { pencere: 14, sendromlar: ['abe'] });
  const sira = { C4: 4, C3: 3, C2: 2, C1: 1 };
  const s = l.sort((a, b) => (sira[b.duzey] || 0) - (sira[a.duzey] || 0))[0];
  return s ? `#/sinyal/${encodeURIComponent(s.id)}` : '#/sinyal-listesi';
}
const ikinciIlce = () => { const l = ilceler(durum.rol.il); return l[Math.min(1, l.length - 1)].ad; };

export function senaryoListesi() {
  const il = ilAd(durum.rol.il), merkez = merkezIlce(durum.rol.il), ikinci = ikinciIlce();
  return [
    {
      k: 'kizamik', ad: 'Kızamık kümesi: teyit, vaka inceleme ve filyasyon', sure: '15–20 dk',
      oyku: `${il} / ${merkez} ilçesinde Örnek İlkokulu 2/B sınıfından bir öğrenci (SN-KZ1) 9 gün önce kesin kızamık tanısı aldı. Son iki gün içinde üç yeni kızamık bildirimi geldi; ikisi aynı mahalleden (Çamlık). Bildirimlerden biri ise aile hekimliğinden gelen 34 yaşında bir erişkine ait.`,
      hedef: ['Teyit gerektiren bildirimi hekimle görüşerek teyit etmek', 'Yanlış ICD-10 koduyla gelen bildirimi ayırt etmek', 'Vaka inceleme formunu döküntü başlangıç tarihiyle doldurmak', 'Temaslıları kaydedip 21 günlük izlem süresini görmek', 'Saha incelemesini (filyasyon) kayda geçirmek'],
      adim: [
        { ad: 'SN-KZ2 bildirimini teyit edin', ack: 'Bildirimi açıp "Teyit Et" düğmesini kullanın. Hekimin koyduğu tanı (şüpheli/olası/kesin) kod hatası yoksa teyit edilir.', git: vakaBag('SN-KZ2'), tamam: () => v('SN-KZ2').teyit === 'teyitli' },
        { ad: 'SN-KZ4 bildirimini inceleyin: kod doğru mu?', ack: 'Hekim notunu okuyun. ICD-10 kodu yanlışlıkla girilmişse "Hatalı Tanı Kodu" olarak işaretleyin.', git: vakaBag('SN-KZ4'), tamam: () => v('SN-KZ4').teyit === 'hatali' },
        { ad: 'SN-KZ3 bildirimini teyit edin', ack: 'Şüpheli vaka da teyit edilir; laboratuvar sonucu beklenmez.', git: vakaBag('SN-KZ3'), tamam: () => v('SN-KZ3').teyit === 'teyitli' },
        { ad: 'SN-KZ2 için Vaka İnceleme Formunu tamamlayın', ack: '"Vaka İnceleme Formu" sekmesi. Döküntü başlangıç tarihi zorunludur; filyasyon bu tarih üzerinden yürütülür.', git: vakaBag('SN-KZ2'), tamam: () => v('SN-KZ2').inceleme === 'tamam' },
        { ad: 'SN-KZ2 için en az 3 temaslı kaydedin', ack: '"Temaslı Takibi" sekmesi. İzlem, son temastan sonra 21 gün (en uzun kuluçka süresi) sürer.', git: vakaBag('SN-KZ2'), tamam: () => (v('SN-KZ2').temaslilar || []).length >= 3 },
        { ad: 'SN-KZ2 için saha incelemesini kaydedin', ack: '"Saha İnceleme (Filyasyon)" sekmesi: ziyaret tarihi ve alınan önlemler.', git: vakaBag('SN-KZ2'), tamam: () => !!v('SN-KZ2').saha },
        { ad: 'Haritada kızamık bildirimlerinin yer dağılımına bakın', ack: 'Şematik nokta haritada Çamlık mahallesindeki kümelenmeyi görün.', git: `#/harita?h=kizamik&d=30&il=${durum.rol.il}`, tamam: () => ziyaret('harita:kizamik') },
      ],
    },
    {
      k: 'menenjit', ad: 'İnvaziv meningokokal hastalık: acil temaslı yönetimi', sure: '10 dk',
      oyku: `Bu sabah ${il} Örnek Eğitim ve Araştırma Hastanesi'nden 17 yaşında, öğrenci yurdunda kalan bir hasta için olası invaziv meningokokal hastalık bildirimi (SN-MN1) geldi. Yakın temaslıların hızla belirlenmesi ve kemoprofilaksi gerekiyor.`,
      hedef: ['Acil bildirimi gecikmeden teyit etmek', 'Vaka ve temaslı inceleme formlarını kullanmak', 'Kemoprofilaksi verilen temaslıları kaydetmek'],
      adim: [
        { ad: 'SN-MN1 bildirimini teyit edin', git: vakaBag('SN-MN1'), tamam: () => v('SN-MN1').teyit === 'teyitli' },
        { ad: 'Vaka İnceleme Formunu tamamlayın', git: vakaBag('SN-MN1'), tamam: () => v('SN-MN1').inceleme === 'tamam' },
        { ad: 'En az 2 temaslı kaydedin; en az birine kemoprofilaksi "Verildi" işaretleyin', ack: 'Aynı odada kalanlar, hane halkı, yakın temaslı sağlık çalışanı…', git: vakaBag('SN-MN1'), tamam: () => { const t = v('SN-MN1').temaslilar || []; return t.length >= 2 && t.some((x) => x.profilaksi === 'Verildi'); } },
        { ad: 'Yurt için saha incelemesini kaydedin', git: vakaBag('SN-MN1'), tamam: () => !!v('SN-MN1').saha },
      ],
    },
    {
      k: 'guncelleme', ad: 'Mükerrer bildirim ve vaka tipi güncelleme', sure: '10 dk',
      oyku: `46 yaşında bir hasta için 12 gün önce aile hekimliğinden olası bruselloz bildirimi (SN-BR1) yapılmıştı. Aynı hasta 3 gün önce devlet hastanesinden kesin vaka olarak yeniden bildirildi (SN-BR2). Ayrıca olası tifo olarak bildirilen bir hastanın (SN-TF1) kan kültürü sonucu çıktı.`,
      hedef: ['Sistemin mükerrer bildirimleri kişi bazında eşleştirdiğini görmek', 'Kaynağında tekilleştirmeye çalışmanın neden yanlış olduğunu kavramak', 'Vaka tipi yükseltmenin (olası → kesin) aynı tanı koduyla yeni paketle yapıldığını görmek'],
      adim: [
        { ad: 'SN-BR1 ve SN-BR2 bildirimlerini açın', ack: '"Olası mükerrer bildirim" uyarısını ve "Bildirim Paketleri" sekmesini inceleyin. Her iki bildirim de geçerlidir; tekilleştirmeyi sistem yapar.', git: vakaBag('SN-BR2'), tamam: () => ziyaret('vaka:SN-BR1') && ziyaret('vaka:SN-BR2') },
        { ad: 'Bruselloz vakası için tek bir Vaka İnceleme Formu tamamlayın', ack: 'Güncel (kesin) bildirim olan SN-BR2 üzerinden doldurun.', git: vakaBag('SN-BR2'), tamam: () => v('SN-BR2').inceleme === 'tamam' || v('SN-BR1').inceleme === 'tamam' },
        { ad: 'SN-TF1: laboratuvar sonucunu görün ve vaka tipini "Kesin Vaka" yapın', ack: '"Laboratuvar" sekmesine bakın, sonra "Vaka Tipini Güncelle". Yükseltmede aynı tanı koduyla yeni bildirim paketi gönderilir.', git: vakaBag('SN-TF1'), tamam: () => v('SN-TF1').vakaTipi === 'K' },
        { ad: 'SN-TF1 için Vaka İnceleme Formunu tamamlayın', git: vakaBag('SN-TF1'), tamam: () => v('SN-TF1').inceleme === 'tamam' },
      ],
    },
    {
      k: 'kalite', ad: 'Veri kalitesi: mantıksal hata ve gecikmiş bildirim', sure: '10 dk',
      oyku: `Günlük kontrolde iki bildirim dikkat çekiyor: 40 yaşında bir hastaya "konjenital sifiliz" kodu girilmiş (SN-KS1) ve bir boğmaca vakası tanıdan 5 gün sonra bildirilmiş (SN-GC1).`,
      hedef: ['Mantıksal tutarsızlıkları (yaş – tanı) fark etmek', 'Gecikmiş bildirimin zamanlılık göstergesine etkisini görmek', 'Dinamik raporla kurum tipine göre zamanlılığı incelemek'],
      adim: [
        { ad: 'SN-KS1 bildirimini hatalı tanı kodu olarak işaretleyin', ack: 'ECDC 2025 raporunda verilen örnek: 40 yaşında bir kişide konjenital sifiliz bildirimi.', git: vakaBag('SN-KS1'), tamam: () => v('SN-KS1').teyit === 'hatali' },
        { ad: 'SN-GC1 (gecikmiş boğmaca bildirimi) bildirimini teyit edin', git: vakaBag('SN-GC1'), tamam: () => v('SN-GC1').teyit === 'teyitli' },
        { ad: 'SN-GC1 için Vaka İnceleme Formunu tamamlayın', git: vakaBag('SN-GC1'), tamam: () => v('SN-GC1').inceleme === 'tamam' },
        { ad: 'Performans göstergelerinde zamanında bildirim oranına bakın', ack: 'Ölçüt: tanıdan sonraki ilk 6 saat içinde bildirim.', git: '#/performans?d=30', tamam: () => ziyaret('performans') },
        { ad: 'Dinamik raporda "Kurum Tipi × Bildirim Zamanlılığı" tablosunu açın', git: '#/pivot?s=zaman', tamam: () => ziyaret('pivot:zaman') },
      ],
    },
    {
      k: 'hepa', ad: 'Hepatit A kümesi: kişi – yer – zaman', sure: '10 dk',
      oyku: `Son 6 günde ${merkez} ilçesi Güneşli mahallesinden, hepsi Örnek Ortaokulu öğrencisi olan üç Hepatit A bildirimi (SN-HA1, SN-HA2, SN-HA3) geldi. Hepatit A için sistemde vaka inceleme formu yoktur; kümeyi sizin fark etmeniz gerekir.`,
      hedef: ['Form gerektirmeyen bildirimlerde de kümeyi tanımak', 'Harita ve hazır raporla kişi – yer – zaman değerlendirmesi yapmak', 'Ortak kaynak şüphesinde saha incelemesini kayda geçirmek'],
      adim: [
        { ad: 'Hepatit A senaryo bildirimlerinden birini açın', git: '#/bildirimler?h=hepa&senaryo=1', tamam: () => ['SN-HA1', 'SN-HA2', 'SN-HA3'].some((x) => ziyaret(`vaka:${x}`)) },
        { ad: 'Haritada Hepatit A bildirimlerinin dağılımına bakın', git: `#/harita?h=hepa&d=30&il=${durum.rol.il}`, tamam: () => ziyaret('harita:hepa') },
        { ad: 'Hazır raporda Hepatit A epidemi eğrisini inceleyin', git: '#/raporlar?h=hepa&d=90', tamam: () => ziyaret('rapor:hepa') },
        { ad: 'Vakalardan biri için saha incelemesini kaydedin', ack: 'Okul ziyareti, su / gıda numunesi, sağlık eğitimi…', git: vakaBag('SN-HA3'), tamam: () => ['SN-HA1', 'SN-HA2', 'SN-HA3'].some((x) => v(x).saha) },
      ],
    },
    {
      k: 'sinyal', ad: 'Erken uyarı: C3–C4 sinyalini değerlendirme', sure: '15 dk',
      oyku: `Sendromik sürveyans ekranında ${merkez} ilçesinde akut barsak enfeksiyonu (ABE) başvuruları dört gündür artıyor ve sinyal C4 düzeyine ulaştı. ${ikinci} ilçesinde de birkaç gün önce bir ABE sinyali oluşmuştu. Hangisi gerçek bir artış, hangisi veri kaynaklı?`,
      hedef: ['Sinyal panellerini ve C1–C4 düzeylerini okumak', 'Başvuruların tanı kodu, kurum, mahalle ve yaş dağılımıyla sinyali doğrulamak', 'Gerçek kümelenme ile kodlama kaynaklı yapay artışı ayırt etmek', 'Sinyal değerlendirme formunu doldurup karar vermek'],
      adim: [
        { ad: 'Hızlı Sinyal Takip ekranını açın', git: '#/sinyal', tamam: () => ziyaret('sinyal-takip') },
        { ad: `${merkez} ilçesi ABE sinyalinin detayını açın`, ack: 'Zaman serisini, eşik çizgisini ve "Sinyal vakaları" dağılımlarını inceleyin.', git: () => sinyalBag(merkez), tamam: () => ziyaret(`sinyal:${merkez}`) },
        { ad: `${merkez} sinyalini değerlendirip kaydedin`, ack: 'Mahalle dağılımı belirli bir bölgede yoğunlaşıyor mu?', git: () => sinyalBag(merkez), tamam: () => !!sinyalDeger(merkez) },
        { ad: 'Doğru karar: gerçek kümelenme → salgın incelemesi başlatıldı', git: () => sinyalBag(merkez), tamam: () => sinyalDeger(merkez)?.karar === 'salgin' },
        { ad: `${ikinci} ilçesi ABE sinyalini değerlendirin: veri / kodlama kaynaklı`, ack: 'Başvurular tek kurumda ve tek ICD-10 kodunda mı yoğunlaşıyor? (İl Sağlık Müdürlüğü rolü gerekir.)', git: () => sinyalBag(ikinci), tamam: () => sinyalDeger(ikinci)?.karar === 'yapay' },
      ],
    },
  ];
}

const ilerleme = (s) => { const n = s.adim.filter((a) => { try { return a.tamam(); } catch { return false; } }).length; return { n, top: s.adim.length, oran: n / s.adim.length }; };
const adimBag = (a) => (typeof a.git === 'function' ? a.git() : a.git);

/* Gezinti izleme: bazı adımlar bir ekranın açılmasıyla tamamlanır. */
function izle() {
  if (!durum.rol) return;
  const s = sn();
  s.ziyaret ||= {};
  const ham = location.hash.replace(/^#\/?/, '');
  const [yol, q = ''] = ham.split('?');
  const p = new URLSearchParams(q);
  const isaret = [];
  if (yol === 'harita' && p.get('h')) isaret.push(`harita:${p.get('h')}`);
  if (yol === 'raporlar' && p.get('h')) isaret.push(`rapor:${p.get('h')}`);
  if (yol === 'performans') isaret.push('performans');
  if (yol === 'pivot') isaret.push('pivot');
  if (yol === 'sinyal') isaret.push('sinyal-takip');
  if (yol.startsWith('vaka/')) isaret.push(`vaka:${decodeURIComponent(yol.slice(5))}`);
  if (yol.startsWith('sinyal/')) { const [sk, , ilce] = decodeURIComponent(yol.slice(7)).split('|'); if (sk === 'abe') isaret.push(`sinyal:${ilce}`); }
  let degistiMi = false;
  for (const k of isaret) if (!s.ziyaret[k]) { s.ziyaret[k] = 1; degistiMi = true; }
  if (degistiMi) kaydet();
}
/** Pivot şablonu açıldığında raporlar.js adres çubuğunu sadeleştirir; şablon ziyaretini buradan işaretleriz. */
export function sablonZiyaret(k) { const s = sn(); s.ziyaret ||= {}; if (!s.ziyaret[`pivot:${k}`]) { s.ziyaret[`pivot:${k}`] = 1; kaydet(); } }

/* ------------------------------------------------------------------ */
/* Görev paneli (ekranın sağ altında)                                   */
/* ------------------------------------------------------------------ */
export function gorevPaneli() {
  let p = $('.gorev-panel');
  if (!durum.rol) { p?.remove(); return; }
  izle();
  const s = sn();
  const liste = senaryoListesi();
  // tamamlanan senaryoları kaydet
  s.bitti ||= {};
  for (const x of liste) {
    if (!s.bitti[x.k] && ilerleme(x).oran === 1) { s.bitti[x.k] = simdi(); kaydet(); bildir(`Senaryo tamamlandı: ${x.ad}`, 'basari'); }
  }
  const aktif = liste.find((x) => x.k === s.aktif);
  if (!aktif) { p?.remove(); return; }
  const il = ilerleme(aktif);
  const html = `
    <header><span aria-hidden="true">★</span><b>Görev: ${esc(aktif.ad)}</b>
      <button class="dugme kucuk" data-gp="kucult" aria-label="${s.kucuk ? 'Görev panelini aç' : 'Görev panelini küçült'}" style="background:transparent;border:0">${s.kucuk ? '▲' : '▼'}</button>
      <button class="dugme kucuk" data-gp="kapat" aria-label="Görev panelini kapat" style="background:transparent;border:0">✕</button></header>
    <div class="govde">
      <div class="ilerleme" role="progressbar" aria-valuemin="0" aria-valuemax="${il.top}" aria-valuenow="${il.n}"><i style="width:${il.oran * 100}%"></i></div>
      <p class="kucuk-metin metin-ikincil" style="margin:6px 0">${il.n} / ${il.top} adım tamamlandı${il.oran === 1 ? ' · <b>Senaryo tamamlandı ✔</b>' : ''}</p>
      <ol class="adimlar">${aktif.adim.map((a) => { let t = false; try { t = a.tamam(); } catch { /* yoksay */ } return `<li class="${t ? 'tamam' : ''}"><div><a href="${esc(adimBag(a))}">${esc(a.ad)}</a>${a.ack && !t ? `<small>${esc(a.ack)}</small>` : ''}</div></li>`; }).join('')}</ol>
      <p class="kucuk-metin" style="margin-top:8px"><a href="#/egitim">Tüm senaryolar</a></p>
    </div>`;
  if (!p) {
    p = el('<aside class="gorev-panel" aria-label="Eğitim görevi"></aside>');
    document.body.append(p);
    p.addEventListener('click', (e) => {
      const b = e.target.closest('[data-gp]'); if (!b) return;
      if (b.dataset.gp === 'kucult') sn().kucuk = !sn().kucuk; else sn().aktif = null;
      kaydet(); gorevPaneli();
      if (location.hash.startsWith('#/egitim')) degisti();
    });
  }
  p.classList.toggle('kucuk', !!s.kucuk);
  p.innerHTML = html;
}

/* ------------------------------------------------------------------ */
/* Eğitim senaryoları sayfası                                           */
/* ------------------------------------------------------------------ */
export function senaryolar(kok) {
  const rol = durum.rol;
  const merkez = merkezIlce(rol.il);
  const liste = senaryoListesi();
  const s = sn();
  const uygunRol = rol.tip === 'il' || (rol.tip === 'ilce' && rol.ilce === merkez);
  const kapsam = kapsamda(v('SN-KZ1'));
  const toplam = liste.reduce((a, x) => a + ilerleme(x).n, 0), hepsi = liste.reduce((a, x) => a + x.adim.length, 0);

  kok.innerHTML = `
    ${sayfaBas('Eğitim Senaryoları', `Gerçek iş akışlarını adım adım deneyebileceğiniz kurgusal olaylar. Senaryo vakaları <b>${esc(ilAd(rol.il))} / ${esc(merkez)}</b> ilçesinde kurgulanmıştır ve listelerde <span class="rozet sari">★</span> ile işaretlidir.`,
      `<span class="rozet ${toplam === hepsi ? 'yesil' : 'gri'}">${toplam} / ${hepsi} adım</span>`)}
    <div class="yigin">
      ${uygunRol ? '' : `<div class="uyari-kutu dikkat"><span class="ik">⚠️</span><div><b>Bu rol ile senaryoların tümü tamamlanamaz.</b> Şu anki rolünüz: ${esc(ROL_AD[rol.tip])}${kapsam ? '' : ' – senaryo vakaları kapsamınız dışında'}.
        ${rol.tip === 'bakanlik' ? 'Bakanlık rolü izleme ve raporlama içindir; teyit, form ve saha inceleme işlemleri il / ilçe / hastane düzeyinde yapılır.' : rol.tip === 'hastane' ? 'Hastane rolü yalnız kendi kurumunun bildirimlerini görür; saha incelemesi ve sinyal değerlendirmesi yapamaz.' : `Senaryolar ${esc(merkez)} ilçesinde geçer.`}
        <br><button class="dugme kucuk birincil" id="rolGec" style="margin-top:6px">İl Sağlık Müdürlüğü rolüne geç</button></div></div>`}
      <div class="uyari-kutu bilgi"><span class="ik">ℹ️</span><div>Bir senaryoyu başlattığınızda ekranın sağ altında <b>görev paneli</b> açılır; adımlar siz işlemleri yaptıkça kendiliğinden işaretlenir. Formlardaki <b>"Örnek yanıtlarla doldur"</b> düğmesi kurgusal yanıtlar üretir. İlerlemeniz yalnızca bu tarayıcıda saklanır; giriş ekranındaki "Simülasyon verisini sıfırla" ile baştan başlayabilirsiniz.</div></div>
      <div class="izgara k2">
        ${liste.map((x) => { const il = ilerleme(x); return `<section class="kart"><div class="kart-govde senaryo-kart">
          <div style="display:flex;gap:8px;align-items:start"><h3 style="flex:1">${esc(x.ad)}</h3>${il.oran === 1 ? '<span class="rozet yesil">✔ Tamamlandı</span>' : s.aktif === x.k ? '<span class="rozet mavi">Sürüyor</span>' : ''}<span class="rozet gri">${esc(x.sure)}</span></div>
          <p>${esc(x.oyku)}</p>
          <details><summary>Öğrenim hedefleri</summary><ul class="liste-sade" style="margin-top:6px">${x.hedef.map((h) => `<li>${esc(h)}</li>`).join('')}</ul></details>
          <div class="ilerleme"><i style="width:${il.oran * 100}%"></i></div>
          <ol class="adimlar">${x.adim.map((a) => { let t = false; try { t = a.tamam(); } catch { /* yoksay */ } return `<li class="${t ? 'tamam' : ''}"><div><a href="${esc(adimBag(a))}" data-sen="${x.k}">${esc(a.ad)}</a></div></li>`; }).join('')}</ol>
          <div class="form-eylem" style="margin-top:4px"><button class="dugme ${s.aktif === x.k ? '' : 'birincil'}" data-baslat="${x.k}">${s.aktif === x.k ? 'Görev panelini kapat' : il.n ? 'Senaryoya devam et' : 'Senaryoyu başlat'}</button></div>
        </div></section>`; }).join('')}
      </div>
    </div>`;

  kok.onclick = (e) => {
    const b = e.target.closest('[data-baslat]');
    if (b) {
      const k = b.dataset.baslat;
      if (s.aktif === k) s.aktif = null;
      else { s.aktif = k; s.kucuk = false; const ilk = liste.find((x) => x.k === k).adim.find((a) => !a.tamam()); kaydet(); if (ilk) { location.hash = adimBag(ilk); return; } }
      kaydet(); senaryolar(kok); gorevPaneli();
      return;
    }
    const a = e.target.closest('a[data-sen]');
    if (a) { s.aktif = a.dataset.sen; s.kucuk = false; kaydet(); }
    if (e.target.closest('#rolGec')) {
      durum.rol = { tip: 'il', il: rol.il, ad: rol.ad };
      kaydet(); gecersiz();
      location.reload();
    }
  };
}

/* ------------------------------------------------------------------ */
/* Sık yapılan hatalar                                                  */
/* ------------------------------------------------------------------ */
const HATALAR = [
  ['Yanlış ICD-10 kod seçimi', 'Bildirim sistemlerini tetikleyen bildirimi zorunlu bulaşıcı hastalık ICD-10 kodları listesi Sağlık Kodlama Referans Sunucusu\'nda (SKRS) yayımlanır. AHBS / HBYS / MBYS\'deki tanı kodları SKRS ile eş güdümlü olmalıdır. Yanlış kod, gerçekte olmayan bir bildirim üretir ya da gerçek vakayı gizler.', 'Senaryo: SN-KZ4 (suçiçeği hastasına B05) ve SN-KS1 (40 yaşında konjenital sifiliz).', '#/vaka/SN-KZ4'],
  ['Yanlış vaka tipi seçimi', '"Şüpheli / olası / kesin vaka" ayrımı her hastalık için Yönetmelik Ek-3\'te ayrı ayrı tanımlıdır ve her tip farklı epidemiyolojik anlam taşır. Her hastalıkta üç tipin tümü tanımlı değildir.', 'Yeni Bildirim ekranında hastalık için tanımlı olmayan vaka tipi seçilemez; vaka tanımını aynı ekrandan açabilirsiniz.', '#/tanimlar'],
  ['Paketteki tarih hataları', 'Belirti başlangıç tarihi, tanı tarihi ve bildirim tarihi birbirine karıştırılmamalıdır. Epidemiyolojik analizler belirti başlangıç tarihine göre yapıldığından tarih seçimi analizleri doğrudan etkiler.', 'Yeni Bildirim ekranı belirti tarihinin tanı tarihinden sonra girilmesini engeller; epidemi eğrileri belirti haftasına göre çizilir.', '#/yeni'],
  ['Gecikmiş bildirim / tetkik sonucunu beklemek', 'Laboratuvar sonucu beklenerek bildirimin ertelenmesi en yaygın hatalardandır. Şüpheli vakada bile bildirim zorunludur; bildirim yapılmazsa salgınlarda erken uyarı gecikir.', 'Senaryo: SN-GC1 (tanıdan 5 gün sonra bildirilen boğmaca) ve Performans Göstergeleri ekranı.', '#/vaka/SN-GC1'],
  ['Bildirimlerin laboratuvarla doğrulanmaması', 'Bildirimi zorunlu bir hastalıktan şüphelenildiğinde tanının laboratuvarla doğrulanması için numune gönderilmesi önemlidir. Kesin vaka oranı düşük kalırsa hastalık yükü ve dolaşan etken doğru izlenemez.', 'Performans Göstergeleri: "Kesin vaka oranı".', '#/performans'],
  ['Özellikli bildirim teyidinin yapılmaması', 'Teyit gerektiren hastalıklarda hastane sürveyans sorumlusu, tanıyı giren hekimle görüşüp tanıyı doğruladıktan sonra İZCİ\'den vakayı teyit eder. ICD-10 kodu yanlışlıkla girilmediği sürece hekimin koyduğu tüm tanılar (şüpheli / olası / kesin) "teyit edildi" olarak işaretlenmelidir.', 'Menü: Teyit Bekleyenler.', '#/bildirimler?teyit=bekliyor'],
  ['Vaka tipi değişiminin yanlış yapılması (yükseltme)', 'Şüpheli → olası → kesin vaka güncellemesinde aynı tanı koduyla yeni bildirim paketi gönderilmeli ve yeni açılan Form 014\'te güncel vaka tipi seçilmelidir.', 'Senaryo: SN-TF1 (olası tifo → kesin). "Vaka Tipini Güncelle" işlemi yeni paketi benzetir.', '#/vaka/SN-TF1'],
  ['Hatalı silme işlemi (düşürme)', 'Kesin → olası → şüpheli yönündeki güncellemede eski paket "200 – Veri Paketi Silme Paketi" ile e-Nabız\'dan silinmeli ve aynı tanı koduyla güncel vaka tipinde yeni bildirim yapılmalıdır.', 'Herhangi bir kesin vakada "Vaka Tipini Güncelle" ile daha düşük tip seçip paket geçmişini izleyin.', '#/bildirimler'],
  ['Kaynağında tekilleştirme eğilimi', 'Mükerrer başvurulara yol açabilen hastalıklarda (ör. bruselloz) bir kez bildirim yapıldıktan sonra tekrar bildirim ya da Form 014 doldurulmasın diye yerel kullanıcıların sisteme kısıtlama getirmesi doğru değildir. Tekilleştirmeyi sistemin kendisi yapar.', 'Senaryo: SN-BR1 / SN-BR2 (aynı kişi için iki bruselloz bildirimi).', '#/vaka/SN-BR2'],
];

export function hatalar(kok) {
  kok.innerHTML = `
    ${sayfaBas('Bildirimde Sık Yapılan Hatalar', 'Halk Sağlığı Genel Müdürlüğü\'nün 2026 Klimik Kongresi sunumunda sıralanan hatalar ve bunları simülasyonda deneyebileceğiniz yerler.')}
    <div class="yigin">
      <div class="izgara k2">
        ${HATALAR.map(([ad, ack, sim, bag], i) => `<section class="kart"><header><h2><span class="rozet koyu">${String(i + 1).padStart(2, '0')}</span> ${esc(ad)}</h2></header><div class="kart-govde yigin">
          <p>${esc(ack)}</p><p class="kucuk-metin"><b>Simülasyonda:</b> ${esc(sim)} <a href="${bag}">Aç →</a></p></div></section>`).join('')}
      </div>
      <div class="izgara k2">
        <section class="kart"><header><h2>Bildirim listesine uyumsuzluk: B24 örneği</h2></header><div class="kart-govde"><ul class="liste-sade">
          <li>B24 (Tanımlanmamış HIV hastalığı) ICD-10 kodu SKRS'deki "bulaşıcı hastalık bildirim" listesinde yer almaz; bu kodla Form 014 doldurulmaz.</li>
          <li>HIV enfeksiyonunun bildirimi kodlu (kimlik gizlenerek) bildirim sistemine tabidir.</li>
          <li>Hastane bilgi yönetim sisteminde kod listesi güncel tutulmalıdır.</li></ul></div></section>
        <section class="kart"><header><h2>Vaka inceleme formunun doğru doldurulması</h2></header><div class="kart-govde"><ul class="liste-sade">
          <li>Sürveyans sorumlusu, hekimin doldurduğu vaka inceleme formunu sisteme girer.</li>
          <li>Kızamıkta filyasyon döküntü başlangıç tarihi üzerinden yapılır.</li>
          <li>Filyasyon; vaka ile temas eden kişilerin son temas tarihinden sonra 21 gün (en uzun kuluçka süresi) boyunca sürdürülür.</li>
          <li>Sonradan ortaya çıkan komplikasyonlar (ensefalit, pnömoni gibi) sürveyans sorumlusuyla görüşülerek forma eklenmelidir. <span class="metin-ikincil">(Simülasyonda: tamamlanan formu "Yeniden aç".)</span></li></ul></div></section>
      </div>
      <section class="kart"><header><h2>Bildirim hatalarının sürveyans verilerine etkisi</h2></header><div class="kart-govde"><div class="bilgi-izgara">
        ${[['Veri kalitesi bozulur', 'Eksik / hatalı girişler verileri güvenilmez kılar; gerçek hastalık yükü bildirilenden fazla olabilir.'], ['Salgın sinyali geç alınır', 'Gecikmiş bildirimler kümelenmeyi maskeleyebilir; müdahale süresi daralır, yayılım genişler.'], ['Diğer sektörlerin müdahalesi aksar', 'Gıda, su ve vektör kaynaklı enfeksiyonların saptanması ve çevresel önlemler gecikir.'], ['Politika kararları yanıltıcı olur', 'Eksik veriyle hazırlanan raporlar aşı politikasını, kaynak dağılımını ve öncelik sıralamasını etkiler.'], ['Laboratuvar kapasitesi etkilenir', 'Eksik veriyle yapılan yük hesabı cihaz ve kit planlamasını etkiler.'], ['UST yükümlülükleri aksar', 'Uluslararası Sağlık Tüzüğü kapsamındaki bildirim yükümlülükleri gecikebilir.']].map(([a, b]) => `<div class="bilgi-kutu"><span>${a}</span><b style="font-weight:400">${b}</b></div>`).join('')}
      </div></div></section>
      <p class="kucuk-metin metin-ikincil">Kaynak: Yüksekkaya E. "Bildirimi Zorunlu Bulaşıcı Hastalıklar – Bildirim Sürecinde Yapılan Sık Hatalar ve Hukuki Sorunlar", HSGM Bulaşıcı Hastalıklar ve Erken Uyarı Dairesi Başkanlığı, Klimik 2026 (<a href="https://www.klimik.org.tr/wp-content/uploads/2026/06/ESRA-YUKSEKKAYA-KLIMIK-2026-ESRA-YUKSEKKAYA.pdf" target="_blank" rel="noopener">sunum</a>). Metinler özetlenerek aktarılmıştır.</p>
    </div>`;
}

/* ------------------------------------------------------------------ */
/* Hakkında ve kaynaklar                                                */
/* ------------------------------------------------------------------ */
const KAYNAKLAR = [
  ['Bulaşıcı Hastalıklar Sürveyans ve Kontrol Esasları Yönetmeliği ve ekleri (Ek-1 hastalık listesi, Ek-3 standart vaka tanımları)', 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=11347&MevzuatTur=7&MevzuatTertip=5', 'Hastalık listesi, vaka tanımı metinleri, vaka tipleri, erken uyarı düzeyleri'],
  ['Yüksekkaya E. Bildirimi Zorunlu Bulaşıcı Hastalıklar – Bildirim Sürecinde Yapılan Sık Hatalar ve Hukuki Sorunlar. HSGM, Klimik 2026', 'https://www.klimik.org.tr/wp-content/uploads/2026/06/ESRA-YUKSEKKAYA-KLIMIK-2026-ESRA-YUKSEKKAYA.pdf', 'İZCİ tanımı, vaka / temaslı inceleme formu olan hastalıklar, form ve dinamik rapor ekran görüntüleri, teyit ve vaka tipi güncelleme kuralları, sık yapılan hatalar'],
  ['ECDC. Country visit to Türkiye to assess communicable disease surveillance (2025)', 'https://www.ecdc.europa.eu/sites/default/files/documents/ECDC-country-visit-to-Turkiye-surveillance.pdf', 'Veri akışı (AHBS / HBYS → e-Nabız → İZCİ), Form 014, zamanlılık ölçütü (6 saat), tekilleştirme, mantıksal hata örneği, sendromik sürveyansın kimliksiz olması, özel sistemler'],
  ['Sağlık Bakanlığı il sağlık müdürlüklerinin İZCİ eğitim duyuruları (ör. Giresun İSM 2024, Çorum İSM)', 'https://giresunism.saglik.gov.tr/TR-314992/bulasici-hastalik-surveyans-ve-erken-uyari-sistemi-izci-egitimleri-gerceklesti.html', 'Eğitim başlıkları: "Hızlı Sinyal Takip Sistemi", "C4 Sinyal Vakaları"'],
  ['İZCİ\'nin tanıtımına ilişkin basın haberleri ve fotoğrafları (2019, 2023)', 'https://www.memurlar.net/haber/849647/salgin-viruse-izci-takibi.html', 'İl panelleri ve sinyal işaretli zaman serisi görünümü'],
  ['Hutwagner L. ve ark. The bioterrorism preparedness and response Early Aberration Reporting System (EARS). J Urban Health 2003;80(2 Suppl 1):i89–96 (PubMed: 12791783)', 'https://doi.org/10.1007/pl00022319', 'C1, C2, C3 algoritmalarının hesaplanması'],
  ['Sağlık Kodlama Referans Sunucusu (SKRS)', 'https://skrs.saglik.gov.tr/', 'Bildirim ICD-10 kod listesinin gerçek kaynağı (simülasyonda kısaltılmış bir liste kullanılır)'],
];

export function hakkinda(kok) {
  kok.insertAdjacentHTML('beforeend', `
    ${sayfaBas('Hakkında ve Kaynaklar', 'İZCİ-SİM nedir, hangi kaynaklara dayanır, nereleri varsayımdır?')}
    <div class="yigin">
      <div class="uyari-kutu dikkat"><span class="ik">⚠️</span><div><b>İZCİ-SİM resmî bir sistem değildir.</b> T.C. Sağlık Bakanlığı'nın Bulaşıcı Hastalık Sürveyans ve Erken Uyarı Sistemi (İZCİ) ile bağlantısı yoktur; Bakanlık tarafından hazırlanmamış, onaylanmamıştır. Halk sağlığı uzmanlık eğitiminde sistemin mantığını ve iş akışlarını tanıtmak amacıyla, yalnızca kamuya açık kaynaklardan yola çıkılarak hazırlanmış açık kaynaklı bir eğitim simülasyonudur.</div></div>
      <div class="izgara k2">
        <section class="kart"><header><h2>Veriler</h2></header><div class="kart-govde"><ul class="liste-sade">
          <li>Bütün bildirimler, kişiler, kurumlar ve sendromik başvurular <b>rastgele üretilmiştir</b>; gerçek hiçbir kişi ya da kuruma ait değildir. Kurum adları "Örnek" sözcüğü taşır, T.C. kimlik numaraları maskelidir ve geçersizdir.</li>
          <li>Vaka sayıları ve mevsimsellik gerçek istatistikleri yansıtmaz; yalnızca öğretici olacak biçimde ayarlanmıştır. <b>Epidemiyolojik çıkarım için kullanılamaz.</b></li>
          <li>Simülasyon tarihi ilk açılışta bugüne sabitlenir; veriler bu tarihe göre üretilir.</li>
          <li>Yaptığınız işlemler yalnızca tarayıcınızın yerel deposunda (localStorage) tutulur, hiçbir sunucuya gönderilmez. Lütfen gerçek kişisel veri girmeyiniz.</li>
          <li>İl sınırları <code>turkey-map-react</code>, ilçe listesi <code>turkey-neighbourhoods</code> açık kaynak paketlerinden (MIT) alınmıştır. İlçe nüfusları ve mahalle noktaları şematiktir.</li></ul></div></section>
        <section class="kart"><header><h2>Gerçeğe dayanan ve yeniden kurgulanan bölümler</h2></header><div class="kart-govde sifir tablo-kap"><table class="tablo"><thead><tr><th>Bölüm</th><th>Dayanak</th></tr></thead><tbody>
          <tr><td>Hastalık listesi, vaka tanımları</td><td><span class="rozet yesil">Resmî metin</span> Yönetmelik Ek-1 / Ek-3</td></tr>
          <tr><td>Form 014 alanları, veri akışı, paket mantığı</td><td><span class="rozet mavi">Kaynaklı</span> HSGM sunumu, ECDC raporu</td></tr>
          <tr><td>Teyit, vaka tipi güncelleme, tekilleştirme kuralları</td><td><span class="rozet mavi">Kaynaklı</span> HSGM sunumu</td></tr>
          <tr><td>Vaka inceleme formu olan hastalıklar; kızamık formu bölümleri</td><td><span class="rozet mavi">Kaynaklı</span> HSGM sunumu; form içerikleri kısaltılmıştır</td></tr>
          <tr><td>Dinamik rapor (pivot) çıktı biçimi</td><td><span class="rozet mavi">Kaynaklı</span> HSGM sunumundaki ekran görüntüsü; sürükle-bırak arayüzü yeniden kurgu</td></tr>
          <tr><td>İl sinyal panelleri</td><td><span class="rozet mavi">Kaynaklı</span> basın fotoğrafları; ayrıntılar yeniden kurgu</td></tr>
          <tr><td>C1–C3 sinyal hesabı</td><td><span class="rozet sari">Varsayım</span> CDC EARS yöntemi; İZCİ'nin gerçek algoritması kamuya açık değil</td></tr>
          <tr><td>C4 sinyali ("ardışık günlerde C3")</td><td><span class="rozet sari">Varsayım</span> resmî tanımı bulunamadı; eşik Sinyal Ayarları'ndan değiştirilebilir</td></tr>
          <tr><td>Sendrom – ICD-10 eşlemeleri, sinyal değerlendirme formu</td><td><span class="rozet sari">Varsayım</span></td></tr>
          <tr><td>Teyit gerektiren hastalık işaretleri, temaslı ve saha inceleme formu alanları</td><td><span class="rozet sari">Varsayım</span></td></tr>
          <tr><td>Menü yapısı, renkler, ekran düzeni, harita, performans eşikleri</td><td><span class="rozet gri">Yeniden kurgu</span> gerçek sistemin ekranları oturum gerektirdiği için görülememiştir</td></tr>
        </tbody></table></div></section>
      </div>
      <section class="kart"><header><h2>Kaynaklar</h2></header><div class="kart-govde sifir tablo-kap"><table class="tablo"><thead><tr><th>Kaynak</th><th>Simülasyonda yararlanılan yer</th></tr></thead><tbody>
        ${KAYNAKLAR.map(([ad, url, yer]) => `<tr><td><a href="${url}" target="_blank" rel="noopener">${esc(ad)}</a></td><td>${esc(yer)}</td></tr>`).join('')}
      </tbody></table></div></section>
      <section class="kart"><header><h2>Bilinen sınırlılıklar</h2></header><div class="kart-govde"><ul class="liste-sade">
        <li>Gerçek İZCİ ekranları yalnızca yetkili kullanıcılara açıktır; bu nedenle ekran düzeni birebir kopya değil, kamuya açık görsel ve anlatımlardan yapılmış bir <b>yeniden kurgudur</b>. Gerçek sistemde menü adları, alanlar ve iş kuralları farklı olabilir.</li>
        <li>Gerçek sistemde bildirimler hekimin HBYS / AHBS'de girdiği Form 014 ile e-Nabız üzerinden gelir; simülasyondaki "Yeni Bildirim" ekranı bu adımı öğretim amacıyla taklit eder.</li>
        <li>Laboratuvar sonuçları gerçek sistemde bütünleşik değildir (ECDC 2025); simülasyondaki "Laboratuvar" sekmesi yalnızca senaryo gereği vardır.</li>
        <li>Kullanıcı adı / parola, e-Devlet girişi ve yetkilendirme simüle edilmez; rol seçimi yalnızca kapsamı değiştirir.</li>
        <li>Elinizde gerçek ekran görüntüsü, kullanım kılavuzu ya da C4 sinyalinin resmî tanımı varsa depo üzerinden katkı vererek simülasyonu gerçeğe yaklaştırabilirsiniz.</li>
      </ul></div></section>
    </div>`);
}
