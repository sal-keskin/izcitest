// Rehberli tur: ekranları sırayla gezdirir, ilgili bölümü vurgular. "Otomatik oynat" ile izlenebilir.
import { $, el, esc } from './util.js';
import { durum, vakalar, vakaGetir, kapsamda, merkezIlce } from './veri.js';
import { aktifSinyaller, rolBirimleri } from './sinyal.js';

const SURE = 7000; // otomatik oynatmada adım süresi (ms)

function ornekVaka() {
  const c = vakaGetir('SN-KZ2');
  if (c && kapsamda(c)) return c.id;
  const l = vakalar();
  return (l.find((x) => x.inceleme === 'bekliyor') || l[0])?.id;
}
function ornekSinyal() {
  if (durum.rol.tip === 'hastane') return null;
  const sira = { C4: 4, C3: 3, C2: 2, C1: 1 };
  const l = aktifSinyaller(rolBirimleri(), { pencere: 14 }).sort((a, b) => (sira[b.duzey] || 0) - (sira[a.duzey] || 0) || (a.ilce === '*' ? 1 : -1));
  const m = merkezIlce(durum.rol.il);
  return (l.find((s) => s.duzey === 'C4' && s.ilce === m && s.s === 'abe') || l[0])?.id;
}

function adimlar() {
  const vaka = ornekVaka();
  const sig = ornekSinyal();
  const sigYol = sig ? `#/sinyal/${encodeURIComponent(sig)}` : null;
  return [
    { yol: '#/', sec: null, baslik: 'İZCİ-SİM\'e hoş geldiniz', metin: 'Bu tur, simülasyonun ekranlarını sırayla tanıtır. <b>İleri</b> ile kendiniz ilerleyebilir ya da <b>Otomatik oynat</b> ile izleyebilirsiniz. Tüm veriler kurgusaldır.' },
    { yol: '#/', sec: '#yan', baslik: 'Ana menü', metin: 'Bildirimler, erken uyarı (sinyal), raporlar, tanımlar ve eğitim bölümleri. Menüdeki sayılar sizden işlem bekleyen kayıtları gösterir: teyit bekleyen bildirimler, inceleme bekleyen vakalar, değerlendirilmemiş C3–C4 sinyalleri.' },
    { yol: '#/', sec: '#ozetKutular', baslik: 'Özet göstergeler', metin: 'Rolünüzün kapsamındaki son bildirimler: toplam, teyit bekleyen, inceleme bekleyen ve zamanında (ilk 6 saatte) bildirim oranı. Kutulara tıklayınca ilgili listeye gidersiniz.' },
    { yol: '#/', sec: '#anaSinyal', baslik: 'Güncel sinyaller', metin: 'Sendromik sürveyans verisinden üretilen güncel C3 ve C4 sinyalleri. Sinyal, beklenenin üzerinde başvuru olduğunu gösteren istatistiksel bir uyarıdır; salgın kararı değildir.' },
    { yol: '#/bildirimler', sec: '#suzForm', baslik: 'Bildirim listesi – süzgeçler', metin: 'Bildirimler hekimin HBYS / AHBS\'de doldurduğu Form 014 ile e-Nabız üzerinden gelir. Tarih, hastalık, vaka tipi, teyit ve inceleme durumuna göre süzebilirsiniz.' },
    { yol: '#/bildirimler', sec: '#bildirimTablo', baslik: 'Bildirim listesi', metin: 'Her satır bir bildirimdir. <b>Vaka tipi</b> (şüpheli / olası / kesin), <b>teyit</b> ve <b>inceleme</b> durumları rozetlerle gösterilir. ★ işaretli satırlar eğitim senaryosu vakalarıdır. "Detay Gör" ile bildirimi açarsınız.' },
    ...(vaka ? [
      { yol: `#/vaka/${vaka}`, sec: '.bilgi-izgara', baslik: 'Bildirim detayı (Form 014)', metin: 'Hasta, tanı ve bildirim bilgileri. Üstteki düğmelerle bildirimi <b>teyit eder</b>, yanlış kod girilmişse <b>hatalı tanı kodu</b> olarak işaretler ya da <b>vaka tipini güncellersiniz</b>.' },
      { yol: `#/vaka/${vaka}`, sec: '.sekmeler', baslik: 'Vaka, temaslı ve saha inceleme', metin: 'Sekmelerde bildirim paketleri, <b>vaka inceleme formu</b>, <b>temaslı takibi</b>, <b>saha inceleme (filyasyon)</b>, laboratuvar ve işlem geçmişi yer alır. Formlar elektronik olarak doldurulup tamamlanır.' },
    ] : []),
    { yol: '#/sinyal', sec: '#paneller', baslik: 'Hızlı Sinyal Takip', metin: 'Her birim için bir panel: son 30 günün başvuru eğrisi ve günlere göre sinyal düzeyleri. Panel başlığının rengi güncel sinyal düzeyini gösterir (C1 sarı → C4 koyu kırmızı).' },
    { yol: '#/sinyal-listesi', sec: '#sinyalTablo', baslik: 'Sinyal listesi (C1–C4)', metin: 'Tüm güncel sinyaller: gözlenen ve beklenen başvuru sayısı, C1 / C2 / C3 istatistikleri ve değerlendirme durumu. C4, bu simülasyonda "ardışık günlerde C3" olarak varsayılmıştır.' },
    ...(sigYol ? [
      { yol: sigYol, sec: '#sinyalVakalar', baslik: 'Sinyal vakaları', metin: 'Sinyali oluşturan başvuruların tanı kodu, kurum, mahalle ve yaş dağılımı. Belirli bir mahallede yoğunlaşma gerçek bir kümeyi; tek kurum ve tek kodda yoğunlaşma veri / kodlama sorununu düşündürür.' },
      { yol: sigYol, sec: '#degerKart', baslik: 'Sinyal değerlendirme formu', metin: 'Sinyalin niteliğine karar verip yapılan işlemleri ve sonucu kaydedersiniz. Kaydettikten sonra simülasyon, kararınızı kurgulanan gerçek durumla karşılaştırıp geri bildirim verir.' },
    ] : []),
    { yol: '#/harita', sec: '#haritaKap', baslik: 'Harita (CBS)', metin: 'İllere göre bildirim sayısı, hızı ya da sinyal düzeyi. Bir ile tıklayınca ilçe dağılımı ve şematik nokta harita açılır.' },
    { yol: '#/pivot?s=tip', sec: '.pivot-duzen', baslik: 'Dinamik rapor (pivot)', metin: 'Soldaki alanları <b>sürükleyip</b> Satırlar, Sütunlar ve Süzgeçler bölümüne bırakarak kendi tablonuzu kurarsınız. Örnek şablon: Hastalık × Yıl × Vaka Tipi.' },
    { yol: '#/pivot', sec: '#pivotKap', baslik: 'Rapor tablosu', metin: 'Hücreler vaka sayısına göre renklendirilir; satır ve sütun toplamları eklenir. "Excel\'e Aktar" ile tabloyu indirebilirsiniz.' },
    { yol: '#/performans', sec: '.gostergeler', baslik: 'Performans göstergeleri', metin: 'Zamanında bildirim (≤ 6 saat), teyit ve inceleme tamamlama oranları; il, ilçe ya da kurum bazında karşılaştırma.' },
    { yol: '#/tanimlar', sec: '#tanimTablo', baslik: 'Hastalıklar ve vaka tanımları', metin: 'Yönetmelik Ek-1\'deki bildirimi zorunlu 81 hastalık ve Ek-3\'teki standart vaka tanımlarının resmî metni.' },
    { yol: '#/egitim', sec: '.izgara', baslik: 'Eğitim senaryoları', metin: 'Kızamık kümesi, meningokok temaslı yönetimi, mükerrer bildirim, veri kalitesi, Hepatit A kümesi ve C4 sinyali senaryoları. Bir senaryoyu başlatınca sağ altta adım adım <b>görev paneli</b> açılır.' },
    { yol: '#/egitim', sec: null, baslik: 'Tur tamamlandı', metin: 'Artık bir senaryo seçip sistemi kendiniz deneyebilirsiniz. Turu üst çubuktaki <b>▶ Rehberli Tur</b> düğmesiyle yeniden başlatabilirsiniz.' },
  ];
}

