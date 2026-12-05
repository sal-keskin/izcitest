# İZCİ-SİM · Bulaşıcı Hastalık Sürveyans ve Erken Uyarı Sistemi Eğitim Simülasyonu

> **Bu bir eğitim simülasyonudur.** T.C. Sağlık Bakanlığı'nın resmî İZCİ sistemi değildir, onunla bağlantısı yoktur ve Bakanlık tarafından hazırlanmamış ya da onaylanmamıştır. Bütün vaka, kişi ve kurum kayıtları rastgele üretilmiştir.

İZCİ-SİM, halk sağlığı uzmanlık öğrencilerinin ve sürveyans çalışanlarının İZCİ'nin mantığını ve iş akışlarını — bildirim izleme, teyit, vaka / temaslı / saha inceleme, C1–C4 sinyal değerlendirme, sürükle-bırak dinamik rapor — gerçek hasta verisine dokunmadan deneyebilmesi için yalnızca **kamuya açık kaynaklardan** yola çıkılarak hazırlanmıştır.

![Ana sayfa](docs/ekran/ana-sayfa.png)

## Çalıştırma

Site tümüyle statiktir; derleme adımı ve sunucu tarafı yoktur.

- **GitHub Pages:** Depo ayarlarında *Settings → Pages → Build and deployment → Deploy from a branch* seçip sitenin bulunduğu dalı ve `/ (root)` klasörünü işaretleyiniz. Birkaç dakika sonra site `https://<kullanıcı-adı>.github.io/izcitest/` adresinde yayımlanır.
- **Yerelde:** depo klasöründe `python3 -m http.server 8000` çalıştırıp `http://localhost:8000` adresini açınız. (ES modülleri kullanıldığı için `index.html` dosyasını çift tıklayarak açmak yetmez.)
- **İzleme bağlantısı:** adresin sonuna `#/?tur=1` eklerseniz (ör. `…/izcitest/#/?tur=1`) simülasyon örnek bir İl Sağlık Müdürlüğü rolüyle açılır ve rehberli tur kendiliğinden oynar.

## Neler var?

| Bölüm | İçerik |
|---|---|
| Giriş | Kullanıcı adı / parola yerine **rol seçimi**: Hastane Sürveyans Birimi, İlçe SM / TSM, İl SM, Bakanlık (HSGM). Rol, görülen kapsamı ve yapılabilen işlemleri belirler. |
| Bildirimler | Form 014 bildirim listesi (süzme, sıralama, dışa aktarma), bildirim detayı, **teyit**, hatalı tanı kodu işaretleme, **vaka tipi güncelleme** (yeni paket / "200 – Veri Paketi Silme Paketi" benzetimi), olası mükerrer uyarısı, manuel bildirim |
| İnceleme formları | Hastalığa özgü **vaka inceleme formu**, **temaslı takibi** (izlem süresi hesabı), **saha inceleme (filyasyon)**, işlem geçmişi |
| Erken uyarı | Sendromik sürveyans panelleri ("Hızlı Sinyal Takip"), **C1–C4 sinyal listesi**, sinyal vakalarının dağılımı, **sinyal değerlendirme formu** ve eğitim geri bildirimi, ayarlanabilir eşikler |
| Harita | İl düzeyi tematik harita (sayı, hız, sinyal) ve şematik mahalle nokta haritası |
| Raporlar | **Sürükle-bırak dinamik rapor (pivot)**: satır / sütun / süzgeç alanları, ısı renklendirme, toplamlar, Excel (CSV) aktarımı, hazır şablonlar · hazır raporlar (kişi – yer – zaman) · performans göstergeleri |
| Tanımlar | Yönetmelik Ek-1'deki 81 hastalık ve Ek-3 standart vaka tanımlarının resmî metni |
| Eğitim | Altı senaryo (kızamık kümesi, meningokok temaslı yönetimi, mükerrer bildirim ve vaka tipi güncelleme, veri kalitesi, Hepatit A kümesi, C4 sinyali) ve adımları kendiliğinden işaretleyen **görev paneli**, "sık yapılan hatalar", **rehberli tur** |

| | |
|---|---|
| ![Dinamik rapor](docs/ekran/pivot.png) | ![Sinyal detayı](docs/ekran/sinyal.png) |
| ![Bildirim detayı](docs/ekran/vaka.png) | ![Eğitim senaryoları](docs/ekran/egitim.png) |

## Kaynaklar

