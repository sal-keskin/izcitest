// Vaka / Temaslı / Saha inceleme form şemaları ve çizimi.
// Kızamık–kızamıkçık formu, HSGM'nin kamuya açık "Kızamık/Kızamıkçık Vaka İnceleme Formu (Ek 2)" başlıklarına;
// invaziv bakteriyel hastalık ve temaslı formları Klimik 2026 sunumundaki İZCİ ekran görüntüsüne dayanır.
// Diğer formlar eğitim amaçlı sadeleştirilmiş yeniden kurgudur.
import { esc, isoGun } from './util.js';

const EHB = ['Evet', 'Hayır', 'Bilinmiyor'];
const r = (k, ad, sec = EHB) => ({ k, ad, tip: 'radyo', sec });
const c = (k, ad, sec) => ({ k, ad, tip: 'coklu', sec });
const m = (k, ad, ek = {}) => ({ k, ad, tip: 'metin', ...ek });
const t = (k, ad) => ({ k, ad, tip: 'tarih' });
const n = (k, ad, ek = {}) => ({ k, ad, tip: 'sayi', ...ek });
const u = (k, ad) => ({ k, ad, tip: 'uzun' });
const LAB_SONUC = ['Pozitif', 'Negatif', 'Ara değer', 'Sonuç bekleniyor', 'Örnek alınmadı'];

const KIZAMIK = {
  ad: 'KIZAMIK / KIZAMIKÇIK VAKA İNCELEME FORMU', surum: 'V2',
  bolumler: [
    { ad: 'A. Tanımlayıcı Bilgiler', alanlar: [
      t('ilkGorulme', 'Vakanın sağlık çalışanı tarafından ilk görüldüğü tarih'),
      m('okul', 'Okula gidiyorsa okul adı / şubesi'),
      n('kizamikDoz', 'Kızamık aşı dozu sayısı', { min: 0, max: 5 }), t('kizamikSonAsi', 'Son kızamık aşı tarihi'),
      r('kizamikKayit', 'Bilgi yazılı kayıttan mı?', ['Evet', 'Hayır']),
      n('kizamikcikDoz', 'Kızamıkçık aşı dozu sayısı', { min: 0, max: 5 }), t('kizamikcikSonAsi', 'Son kızamıkçık aşı tarihi'),
      r('gebelik', 'Gebelik durumu'),
      r('onTani', 'Ön tanı', ['Kızamık', 'Kızamıkçık', 'Diğer']),
    ] },
    { ad: 'B. Klinik Bilgi', alanlar: [
      t('dokuntuBas', 'Döküntü başlangıç tarihi'),
      r('dokuntuTur', 'Döküntü türü', ['Makülopapüler', 'Diğer']),
      c('dokuntuYer', 'Döküntünün başlangıç yeri', ['Kulak arkası', 'Yüz', 'Ense', 'Göğüs']),
      n('dokuntuSure', 'Döküntü süresi (gün)', { min: 0, max: 30 }),
      r('ates', 'Ateş'), t('atesBas', 'Ateşin başlangıç tarihi'), n('atesMax', 'Ölçülen en yüksek ateş (°C)', { min: 35, max: 43, step: 0.1 }),
      r('oksuruk', 'Öksürük'), r('burunAkintisi', 'Burun akıntısı'), r('konjunktivit', 'Konjunktivit'),
      r('otitis', 'Otitis'), r('lenfadenopati', 'Lenfadenopati'), r('artrit', 'Artrit'),
      r('ishal', 'İshal'), r('ensefalit', 'Ensefalit'), r('pnomoni', 'Pnömoni'),
      m('digerKomp', 'Diğer komplikasyonlar (belirtiniz)'),
      r('olum', 'Ölüm'), t('olumTarihi', 'Ölüm tarihi'),
      r('yatis', 'Hastaneye yatmış mı?'), m('yatisHastane', 'Hastanenin adı'), t('yatisTarihi', 'Yatış tarihi'),
    ] },
    { ad: 'C. Laboratuvar Verisi', not: 'Vaka ile ilk karşılaşıldığında laboratuvar tanısı için kan örneği alınır. Virüs izolasyonu için idrar örneği veya boğaz sürüntüsü alınır.', alanlar: [
      t('serum1Tarih', 'Serum 1 – alınma tarihi'), r('serum1Test', 'Serum 1 – test', ['IgM Capture', 'IgM İndirekt', 'İzolasyon', 'PCR']), r('serum1Sonuc', 'Serum 1 – sonuç', LAB_SONUC),
      t('serum2Tarih', 'Serum 2 – alınma tarihi'), r('serum2Sonuc', 'Serum 2 – sonuç', LAB_SONUC),
      t('bogazTarih', 'İdrar / boğaz sürüntüsü – alınma tarihi'), r('bogazSonuc', 'İdrar / boğaz sürüntüsü – sonuç', LAB_SONUC),
      m('genotip', 'Genotip'),
    ] },
    { ad: 'D. Olası Enfeksiyon Kaynağı', alanlar: [
      r('temasKizamik', 'Döküntüden 7–18 gün öncesinde başka şüpheli kızamık vakası ile temas etmiş mi?'),
      r('temasKizamikcik', 'Döküntüden 12–23 gün öncesinde başka şüpheli kızamıkçık vakası ile temas etmiş mi?'),
      r('bolgedeVaka', 'Aynı bölgede son bir ayda başka şüpheli kızamık/kızamıkçık vakası var mıydı?'),
      r('seyahat', 'Döküntüden 7–23 gün önce seyahat öyküsü var mı?'), m('seyahatYer', 'Nereye?'), t('seyahatTarih', 'Seyahat tarihi'),
    ] },
  ],
};

