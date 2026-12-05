// Uygulama çatısı: giriş (rol seçimi), menü, yönlendirme.
import { $, $$, el, esc, fmtTarih, ipucuBagla, onayla, bildir } from './util.js';
import { durum, kaydet, sifirla, gecersiz, ILLER, ilceler, kurumlar, merkezIlce, ROL_AD, kapsamAd, vakalar, bugun } from './veri.js';
import { aktifSinyaller, rolBirimleri } from './sinyal.js';
import * as anasayfa from './sayfalar/anasayfa.js';
import * as bildirimler from './sayfalar/bildirimler.js';
import * as vaka from './sayfalar/vaka.js';
import * as erkenuyari from './sayfalar/erkenuyari.js';
import * as harita from './sayfalar/harita.js';
import * as raporlar from './sayfalar/raporlar.js';
import * as tanimlar from './sayfalar/tanimlar.js';
import * as egitim from './sayfalar/egitim.js';
import { gorevPaneli } from './sayfalar/egitim.js';
import { turBaslat } from './tur.js';

const kok = $('#uygulama');

export const LOGO = `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="#0e7c8c"/><circle cx="24" cy="24" r="14" fill="none" stroke="#fff" stroke-width="2.4" opacity=".55"/><circle cx="24" cy="24" r="7.5" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M24 24 L37 11" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="24" r="3" fill="#fff"/><circle cx="35" cy="30" r="2.6" fill="#fbb315"/></svg>`;

const ROTALAR = [
  [/^$/, anasayfa.ciz, 'anasayfa'],
  [/^bildirimler$/, bildirimler.liste, 'bildirimler'],
  [/^yeni$/, bildirimler.yeni, 'yeni'],
  [/^vaka\/(.+)$/, vaka.ciz, 'bildirimler'],
  [/^sinyal$/, erkenuyari.takip, 'sinyal'],
  [/^sinyal-listesi$/, erkenuyari.liste, 'sinyal-listesi'],
  [/^sinyal\/(.+)$/, erkenuyari.detay, 'sinyal-listesi'],
  [/^sinyal-ayar$/, erkenuyari.ayarlar, 'sinyal-ayar'],
  [/^harita$/, harita.ciz, 'harita'],
  [/^pivot$/, raporlar.pivot, 'pivot'],
  [/^raporlar$/, raporlar.hazir, 'raporlar'],
  [/^performans$/, raporlar.performans, 'performans'],
  [/^tanimlar$/, tanimlar.ciz, 'tanimlar'],
  [/^egitim$/, egitim.senaryolar, 'egitim'],
  [/^hatalar$/, egitim.hatalar, 'hatalar'],
  [/^hakkinda$/, egitim.hakkinda, 'hakkinda'],
];