| Kaynak | Yararlanılan yer |
|---|---|
| [Bulaşıcı Hastalıklar Sürveyans ve Kontrol Esasları Yönetmeliği ve ekleri](https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=11347&MevzuatTur=7&MevzuatTertip=5) | Ek-1 hastalık listesi, Ek-3 vaka tanımı metinleri, erken uyarı düzeyleri |
| [Yüksekkaya E. "Bildirimi Zorunlu Bulaşıcı Hastalıklar – Bildirim Sürecinde Yapılan Sık Hatalar ve Hukuki Sorunlar", HSGM, Klimik 2026](https://www.klimik.org.tr/wp-content/uploads/2026/06/ESRA-YUKSEKKAYA-KLIMIK-2026-ESRA-YUKSEKKAYA.pdf) | İZCİ tanımı, vaka / temaslı inceleme formu olan hastalıklar, form ve dinamik rapor görüntüleri, teyit ve vaka tipi güncelleme kuralları, sık yapılan hatalar |
| [ECDC – Country visit to Türkiye to assess communicable disease surveillance (2025)](https://www.ecdc.europa.eu/sites/default/files/documents/ECDC-country-visit-to-Turkiye-surveillance.pdf) | Veri akışı (AHBS / HBYS → e-Nabız → İZCİ), Form 014, 6 saatlik zamanlılık ölçütü, tekilleştirme, mantıksal hata örneği, sendromik verinin kimliksiz olması |
| [İl sağlık müdürlüklerinin İZCİ eğitim duyuruları (ör. Giresun İSM)](https://giresunism.saglik.gov.tr/TR-314992/bulasici-hastalik-surveyans-ve-erken-uyari-sistemi-izci-egitimleri-gerceklesti.html) | "Hızlı Sinyal Takip Sistemi", "C4 Sinyal Vakaları" başlıkları |
| [İZCİ'nin tanıtımına ilişkin basın haberleri](https://www.memurlar.net/haber/849647/salgin-viruse-izci-takibi.html) | İl panelleri ve sinyal işaretli zaman serisi görünümü |
| [Hutwagner L ve ark. The bioterrorism preparedness and response Early Aberration Reporting System (EARS). J Urban Health 2003;80(2 Suppl 1):i89–96](https://doi.org/10.1007/pl00022319) (PubMed) | C1, C2, C3 algoritmaları |

## Varsayımlar ve sınırlılıklar

Gerçek İZCİ ekranları yalnızca yetkili kullanıcılara açık olduğundan arayüz birebir kopya değil, kamuya açık görsel ve anlatımlardan yapılmış bir **yeniden kurgudur**. Uygulamadaki *Hakkında ve Kaynaklar* sayfası her bölümün dayanağını tek tek listeler. Başlıcaları:

- **C1–C3** sinyalleri CDC EARS yöntemiyle hesaplanır; İZCİ'nin gerçek algoritması kamuya açık değildir.
- **C4** sinyalinin resmî tanımı bulunamamıştır. Simülasyonda "ardışık günlerde C3" olarak **varsayılmıştır**; eşikler *Sinyal Ayarları* ekranından değiştirilebilir (`assets/js/sinyal.js`).
- Teyit gerektiren hastalık işaretleri, sendrom – ICD-10 eşlemeleri, temaslı / saha / sinyal değerlendirme formlarının alanları ve performans eşikleri simülasyon varsayımıdır.
- Vaka sayıları, mevsimsellik, ilçe nüfus payları ve mahalle noktaları şematiktir; **epidemiyolojik çıkarım için kullanılamaz**.
- Kullanıcı girişi, yetkilendirme ve dış sistem bütünleşmeleri (e-Nabız, HBYS, laboratuvar) benzetilmez.

Elinizde gerçek ekran görüntüsü, kullanım kılavuzu ya da C4'ün resmî tanımı varsa simülasyon buna göre güncellenebilir.

## Gizlilik

Yaptığınız işlemler yalnızca tarayıcınızın yerel deposunda (`localStorage`, anahtar `izci-sim.v1`) tutulur; hiçbir sunucuya veri gönderilmez. Giriş ekranındaki "Simülasyon verisini sıfırla" düğmesi bu kaydı siler. Lütfen sisteme gerçek kişisel veri girmeyiniz.

## Yapı

```
index.html                 tek sayfa; kalıcı "eğitim simülasyonu" şeridi
assets/css/app.css         arayüz stilleri
assets/js/app.js           giriş (rol seçimi), menü, yönlendirme
assets/js/veri.js          hastalık kataloğu, kurgusal veri üreteci, senaryo vakaları, durum yönetimi
assets/js/sinyal.js        sendromik seriler ve C1–C4 hesabı
assets/js/formlar.js       vaka / temaslı / saha form şemaları
assets/js/sayfalar/        ekranlar (ana sayfa, bildirimler, vaka, erken uyarı, harita, raporlar, tanımlar, eğitim)
assets/js/tur.js           rehberli tur
assets/data/geo.js         il sınırları ve ilçe listesi
assets/data/ek3.js         Yönetmelik Ek-1 / Ek-3 metinleri
```

Kütüphane bağımlılığı yoktur; grafikler ve harita elle yazılmış SVG'dir.

## Üçüncü taraf veriler

- İl sınırı çizimleri: [`turkey-map-react`](https://github.com/erdigokce/turkey-map-react) 2.4.10 (MIT)
- İl – ilçe listesi: [`turkey-neighbourhoods`](https://github.com/muratgozel/turkey-neighbourhoods) 4.0.3 (MIT)
- Yönetmelik ek metinleri: mevzuat.gov.tr (resmî mevzuat metni)