const INVAZIV = (ad) => ({
  ad: `${ad} VAKA İNCELEME FORMU`, surum: 'V3',
  bolumler: [
    { ad: 'KLİNİK VE LABORATUVAR BİLGİLERİ', alanlar: [
      c('klinikTablo', 'Klinik tablo', ['Menenjit', 'Sepsis', 'Bakteriyeminin eşlik ettiği pnömoni', 'Diğer']),
      c('ornek', 'Etkenin saptandığı steril örnek', ['BOS', 'Kan', 'Plevra sıvısı', 'Eklem sıvısı', 'Diğer']),
      c('yontem', 'Tanı yöntemi', ['Kültür', 'PCR', 'Antijen testi', 'Gram boyama']),
      r('serotip', 'Serotiplendirme / serogruplandırma yapıldı mı?', ['Evet', 'Hayır']), m('serotipSonuc', 'Evet ise serotip / serogrup'),
      r('izolat', 'Klinik izolat Ulusal Referans Laboratuvarına gönderildi mi?', ['Evet', 'Hayır']),
    ] },
    { ad: 'ÖZGEÇMİŞ BİLGİLERİ', alanlar: [
      r('uyruk', 'Uyruk', ['TC vatandaşı', 'Yabancı uyruklu', 'Vatansız', 'Bilinmiyor']), m('uyrukUlke', 'Yabancı uyruklu ise ülkesi'),
      r('yatkinlik', 'Hastalığa yatkınlık oluşturan durum', ['Var', 'Yok', 'Bilinmiyor']),
      c('yatkinlikTur', 'Var ise yatkınlık oluşturan durum', ['Kronik hastalık', 'Sigara kullanımı', 'Gebelik', 'İmmünsupresyon', 'Splenektomi', 'Orak hücreli anemi', 'BOS kaçağı', 'Kök hücre nakli', 'Diğer']),
      m('yatkinlikDiger', 'Diğer açıklayınız'),
      r('asi', 'Etkene yönelik aşı öyküsü', ['Tam aşılı', 'Eksik aşılı', 'Aşısız', 'Bilinmiyor']), n('asiDoz', 'Aşı doz sayısı', { min: 0, max: 6 }),
      c('toplu', 'Son 10 günde bulunduğu toplu yaşam alanı', ['Kreş', 'Okul', 'Yurt', 'Kışla', 'Bakımevi', 'Yok']), m('topluAd', 'Kurum adı'),
    ] },
    { ad: 'SONUÇ', alanlar: [
      r('yatis', 'Hastaneye yatış', ['Servis', 'Yoğun bakım', 'Yatış yok']),
      r('sonuc', 'Vakanın sonucu', ['İyileşti', 'Sekelli iyileşti', 'Tedavisi sürüyor', 'Öldü']),
      r('temasliVar', 'Temaslı incelemesi gerekli mi? (Evet ise "Temaslı İnceleme Formu" doldurunuz.)', ['Evet', 'Hayır']),
    ] },
  ],
});