export function git(yol) { location.hash = '#/' + yol.replace(/^#?\/?/, ''); }

function rotaCoz() {
  const ham = location.hash.replace(/^#\/?/, '');
  const [yol, sorgu = ''] = ham.split('?');
  return { yol: decodeURIComponent(yol), sorgu: Object.fromEntries(new URLSearchParams(sorgu)) };
}

/* ---------------- Giriş ---------------- */
function girisCiz() {
  document.body.classList.remove('menu-acik');
  const onceki = durum.rol || { tip: 'il', il: '06' };
  kok.innerHTML = `<div class="giris"><div class="giris-kart yigin">
    <div class="giris-ust">${LOGO}<div><h1>İZCİ-SİM</h1><p>Bulaşıcı Hastalık Sürveyans ve Erken Uyarı Sistemi · Eğitim Simülasyonu</p></div></div>
    <div class="uyari-kutu dikkat"><span class="ik">⚠️</span><div><b>Bu bir eğitim simülasyonudur; T.C. Sağlık Bakanlığı'nın resmî İZCİ sistemi değildir ve onunla bağlantısı yoktur.</b><br>
      Ekranlar, kamuya açık kılavuz, sunum ve mevzuattan yola çıkılarak halk sağlığı uzmanlık eğitimi için yeniden kurgulanmıştır. Bütün vaka, kişi ve kurum kayıtları rastgele üretilmiştir.
      Kullanıcı adı / parola istenmez; lütfen sisteme gerçek kişisel veri girmeyiniz.</div></div>
    <form class="kart" id="girisForm">
      <header><h2>Kullanıcı rolü seçiniz</h2></header>
      <div class="kart-govde yigin">
        <div class="rol-izgara">
          ${[
            ['hastane', 'Hastane Sürveyans Birimi', 'Kurumunuzdan giden bildirimleri izler, teyit gerektiren bildirimleri teyit eder, vaka inceleme formunu sisteme girer.'],
            ['ilce', 'İlçe Sağlık Müdürlüğü / TSM', 'İlçedeki bildirimleri izler; filyasyon, vaka ve temaslı incelemelerini yürütür; ilçe sinyallerini değerlendirir.'],
            ['il', 'İl Sağlık Müdürlüğü', 'İl genelindeki bildirim, inceleme ve sinyalleri izler; raporlar, salgın incelemesini koordine eder.'],
            ['bakanlik', 'Bakanlık (HSGM)', 'Türkiye genelini izler: il panelleri, harita, dinamik raporlar ve performans göstergeleri.'],
          ].map(([k, ad, ack]) => `<label class="rol-kart"><input type="radio" name="tip" value="${k}" ${onceki.tip === k ? 'checked' : ''}><b>${ad}</b><span>${ack}</span></label>`).join('')}
        </div>
        <div class="suzgec">
          <label>Ad Soyad (kurgusal)<input type="text" name="ad" value="${esc(durum.rol?.ad || 'Uzm. Dr. Deniz Örnek')}" maxlength="40" required></label>
          <label>İl<select name="il">${ILLER.map((i) => `<option value="${i.k}" ${i.k === onceki.il ? 'selected' : ''}>${i.k} – ${esc(i.ad)}</option>`).join('')}</select></label>
          <label data-kosul="ilce hastane">İlçe<select name="ilce"></select></label>
          <label data-kosul="hastane">Kurum<select name="kurum"></select></label>
        </div>
        <p class="kucuk-metin metin-ikincil">Eğitim senaryoları seçtiğiniz ilin "merkez" kabul edilen ilçesinde (listede ilk sırada) kurgulanır. Bakanlık rolünde senaryolar seçilen il üzerinden izlenir.</p>
        <div class="form-eylem">
          <button class="dugme birincil" type="submit">Simülasyona gir</button>
          <a class="dugme" href="#/hakkinda-acik">Kaynaklar ve sınırlılıklar</a>
          ${durum.rol ? '<button class="dugme tehlike" type="button" id="sifirBtn">Simülasyon verisini sıfırla</button>' : ''}
        </div>
      </div>
    </form>
  </div></div>`;
  const f = $('#girisForm');
  const doldur = () => {
    const tip = f.tip.value, il = f.il.value;
    $$('[data-kosul]', f).forEach((l) => { l.hidden = !l.dataset.kosul.split(' ').includes(tip); });
    const secIlce = f.ilce.value || (onceki.il === il ? onceki.ilce : '') || merkezIlce(il);
    f.ilce.innerHTML = ilceler(il).map((x) => `<option ${x.ad === secIlce ? 'selected' : ''}>${esc(x.ad)}</option>`).join('');
    if (!f.ilce.value) f.ilce.value = merkezIlce(il);
    const kl = kurumlar(il, f.ilce.value).filter((k) => k.tip !== 'asm');
    f.kurum.innerHTML = kl.map((k) => `<option ${k.ad === onceki.kurum ? 'selected' : ''}>${esc(k.ad)}</option>`).join('');
  };
  f.addEventListener('change', (e) => { if (e.target.name === 'il') f.ilce.innerHTML = ''; doldur(); });
  doldur();
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const tip = f.tip.value;
    durum.rol = { tip, il: f.il.value, ad: f.ad.value.trim() || 'Kullanıcı' };
    if (tip === 'ilce' || tip === 'hastane') durum.rol.ilce = f.ilce.value;
    if (tip === 'hastane') durum.rol.kurum = f.kurum.value;
    kaydet(); gecersiz();
    git('');
    if (location.hash === '#/') ciz();
  });
  $('#sifirBtn')?.addEventListener('click', async () => {
    if (await onayla('Yaptığınız tüm işlemler (teyitler, formlar, sinyal değerlendirmeleri, senaryo ilerlemesi) silinecek ve simülasyon tarihi bugüne çekilecek. Devam edilsin mi?', 'Sıfırla')) { sifirla(); bildir('Simülasyon sıfırlandı.', 'basari'); girisCiz(); }
  });
}

/* ---------------- Çerçeve ---------------- */
function menuHtml(aktif) {
  const v = vakalar();
  const teyit = v.filter((c) => c.teyit === 'bekliyor').length;
  const inc = v.filter((c) => c.inceleme === 'bekliyor').length;
  const sig = durum.rol.tip === 'hastane' ? [] : aktifSinyaller(rolBirimleri()).filter((s) => (s.duzey === 'C3' || s.duzey === 'C4') && !s.deger);
  const m = (yol, ik, ad, anahtar, rozet) => `<a href="#/${yol}" class="${aktif === anahtar && !yol.includes('?') ? 'aktif' : ''}" data-menu="${anahtar}${yol.includes('?') ? '-' + yol.split('=')[1] : ''}"><span class="ik" aria-hidden="true">${ik}</span>${ad}${rozet ? `<span class="rozet sayi">${rozet}</span>` : ''}</a>`;
  return `
    ${m('', '⌂', 'Ana Sayfa', 'anasayfa')}
    <h4>Bildirimler</h4>
    ${m('bildirimler', '☰', 'Bildirim Listesi', 'bildirimler')}
    ${m('bildirimler?teyit=bekliyor', '✔', 'Teyit Bekleyenler', 'bildirimler', teyit)}
    ${m('bildirimler?inceleme=bekliyor', '✎', 'İnceleme Bekleyenler', 'bildirimler', inc)}
    ${m('yeni', '＋', 'Yeni Bildirim (Form 014)', 'yeni')}
    <h4>Erken Uyarı</h4>
    ${m('sinyal', '▦', 'Hızlı Sinyal Takip', 'sinyal')}
    ${m('sinyal-listesi', '⚑', 'Sinyal Listesi (C1–C4)', 'sinyal-listesi', sig.length)}
    ${m('sinyal-ayar', '⚙', 'Sinyal Ayarları', 'sinyal-ayar')}
    ${m('harita', '◍', 'Harita (CBS)', 'harita')}
    <h4>Raporlar</h4>
    ${m('pivot', '⊞', 'Dinamik Rapor (Pivot)', 'pivot')}
    ${m('raporlar', '▤', 'Hazır Raporlar', 'raporlar')}
    ${m('performans', '◔', 'Performans Göstergeleri', 'performans')}
    <h4>Tanımlar</h4>
    ${m('tanimlar', '§', 'Hastalıklar ve Vaka Tanımları', 'tanimlar')}
    <h4>Eğitim</h4>
    ${m('egitim', '★', 'Eğitim Senaryoları', 'egitim')}
    ${m('hatalar', '!', 'Sık Yapılan Hatalar', 'hatalar')}
    ${m('hakkinda', 'ℹ', 'Hakkında ve Kaynaklar', 'hakkinda')}`;
}

function cerceveCiz() {
  kok.innerHTML = `<div class="cerceve">
    <header class="ust">
      <button class="dugme menu-dugme" id="menuBtn" aria-label="Menüyü aç/kapat">☰</button>
      <a class="marka" href="#/">${LOGO}<span><b>İZCİ-SİM</b><small>Bulaşıcı Hastalık Sürveyans ve Erken Uyarı Sistemi · Eğitim Simülasyonu</small></span></a>
      <span class="bosluk"></span>
      <button class="dugme" id="turBtn" title="Ekranları sırayla tanıtan rehberli tur">▶ <span class="genis-metin">Rehberli </span>Tur</button>
      <div class="ust-bilgi"><b>${esc(durum.rol.ad)}</b><span>${esc(ROL_AD[durum.rol.tip])} · ${esc(kapsamAd())} · Sim. tarihi ${fmtTarih(bugun())}</span></div>
      <a class="dugme" href="#/giris" title="Rol değiştir / çıkış">Rol değiştir</a>
    </header>
    <nav class="yan" id="yan" aria-label="Ana menü"></nav>
    <main class="icerik" id="icerik" tabindex="-1"></main>
  </div>`;
  $('#menuBtn').addEventListener('click', () => document.body.classList.toggle('menu-acik'));
  $('#yan').addEventListener('click', (e) => { if (e.target.closest('a')) document.body.classList.remove('menu-acik'); });
  $('#turBtn').addEventListener('click', () => turBaslat());
  ipucuBagla($('#icerik'));
}

export function menuYenile() {
  const yan = $('#yan');
  if (!yan) return;
  const { yol } = rotaCoz();
  const r = ROTALAR.find(([re]) => re.test(yol));
  yan.innerHTML = menuHtml(r ? r[2] : '');
  // sorgulu menü öğelerinde aktiflik
  const h = location.hash;
  $$('a', yan).forEach((a) => { if (a.getAttribute('href') === h) { $$('a.aktif', yan).forEach((x) => x.classList.remove('aktif')); a.classList.add('aktif'); } });
}

function ciz() {
  const { yol, sorgu } = rotaCoz();
  if (yol === 'hakkinda-acik') { // girişsiz erişilebilen kaynaklar sayfası
    kok.innerHTML = '<div class="giris"><div class="giris-kart yigin" id="acik"></div></div>';
    egitim.hakkinda($('#acik'), [], {});
    $('#acik').prepend(el('<p><a class="dugme" href="#/giris">← Girişe dön</a></p>'));
    return;
  }
  if (!durum.rol || yol === 'giris') { $('.gorev-panel')?.remove(); girisCiz(); return; }
  if (!$('.cerceve')) cerceveCiz();
  const r = ROTALAR.find(([re]) => re.test(yol));
  const icerik = $('#icerik');
  if (!r) { icerik.innerHTML = '<div class="kart"><div class="bos">Sayfa bulunamadı. <a href="#/">Ana sayfaya dön</a></div></div>'; return; }
  const m = yol.match(r[0]);
  icerik.scrollTop = 0;
  // Her çizimde yeni bir kap: önceki sayfanın olay dinleyicileri birikmesin.
  const sayfa = document.createElement('div');
  sayfa.className = 'sayfa';
  icerik.replaceChildren(sayfa);
  try {
    r[1](sayfa, m.slice(1), sorgu);
  } catch (err) {
    console.error(err);
    sayfa.innerHTML = `<div class="uyari-kutu hata"><span class="ik">⛔</span><div><b>Sayfa çizilirken hata oluştu.</b><br>${esc(err.message)}</div></div>`;
  }
  menuYenile();
  gorevPaneli();
  document.title = `${icerik.querySelector('h1')?.textContent || 'İZCİ-SİM'} · İZCİ-SİM (Eğitim Simülasyonu)`;
}

window.addEventListener('hashchange', ciz);
document.addEventListener('izci:degisti', () => { menuYenile(); gorevPaneli(); });

// "İzleme" bağlantısı: index.html#/?tur=1 → rol seçilmemişse örnek bir İl SM rolüyle girer ve turu otomatik oynatır.
const ilkSorgu = rotaCoz().sorgu;
if (ilkSorgu.tur) {
  if (!durum.rol) { durum.rol = { tip: 'il', il: '06', ad: 'Uzm. Dr. Deniz Örnek' }; kaydet(); gecersiz(); }
  history.replaceState(null, '', '#/');
}
ciz();
if (ilkSorgu.tur) setTimeout(() => turBaslat({ otomatik: true }), 400);