let tur = null;

export function turBitir() {
  if (!tur) return;
  clearTimeout(tur.zaman);
  tur.perde.remove(); tur.kutu.remove();
  document.removeEventListener('keydown', tur.tus, true);
  window.removeEventListener('resize', tur.yerlestir);
  document.removeEventListener('scroll', tur.yerlestir, true);
  tur = null;
}

export function turBaslat({ otomatik = false } = {}) {
  if (!durum.rol) return;
  turBitir();
  const l = adimlar();
  const perde = el('<div class="tur-perde"><div class="tur-vurgu" hidden></div></div>');
  const kutu = el('<div class="tur-kutu" role="dialog" aria-live="polite" aria-label="Rehberli tur"></div>');
  document.body.append(perde, kutu);
  const vurgu = perde.firstElementChild;
  tur = { i: 0, l, perde, kutu, otomatik, zaman: null, hedef: null };

  const yerlestir = () => {
    if (!tur) return;
    const h = tur.hedef && document.body.contains(tur.hedef) ? tur.hedef : null;
    const kw = kutu.offsetWidth, kh = kutu.offsetHeight;
    if (!h) {
      // vurgu yok: yalnızca karartma
      vurgu.hidden = false;
      Object.assign(vurgu.style, { left: '50%', top: '50%', width: '0px', height: '0px' });
      Object.assign(kutu.style, { left: `${(innerWidth - kw) / 2}px`, top: `${Math.max(12, (innerHeight - kh) / 2)}px` });
      return;
    }
    const r = h.getBoundingClientRect();
    const x = Math.max(6, r.left - 4), y = Math.max(6, r.top - 4);
    const w = Math.min(innerWidth - 6, r.right + 4) - x, hh = Math.min(innerHeight - 6, r.bottom + 4) - y;
    vurgu.hidden = false;
    Object.assign(vurgu.style, { left: `${x}px`, top: `${y}px`, width: `${Math.max(0, w)}px`, height: `${Math.max(0, hh)}px` });
    let kx = Math.min(Math.max(12, x), innerWidth - kw - 12);
    let ky;
    if (y + hh + 12 + kh <= innerHeight) ky = y + hh + 12; // altına
    else if (y - 12 - kh >= 0) ky = y - 12 - kh; // üstüne
    else if (x + w + 12 + kw <= innerWidth) { kx = x + w + 12; ky = Math.max(12, Math.min(y, innerHeight - kh - 12)); } // sağına
    else ky = innerHeight - kh - 12; // sığmıyorsa alt kenara
    Object.assign(kutu.style, { left: `${kx}px`, top: `${ky}px` });
  };
  tur.yerlestir = yerlestir;

  const goster = () => {
    if (!tur) return;
    const a = l[tur.i];
    clearTimeout(tur.zaman);
    kutu.innerHTML = `<h3>${esc(a.baslik)}</h3><div>${a.metin}</div>
      <div class="alt"><span>${tur.i + 1} / ${l.length}</span>
        <button class="dugme kucuk" data-tur="oto" aria-pressed="${tur.otomatik}">${tur.otomatik ? '❚❚ Duraklat' : '▶ Otomatik oynat'}</button>
        <button class="dugme kucuk" data-tur="geri" ${tur.i === 0 ? 'disabled' : ''}>‹ Geri</button>
        ${tur.i < l.length - 1 ? '<button class="dugme kucuk birincil" data-tur="ileri">İleri ›</button>' : '<button class="dugme kucuk birincil" data-tur="kapat">Bitir</button>'}
        <button class="dugme kucuk" data-tur="kapat" aria-label="Turu kapat">✕</button></div>`;
    const bul = (deneme = 0) => {
      if (!tur || l[tur.i] !== a) return;
      const h = a.sec ? $(a.sec) : null;
      if (a.sec && !h && deneme < 12) { setTimeout(() => bul(deneme + 1), 80); return; }
      tur.hedef = h;
      if (h) h.scrollIntoView({ block: h.offsetHeight > innerHeight * 0.6 ? 'start' : 'center', inline: 'nearest' });
      yerlestir();
      requestAnimationFrame(yerlestir);
      if (!tur.otomatik) kutu.querySelector('[data-tur="ileri"], [data-tur="kapat"]')?.focus({ preventScroll: true });
      if (tur.otomatik) tur.zaman = setTimeout(() => { if (tur.i < l.length - 1) { tur.i++; goster(); } else { tur.otomatik = false; goster(); } }, SURE);
    };
    const hedefHash = a.yol;
    const simdiki = location.hash || '#/';
    if (simdiki !== hedefHash) { location.hash = hedefHash; setTimeout(bul, 120); } else bul();
  };

  kutu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tur]'); if (!b || !tur) return;
    const t = b.dataset.tur;
    if (t === 'kapat') { turBitir(); return; }
    if (t === 'oto') tur.otomatik = !tur.otomatik;
    if (t === 'ileri' && tur.i < l.length - 1) tur.i++;
    if (t === 'geri' && tur.i > 0) tur.i--;
    goster();
  });
  tur.tus = (e) => {
    if (!tur || e.target.closest?.('input, textarea, select')) return;
    if (e.key === 'Escape') { e.preventDefault(); turBitir(); } else if (e.key === 'ArrowRight' && tur.i < l.length - 1) { tur.i++; goster(); } else if (e.key === 'ArrowLeft' && tur.i > 0) { tur.i--; goster(); }
  };
  document.addEventListener('keydown', tur.tus, true);
  window.addEventListener('resize', yerlestir);
  document.addEventListener('scroll', yerlestir, true);
  goster();
}