const BRUSELLOZ = {
  ad: 'BRUSELLOZ VAKA İNCELEME FORMU', surum: 'V2',
  bolumler: [
    { ad: 'EPİDEMİYOLOJİK BİLGİLER', alanlar: [
      m('meslek', 'Meslek'),
      c('maruziyet', 'Olası bulaş yolu', ['Çiğ süt / pastörize edilmemiş süt ürünü tüketimi', 'Taze peynir / krema tüketimi', 'Hayvan besiciliği', 'Hayvan doğumu / atık materyalle temas', 'Kasaplık / mezbaha çalışanı', 'Veteriner hekim / teknisyen', 'Laboratuvar maruziyeti', 'Bilinmiyor']),
      r('hayvanHasta', 'Hayvanlarında yavru atma / hastalık öyküsü var mı?'),
      r('aileBenzer', 'Ailede / hanede benzer hastalık öyküsü var mı?'), n('aileSayi', 'Var ise kişi sayısı', { min: 0, max: 30 }),
      r('onceki', 'Daha önce bruselloz tanısı aldı mı? (nüks / mükerrer bildirim değerlendirmesi)'),
    ] },
    { ad: 'KLİNİK BİLGİLER', alanlar: [
      c('bulgu', 'Belirti ve bulgular', ['Ateş', 'Gece terlemesi', 'Eklem ağrısı', 'Halsizlik', 'Kilo kaybı', 'Bel ağrısı (sakroileit / spondilit)', 'Orşit / epididimit', 'Hepatosplenomegali']),
      r('yatis', 'Hastaneye yatış', ['Evet', 'Hayır']),
    ] },
    { ad: 'LABORATUVAR', alanlar: [
      r('roseBengal', 'Rose Bengal testi', LAB_SONUC),
      m('sat', 'Standart tüp aglütinasyon (SAT) titresi (ör. 1/160)'),
      r('kultur', 'Kan / kemik iliği kültürü', ['Brucella spp. üredi', 'Üreme yok', 'Sonuç bekleniyor', 'Alınmadı']),
    ] },
    { ad: 'SONUÇ', alanlar: [r('tarim', 'İl/İlçe Tarım ve Orman Müdürlüğüne bilgi verildi mi?', ['Evet', 'Hayır']), u('not', 'Değerlendirme notu')] },
  ],
};

const HEPB = {
  ad: 'HEPATİT B VAKA İNCELEME FORMU', surum: 'V2',
  bolumler: [
    { ad: 'RİSK FAKTÖRLERİ (son 6 ay)', alanlar: [
      c('risk', 'Olası bulaş yolu', ['Cerrahi girişim', 'Diş tedavisi', 'Kan / kan ürünü transfüzyonu', 'Hemodiyaliz', 'Damar içi madde kullanımı', 'Korunmasız cinsel temas', 'Aile içi HBsAg pozitif birey', 'Dövme / piercing / akupunktur', 'Mesleki maruziyet (sağlık çalışanı)', 'Bilinmiyor']),
      r('asi', 'Hepatit B aşı durumu', ['3 doz ve üzeri', 'Eksik aşılı', 'Aşısız', 'Bilinmiyor']),
      r('gebelik', 'Gebelik'),
    ] },
    { ad: 'KLİNİK VE LABORATUVAR', alanlar: [
      c('bulgu', 'Belirti ve bulgular', ['Sarılık', 'Koyu renkli idrar', 'Halsizlik', 'Bulantı / kusma', 'Karın ağrısı', 'Asemptomatik']),
      r('hbsag', 'HBsAg', LAB_SONUC), r('antihbcigm', 'Anti-HBc IgM', LAB_SONUC), m('alt', 'ALT (U/L)'),
    ] },
    { ad: 'TEMASLILAR', alanlar: [
      n('temasliSayi', 'Hane halkı / cinsel partner sayısı', { min: 0, max: 30 }),
      r('tarama', 'Temaslılar tarandı mı?', ['Evet', 'Hayır', 'Planlandı']), r('asilama', 'Duyarlı temaslılar aşılandı mı?', ['Evet', 'Hayır', 'Planlandı']),
    ] },
  ],
};

const BOGMACA = {
  ad: 'BOĞMACA VAKA İNCELEME FORMU', surum: 'V2',
  bolumler: [
    { ad: 'AŞI BİLGİLERİ', alanlar: [n('asiDoz', 'Boğmaca içeren aşı doz sayısı', { min: 0, max: 6 }), t('sonAsi', 'Son aşı tarihi'), r('anneAsi', 'Annenin gebelikte Tdap aşısı (12 aydan küçük bebekler için)')] },
    { ad: 'KLİNİK BİLGİLER', alanlar: [
      t('oksurukBas', 'Öksürük başlangıç tarihi'), n('oksurukSure', 'Öksürük süresi (gün)', { min: 0, max: 120 }),
      r('paroksismal', 'Paroksismal öksürük'), r('whoop', 'İnspiratuar "whoop"'), r('kusma', 'Öksürük sonrası kusma'), r('apne', 'Apne (bebeklerde)'),
      c('komp', 'Komplikasyon', ['Pnömoni', 'Konvülziyon', 'Ensefalopati', 'Yok']), r('yatis', 'Hastaneye yatış', ['Evet', 'Hayır']),
    ] },
    { ad: 'LABORATUVAR', alanlar: [t('ornekTarih', 'Nazofarengeal örnek alınma tarihi'), r('kultur', 'Kültür', LAB_SONUC), r('pcr', 'PCR', LAB_SONUC)] },
    { ad: 'TEMASLILAR', alanlar: [n('haneSayi', 'Hane halkı sayısı', { min: 0, max: 30 }), n('bebekSayi', '1 yaş altı temaslı sayısı', { min: 0, max: 10 }), r('profilaksi', 'Hane temaslılarına kemoprofilaksi verildi mi?', ['Evet', 'Hayır', 'Planlandı'])] },
  ],
};

const TIFO = {
  ad: 'TİFO VAKA İNCELEME FORMU', surum: 'V2',
  bolumler: [
    { ad: 'EPİDEMİYOLOJİK BİLGİLER', alanlar: [
      c('su', 'Kullanılan içme-kullanma suyu', ['Şebeke suyu', 'Kuyu / kaynak suyu', 'Taşıma su / tanker', 'Ambalajlı su']),
      m('gida', 'Belirtilerden önceki 30 günde şüpheli gıda / toplu yemek'), r('seyahat', 'Seyahat öyküsü'), m('seyahatYer', 'Nereye?'),
      r('benzer', 'Çevresinde benzer belirtili kişi var mı?'), r('gidaCalisan', 'Vaka gıda sektöründe çalışıyor mu?', ['Evet', 'Hayır']),
    ] },
    { ad: 'KLİNİK VE LABORATUVAR', alanlar: [
      c('bulgu', 'Belirti ve bulgular', ['Uzamış ateş', 'Baş ağrısı', 'Karın ağrısı', 'İshal', 'Kabızlık', 'Rozeol', 'Rölatif bradikardi', 'Splenomegali']),
      r('kanKultur', 'Kan kültürü', ['S. Typhi üredi', 'Üreme yok', 'Sonuç bekleniyor', 'Alınmadı']),
      r('diskiKultur', 'Dışkı kültürü', ['S. Typhi üredi', 'Üreme yok', 'Sonuç bekleniyor', 'Alınmadı']),
    ] },
    { ad: 'KONTROL ÖNLEMLERİ', alanlar: [r('portor', 'Hane temaslılarında portör taraması yapıldı mı?', ['Evet', 'Hayır', 'Planlandı']), r('klor', 'Su numunesi alındı / klor ölçümü yapıldı mı?', ['Evet', 'Hayır']), u('not', 'Değerlendirme notu')] },
  ],
};

const SUCICEGI = {
  ad: 'SUÇİÇEĞİ VAKA İNCELEME FORMU', surum: 'V1',
  bolumler: [
    { ad: 'BİLGİLER', alanlar: [
      n('asiDoz', 'Suçiçeği aşı dozu sayısı', { min: 0, max: 3 }), t('dokuntuBas', 'Döküntü başlangıç tarihi'),
      m('okul', 'Okul / kreş adı'), r('benzer', 'Okulda / hanede benzer vaka var mı?'),
      c('komp', 'Komplikasyon', ['Sekonder bakteriyel enfeksiyon', 'Pnömoni', 'Ensefalit / serebellit', 'Yok']),
      r('risk', 'Riskli grup', ['Gebe', 'İmmünsuprese', 'Yenidoğan', 'Hayır']), r('yatis', 'Hastaneye yatış', ['Evet', 'Hayır']),
    ] },
  ],
};

const SIFILIZ = (konj) => ({
  ad: `${konj ? 'KONJENİTAL SİFİLİZ' : 'SİFİLİZ'} VAKA İNCELEME FORMU`, surum: 'V2',
  bolumler: [
    { ad: 'KLİNİK BİLGİLER', alanlar: konj ? [
      n('gebelikHafta', 'Doğumdaki gebelik haftası', { min: 20, max: 44 }), n('dogumKilo', 'Doğum ağırlığı (g)', { min: 300, max: 6000 }),
      c('bulgu', 'Bulgular', ['Asemptomatik', 'Hepatosplenomegali', 'Deri döküntüsü', 'Rinit', 'Kemik bulguları', 'Sarılık', 'Ölü doğum']),
      r('anneTani', 'Annede sifiliz tanısı', ['Gebelikte tanı aldı', 'Doğumda tanı aldı', 'Tanı almadı', 'Bilinmiyor']),
      r('anneTedavi', 'Anne doğumdan en az 4 hafta önce uygun tedavi aldı mı?'), n('dogumOncesi', 'Doğum öncesi izlem sayısı', { min: 0, max: 20 }),
    ] : [
      r('evre', 'Evre', ['Primer', 'Sekonder', 'Erken latent', 'Geç latent', 'Tersiyer / nörosifiliz', 'Bilinmiyor']),
      c('bulgu', 'Bulgular', ['Şankr', 'Deri döküntüsü', 'Kondiloma lata', 'Lenfadenopati', 'Asemptomatik']),
      r('gebelik', 'Gebelik'), r('hiv', 'HIV testi yapıldı mı?', ['Evet', 'Hayır']),
    ] },
    { ad: 'LABORATUVAR', alanlar: [r('nontrep', 'Non-treponemal test (VDRL / RPR)', LAB_SONUC), m('titre', 'Titre'), r('trep', 'Treponemal test (TPHA / EIA)', LAB_SONUC)] },
    { ad: 'TEDAVİ VE TEMASLI', alanlar: [r('tedavi', 'Tedavi başlandı mı?', ['Evet', 'Hayır']), r('partner', 'Partner bildirimi / taraması yapıldı mı?', ['Evet', 'Hayır', 'Planlandı']), u('not', 'Değerlendirme notu')] },
  ],
});

const GENEL = (ad) => ({
  ad: `${ad} VAKA İNCELEME FORMU`, surum: 'V1',
  bolumler: [
    { ad: 'KLİNİK BİLGİLER', alanlar: [u('bulgu', 'Belirti ve bulgular'), r('yatis', 'Hastaneye yatış', ['Evet', 'Hayır']), r('sonuc', 'Vakanın sonucu', ['İyileşti', 'Tedavisi sürüyor', 'Öldü'])] },
    { ad: 'EPİDEMİYOLOJİK BİLGİLER', alanlar: [u('risk', 'Olası bulaş kaynağı / risk faktörleri'), r('seyahat', 'Seyahat öyküsü'), m('seyahatYer', 'Nereye?'), r('benzer', 'Çevresinde benzer vaka var mı?'), m('asi', 'Aşı durumu')] },
    { ad: 'LABORATUVAR', alanlar: [m('test', 'Yapılan test'), r('labSonuc', 'Sonuç', LAB_SONUC)] },
  ],
});

export function vakaFormu(h) {
  switch (h.k) {
    case 'kizamik': case 'kizamikcik': return KIZAMIK;
    case 'imh': return INVAZIV('İNVAZİV MENİNGOKOKAL HASTALIK');
    case 'iph': return INVAZIV('İNVAZİV PNÖMOKOKAL HASTALIK');
    case 'ihi': return INVAZIV('İNVAZİV H. İNFLUENZAE HASTALIKLARI');
    case 'bruselloz': return BRUSELLOZ;
    case 'hepb': return HEPB;
    case 'bogmaca': return BOGMACA;
    case 'tifo': return TIFO;
    case 'sucicegi': return SUCICEGI;
    case 'sifiliz': return SIFILIZ(false);
    case 'konjsifiliz': return SIFILIZ(true);
    default: return GENEL(h.ad.toLocaleUpperCase('tr'));
  }
}

// Kaynak: Klimik 2026 sunumundaki "… TEMASLI İNCELEME FORMU (V3)" ekran görüntüsü (1–3. sorular).
// 4–6. sorular simülasyon için eklenmiştir.
export function temasliFormu(h) {
  const ad = { imh: 'İNVAZİV MENİNGOKOKAL HASTALIK', iph: 'İNVAZİV PNÖMOKOKAL HASTALIK', ihi: 'İNVAZİV H. İNFLUENZAE HASTALIKLARI', difteri: 'DİFTERİ' }[h.k] || h.ad.toLocaleUpperCase('tr');
  return {
    ad: `${ad} TEMASLI İNCELEME FORMU`, surum: 'V3',
    bolumler: [
      { ad: '1. Temaslının iletişim bilgileri:', alanlar: [m('adSoyad', 'Adı soyadı (kurgusal)'), n('yas', 'Yaşı', { min: 0, max: 110 }), m('adres', 'İl-ilçe-mahalle ve açık adres bilgisi'), m('telefon', 'Telefon numarası')] },
      { ad: '2. Temaslı olarak kabul edilme nedeni:', alanlar: [c('neden', '', ['5 yaşın altında eksik aşılı/aşısız çocuk olması/bulunması', 'İmmün baskılanmış ya da yetmezliği olan kişi olması/bulunması', 'Diğer']), m('nedenDiger', 'Diğer açıklayınız')] },
      { ad: '3. Riskli temas alanı:', alanlar: [c('alan', '', ['Aynı Hane', 'Kreş', 'Okul', 'Hastane', 'Diğer'])] },
      { ad: '4. Koruyucu uygulamalar:', sim: 1, alanlar: [r('profilaksi', 'Kemoprofilaksi', ['Verildi', 'Verilmedi', 'Gerekli değil']), m('ilac', 'Verilen ilaç'), t('profilaksiTarih', 'Profilaksi tarihi'), r('asi', 'Aşılama', ['Yapıldı', 'Planlandı', 'Gerekli değil'])] },
      { ad: '5. İzlem:', sim: 1, alanlar: [t('sonTemas', 'Vaka ile son temas tarihi'), r('belirti', 'İzlem süresince belirti gelişti mi?', ['Evet', 'Hayır', 'İzlem sürüyor'])] },
    ],
  };
}

export const SAHA_FORMU = {
  ad: 'SAHA İNCELEME (FİLYASYON) FORMU', surum: 'V1', sim: 1,
  bolumler: [
    { ad: 'ZİYARET BİLGİLERİ', alanlar: [t('tarih', 'Saha ziyareti tarihi'), m('ekip', 'Filyasyon ekibi'), c('yer', 'Ziyaret edilen yer', ['Hane', 'Okul / kreş', 'İşyeri', 'Yurt / toplu yaşam alanı', 'Sağlık kuruluşu'])] },
    { ad: 'BULGULAR', alanlar: [
      n('haneSayi', 'Hanede / ortamda yaşayan kişi sayısı', { min: 0, max: 500 }), n('benzer', 'Benzer belirtisi olan kişi sayısı', { min: 0, max: 500 }),
      n('asisiz', 'Aşısız / eksik aşılı çocuk sayısı', { min: 0, max: 200 }),
      c('su', 'İçme-kullanma suyu kaynağı', ['Şebeke', 'Kuyu / kaynak', 'Taşıma su', 'Ambalajlı su']),
      u('kaynak', 'Olası kaynak / bulaş zinciri değerlendirmesi'),
    ] },
    { ad: 'ALINAN ÖNLEMLER', alanlar: [c('onlem', '', ['Sağlık eğitimi verildi', 'Temaslılar listelendi', 'Aşılama yapıldı / planlandı', 'Kemoprofilaksi verildi', 'Klinik numune alındı', 'Su / gıda numunesi alındı', 'Klorlama / dezenfeksiyon sağlandı', 'Okul / kurum yönetimi bilgilendirildi']), u('sonuc', 'Sonuç ve öneriler')] },
  ],
};

/* ---------------- Çizim / okuma ---------------- */
export function formCiz(sema, deger = {}, { saltOkunur = false, onEk = 'f' } = {}) {
  const dis = saltOkunur ? 'disabled' : '';
  let s = `<div class="izci-form"><h3 class="form-baslik"><span aria-hidden="true">⋖</span> ${esc(sema.ad)} (${esc(sema.surum)}) - SAYFA 1 / 1</h3>`;
  if (sema.sim) s += '<p class="sim-not">Bu form, kamuya açık bir örneği bulunmadığı için simülasyona özgü olarak kurgulanmıştır.</p>';
  let no = 0;
  for (const b of sema.bolumler) {
    s += `<fieldset class="form-bolum"><legend>${esc(b.ad)}${b.sim ? ' <span class="sim-rozet" title="Simülasyon için eklenen bölüm">SİM</span>' : ''}</legend>`;
    if (b.not) s += `<p class="form-not">${esc(b.not)}</p>`;
    for (const a of b.alanlar) {
      const id = `${onEk}-${a.k}`;
      const v = deger[a.k];
      no++;
      if (a.tip === 'radyo' || a.tip === 'coklu') {
        const tur = a.tip === 'radyo' ? 'radio' : 'checkbox';
        const secili = (x) => (a.tip === 'radyo' ? v === x : Array.isArray(v) && v.includes(x));
        s += `<div class="alan alan-secim" role="group" aria-label="${esc(a.ad || b.ad)}">${a.ad ? `<div class="alan-ad">${esc(a.ad)}</div>` : ''}<div class="secenekler">${a.sec.map((x, i) => `<label><input type="${tur}" name="${esc(a.k)}" value="${esc(x)}" ${secili(x) ? 'checked' : ''} ${dis} id="${id}-${i}"> ${esc(x)}</label>`).join('')}</div></div>`;
      } else if (a.tip === 'uzun') {
        s += `<div class="alan"><label class="alan-ad" for="${id}">${esc(a.ad)}</label><textarea name="${esc(a.k)}" id="${id}" rows="3" ${dis}>${esc(v || '')}</textarea></div>`;
      } else {
        const tip = a.tip === 'tarih' ? 'date' : a.tip === 'sayi' ? 'number' : 'text';
        const ek = a.tip === 'sayi' ? `min="${a.min ?? ''}" max="${a.max ?? ''}" step="${a.step ?? 1}"` : '';
        s += `<div class="alan"><label class="alan-ad" for="${id}">${esc(a.ad)}</label><input type="${tip}" name="${esc(a.k)}" id="${id}" value="${esc(v ?? '')}" ${ek} ${dis}></div>`;
      }
    }
    s += '</fieldset>';
  }
  return s + '</div>';
}

export function formOku(kok, sema) {
  const d = {};
  for (const b of sema.bolumler) for (const a of b.alanlar) {
    if (a.tip === 'coklu') d[a.k] = [...kok.querySelectorAll(`input[name="${a.k}"]:checked`)].map((x) => x.value);
    else if (a.tip === 'radyo') d[a.k] = kok.querySelector(`input[name="${a.k}"]:checked`)?.value || '';
    else d[a.k] = kok.querySelector(`[name="${a.k}"]`)?.value ?? '';
  }
  return d;
}

export function doluluk(sema, deger = {}) {
  let top = 0, dolu = 0;
  for (const b of sema.bolumler) for (const a of b.alanlar) { top++; const v = deger[a.k]; if (Array.isArray(v) ? v.length : v !== '' && v != null) dolu++; }
  return { top, dolu, oran: top ? dolu / top : 0 };
}

// Tamamlanmış incelemeler için kurgusal form yanıtı (salt gösterim amaçlı).
export function ornekYanit(sema, tohum, taban) {
  let a = tohum >>> 0;
  const rnd = () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; };
  const d = {};
  for (const b of sema.bolumler) for (const al of b.alanlar) {
    if (al.tip === 'radyo') d[al.k] = al.sec[Math.floor(rnd() * Math.min(al.sec.length, 2))];
    else if (al.tip === 'coklu') d[al.k] = al.sec.filter(() => rnd() < 0.3).slice(0, 3);
    else if (al.tip === 'tarih') d[al.k] = isoGun(taban - Math.floor(rnd() * 5) * 86400000);
    else if (al.tip === 'sayi') d[al.k] = String(Math.floor((al.min ?? 0) + rnd() * Math.min(4, (al.max ?? 4) - (al.min ?? 0))));
    else d[al.k] = '';
  }
  return d;
}
