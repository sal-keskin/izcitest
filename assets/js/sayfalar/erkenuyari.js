// Erken Uyarı: Hızlı Sinyal Takip panelleri, C1–C4 sinyal listesi, sinyal değerlendirme ve ayarlar.
import { $, esc, sayi, fmtTarih, fmtTarihSaat, isoGun, GUNLER, cizgiGrafik, kivilcim, yatayCubuk, indir, csvYap, bildir, degisti, trKarsilastir, RENK } from '../util.js';
import { durum, ILLER, IL, ilAd, ilceler, bugun, KURUM_TIPI, yasGrubu, YAS_GRUPLARI, simdi, ROL_AD } from '../veri.js';
import { SENDROMLAR, S, DUZEYLER, noktalar, analiz, aktifSinyaller, sinyalBul, sinyalBasvurulari, rolBirimleri, birimAd, SINYAL_DURUM, sinyalDegerKaydet, ayar, ayarKaydet, VARSAYILAN_AYAR, gunMs, GUN_SAYISI } from '../sinyal.js';
import { sayfaBas, sinyalRozet, zincir } from '../ortak.js';

const duzeyNo = (c) => (c ? DUZEYLER.indexOf(c) + 1 : 0);
const hastaneNotu = '<div class="uyari-kutu bilgi"><span class="ik">ℹ️</span><div>Hastane sürveyans birimi rolünde erken uyarı ekranları, kurumun bulunduğu ilçe için <b>yalnızca izleme</b> amaçlı gösterilir; sinyal değerlendirmesi ilçe / il sağlık müdürlüğünce yapılır.</div></div>';

function sendromSecici(secili) {
  return `<label>Sendrom<select name="s">${SENDROMLAR.map((s) => `<option value="${s.k}" ${s.k === secili ? 'selected' : ''}>${esc(s.ad)}</option>`).join('')}</select></label>`;
}

/* ------------------------------------------------------------------ */
/* Hızlı Sinyal Takip                                                   */
/* ------------------------------------------------------------------ */
export function takip(kok, _p, sorgu) {
  const rol = durum.rol;
  const sk = S[sorgu.s] ? sorgu.s : 'abe';
  const ilSec = rol.tip === 'bakanlik' ? sorgu.il || '' : rol.il;
  const yalniz = sorgu.yalniz === '1';
  const sirala = sorgu.sirala || 'duzey';
  let birimler;
  if (rol.tip === 'bakanlik') birimler = ilSec ? [{ il: ilSec, ilce: '*' }, ...ilceler(ilSec).map((x) => ({ il: ilSec, ilce: x.ad }))] : ILLER.map((i) => ({ il: i.k, ilce: '*' }));
  else birimler = rolBirimleri();

  let paneller = birimler.map((b) => {
    const nk = noktalar(b.il, b.ilce, sk, 30);
    const son7 = nk.slice(-7);
    const enYuksek = son7.reduce((m, p) => (duzeyNo(p.sinyal) > duzeyNo(m) ? p.sinyal : m), null);
    const aktif = aktifSinyaller([b], { sendromlar: [sk] })[0];
    return { b, nk, enYuksek, aktif, bugunku: nk[nk.length - 1] };
  });
  if (yalniz) paneller = paneller.filter((p) => p.enYuksek);
  if (sirala === 'duzey') paneller.sort((a, b) => duzeyNo(b.enYuksek) - duzeyNo(a.enYuksek) || (b.b.ilce === '*') - (a.b.ilce === '*') || trKarsilastir(birimAd(a.b), birimAd(b.b)));
  else paneller.sort((a, b) => (b.b.ilce === '*') - (a.b.ilce === '*') || trKarsilastir(birimAd(a.b), birimAd(b.b)));

  const q = (ek) => { const p = new URLSearchParams({ s: sk, ...(ilSec && rol.tip === 'bakanlik' ? { il: ilSec } : {}), ...(yalniz ? { yalniz: '1' } : {}), sirala, ...ek }); for (const [k, v] of [...p]) if (v === '') p.delete(k); return '#/sinyal?' + p; };
  const say = (c) => paneller.filter((p) => p.enYuksek === c).length;

  kok.innerHTML = `
    ${sayfaBas('Hızlı Sinyal Takip', `Sendromik sürveyans: sağlık kuruluşlarına <b>${esc(S[sk].ad)}</b> ile ilişkili tanı kodlarıyla yapılan günlük başvurular (son 30 gün). Veriler kimliksizdir.`,
      '<a class="dugme" href="#/sinyal-listesi">⚑ Sinyal Listesi</a><a class="dugme" href="#/sinyal-ayar">⚙ Ayarlar</a>')}
    <div class="yigin">
      ${rol.tip === 'hastane' ? hastaneNotu : ''}
      <form class="kart" id="takipForm"><div class="kart-govde"><div class="suzgec">
        ${sendromSecici(sk)}
        ${rol.tip === 'bakanlik' ? `<label>Birim düzeyi<select name="il"><option value="">Tüm iller (81 il paneli)</option>${ILLER.map((i) => `<option value="${i.k}" ${i.k === ilSec ? 'selected' : ''}>${esc(i.ad)} ilçeleri</option>`).join('')}</select></label>` : ''}
        <label>Göster<select name="yalniz"><option value="">Tüm birimler</option><option value="1" ${yalniz ? 'selected' : ''}>Yalnız son 7 günde sinyal verenler</option></select></label>
        <label>Sırala<select name="sirala"><option value="duzey" ${sirala === 'duzey' ? 'selected' : ''}>Sinyal düzeyine göre</option><option value="ad" ${sirala === 'ad' ? 'selected' : ''}>Ada göre</option></select></label>
        <div class="lejant" style="align-self:center;margin:0">${DUZEYLER.slice().reverse().map((c) => `<span>${sinyalRozet(c)} ${say(c)} birim</span>`).join('')}</div>
      </div></div></form>
      <div class="panel-izgara" id="paneller">
        ${paneller.map((p) => {
          const hedef = rol.tip === 'bakanlik' && !ilSec ? q({ il: p.b.il }) : `#/sinyal/${encodeURIComponent(p.aktif ? p.aktif.id : `${sk}|${p.b.il}|${p.b.ilce}|-`)}`;
          const ad = p.b.ilce === '*' ? `${IL[p.b.il].ad}${rol.tip === 'bakanlik' && !ilSec ? '' : ' (il geneli)'}` : p.b.ilce;
          return `<a class="sinyal-panel d-${p.enYuksek || 'yok'}" href="${hedef}" aria-label="${esc(ad)}: ${p.enYuksek ? p.enYuksek + ' sinyali' : 'sinyal yok'}">
            <header><span>${esc(ad)}</span>${p.enYuksek ? `<span class="sag">${p.enYuksek}</span>` : ''}</header>
            <div class="govde">${kivilcim(p.nk)}<div class="alt"><span>Bugün: <b>${sayi(p.bugunku.deger)}</b></span><span>Beklenen: ${p.bugunku.d.beklenen == null ? '—' : sayi(p.bugunku.d.beklenen, 1)}</span></div></div></a>`;
        }).join('') || '<div class="kart"><div class="bos">Ölçütlere uyan birim yok.</div></div>'}
      </div>
      <p class="kucuk-metin metin-ikincil">Panel başlığının rengi, birimin son 7 gündeki en yüksek sinyal düzeyini gösterir. Grafikteki noktalar sinyal günleridir (C2: turuncu, C3: kırmızı, C4: koyu kırmızı). Bir panele tıklayarak ayrıntıya gidiniz.</p>
    </div>`;
  $('#takipForm', kok).addEventListener('change', (e) => { const f = e.currentTarget; const d = Object.fromEntries(new FormData(f)); const p = new URLSearchParams(d); for (const [k, v] of [...p]) if (!v) p.delete(k); location.hash = '#/sinyal?' + p; });
}

/* ------------------------------------------------------------------ */
/* Sinyal Listesi                                                       */
/* ------------------------------------------------------------------ */
export function liste(kok, _p, sorgu) {
  const rol = durum.rol;
  const asgari = sorgu.duzey || 'C3';
  const sk = sorgu.s || '';
  const kapsam = rol.tip === 'bakanlik' ? (sorgu.kapsam || 'il') : '';
  const durumSuz = sorgu.durum || '';
  let birimler = rolBirimleri();
  if (rol.tip === 'bakanlik' && kapsam === 'ilce') birimler = ILLER.flatMap((i) => ilceler(i.k).map((x) => ({ il: i.k, ilce: x.ad })));
  let l = aktifSinyaller(birimler, { sendromlar: sk ? [sk] : undefined }).filter((s) => duzeyNo(s.duzey) >= duzeyNo(asgari));
  if (durumSuz === 'yeni') l = l.filter((s) => !s.deger);
  if (durumSuz === 'deger') l = l.filter((s) => s.deger);
  const say = Object.fromEntries(DUZEYLER.map((c) => [c, 0]));
  aktifSinyaller(birimler, { sendromlar: sk ? [sk] : undefined }).forEach((s) => { say[s.duzey]++; });

  kok.innerHTML = `
    ${sayfaBas('Sinyal Listesi (C1–C4)', 'Son 7 gün içinde sinyal üreten birim–sendrom çiftleri. Her satır bir sinyal epizodudur; düzey, epizodun son 7 gündeki en yüksek düzeyidir.',
      `<button class="dugme mavi" id="excelBtn">⬇ Excel'e Aktar</button><a class="dugme" href="#/sinyal">▦ Hızlı Sinyal Takip</a>`)}
    <div class="yigin">
      ${rol.tip === 'hastane' ? hastaneNotu : ''}
      <div class="gostergeler">${DUZEYLER.slice().reverse().map((c) => `<a class="gosterge ${c === 'C4' || c === 'C3' ? 'kritik' : 'uyari'}" href="#/sinyal-listesi?duzey=${c}${sk ? '&s=' + sk : ''}${kapsam ? '&kapsam=' + kapsam : ''}"><div class="ad">${c === 'C4' ? 'C4 Sinyal Vakaları' : c + ' sinyali'}</div><div class="deger">${sayi(say[c])}</div><div class="alt">${{ C1: '7 günlük tabana göre artış', C2: '2 gün gecikmeli tabana göre artış', C3: '3 günlük birikimli artış', C4: 'Art arda süren C3 (sim. varsayımı)' }[c]}</div></a>`).join('')}</div>
      <form class="kart" id="sForm"><div class="kart-govde"><div class="suzgec">
        <label>Sendrom<select name="s"><option value="">Tümü</option>${SENDROMLAR.map((s) => `<option value="${s.k}" ${s.k === sk ? 'selected' : ''}>${esc(s.ad)}</option>`).join('')}</select></label>
        <label>En düşük düzey<select name="duzey">${DUZEYLER.map((c) => `<option ${c === asgari ? 'selected' : ''} value="${c}">${c}${c === 'C4' ? '' : ' ve üzeri'}</option>`).join('')}</select></label>
        <label>Değerlendirme<select name="durum"><option value="">Tümü</option><option value="yeni" ${durumSuz === 'yeni' ? 'selected' : ''}>Değerlendirilmemiş</option><option value="deger" ${durumSuz === 'deger' ? 'selected' : ''}>Değerlendirilmiş</option></select></label>
        ${rol.tip === 'bakanlik' ? `<label>Birim düzeyi<select name="kapsam"><option value="il" ${kapsam === 'il' ? 'selected' : ''}>İl toplamları</option><option value="ilce" ${kapsam === 'ilce' ? 'selected' : ''}>İlçeler (973 ilçe)</option></select></label>` : ''}
      </div></div></form>
      <section class="kart"><div class="kart-govde sifir tablo-kap"><table class="tablo" id="sinyalTablo"><thead><tr><th>Düzey</th><th>Birim</th><th>Sendrom</th><th>İlk sinyal</th><th>Son sinyal</th><th class="sayi">Gözlenen</th><th class="sayi">Beklenen</th><th class="sayi">C1</th><th class="sayi">C2</th><th class="sayi">C3</th><th>Son 7 gün</th><th>Durum</th><th></th></tr></thead><tbody>
        ${l.slice(0, 300).map((s) => `<tr><td>${sinyalRozet(s.duzey)}</td><td>${esc(birimAd(s))}</td><td>${esc(S[s.s].ad)}</td><td class="dar">${fmtTarih(s.ilkMs)}</td><td class="dar">${fmtTarih(s.sonMs)}</td><td class="sayi">${sayi(s.gozlenen)}</td><td class="sayi">${sayi(s.beklenen, 1)}</td><td class="sayi">${sayi(s.c1, 1)}</td><td class="sayi">${sayi(s.c2, 1)}</td><td class="sayi">${s.c3 == null ? '—' : sayi(s.c3, 1)}</td><td>${zincir(s.zincir)}</td><td class="dar">${s.deger ? `<span class="rozet ${s.deger.karar === 'salgin' ? 'kirmizi' : 'gri'}">${esc(SINYAL_DURUM[s.deger.karar])}</span>` : '<span class="rozet sari">Yeni</span>'}</td><td class="dar"><a class="dugme kucuk mavi" href="#/sinyal/${encodeURIComponent(s.id)}">${s.deger ? 'Görüntüle' : 'Değerlendir'}</a></td></tr>`).join('') || '<tr><td colspan="13" class="bos">Ölçütlere uyan sinyal yok.</td></tr>'}
      </tbody></table></div><div class="tablo-alt"><span>${sayi(l.length)} sinyal${l.length > 300 ? ' (ilk 300 gösteriliyor)' : ''}</span></div></section>
    </div>`;
  $('#sForm', kok).addEventListener('change', (e) => { const p = new URLSearchParams(new FormData(e.currentTarget)); for (const [k, v] of [...p]) if (!v) p.delete(k); location.hash = '#/sinyal-listesi?' + p; });
  $('#excelBtn', kok).addEventListener('click', () => {
    const r = [['Düzey', 'İl', 'İlçe', 'Sendrom', 'İlk sinyal', 'Son sinyal', 'Gözlenen', 'Beklenen', 'C1', 'C2', 'C3', 'Durum']];
    for (const s of l) r.push([s.duzey, ilAd(s.il), s.ilce === '*' ? '(il geneli)' : s.ilce, S[s.s].ad, fmtTarih(s.ilkMs), fmtTarih(s.sonMs), s.gozlenen, sayi(s.beklenen, 1), sayi(s.c1, 2), sayi(s.c2, 2), s.c3 == null ? '' : sayi(s.c3, 2), s.deger ? SINYAL_DURUM[s.deger.karar] : 'Yeni']);
    indir(`izci-sim_sinyal-listesi_${isoGun(bugun())}.csv`, csvYap(r));
  });
}

/* ------------------------------------------------------------------ */
/* Sinyal ayrıntısı ve değerlendirme                                    */
/* ------------------------------------------------------------------ */
const GERCEK = {
  kume: { ad: 'yer–zaman kümelenmesi gösteren gerçek artış (ortak kaynak şüphesi)', dogru: ['salgin'], kabul: ['izlem'] },
  yaygin: { ad: 'ilçe geneline yayılmış gerçek artış (mevsimsel / toplumsal dolaşım)', dogru: ['izlem', 'salgin'], kabul: [] },
  kodlama: { ad: 'veri / kodlama kaynaklı yapay artış (tek kurumda K52 vb. kodun yoğun kullanımı)', dogru: ['yapay'], kabul: ['izlem'] },
  rastlanti: { ad: 'rastlantısal dalgalanma (arkasında kurgulanmış bir olay yok)', dogru: ['kapali', 'izlem'], kabul: ['yapay'] },
};

export function detay(kok, [hamId]) {
  const id = decodeURIComponent(hamId);
  const [sk, il, ilce] = id.split('|');
  if (!S[sk] || !IL[il]) { kok.innerHTML = '<div class="kart"><div class="bos">Sinyal bulunamadı. <a href="#/sinyal-listesi">Listeye dön</a></div></div>'; return; }
  const rol = durum.rol;
  if (rol.tip !== 'bakanlik' && rol.il !== il) { kok.innerHTML = '<div class="kart"><div class="bos">Bu birim rolünüzün kapsamı dışında.</div></div>'; return; }
  const sig = id.endsWith('|-') ? null : sinyalBul(id);
  const b = { il, ilce };
  const nk = noktalar(il, ilce, sk, 45);
  const an = analiz(il, ilce, sk);
  const son14 = an.slice(-14).map((d, j) => ({ d, ms: gunMs(GUN_SAYISI - 14 + j) })).reverse();
  const degerYetki = rol.tip === 'il' || rol.tip === 'ilce' || rol.tip === 'bakanlik';
  const a = ayar();

  let basvuruHtml = '', bv = null;
  if (sig) {
    bv = sinyalBasvurulari(sig, 3);
    const say = (fn) => { const m = new Map(); for (const r of bv.satirlar) { const k = fn(r); m.set(k, (m.get(k) || 0) + 1); } return [...m.entries()].sort((x, y) => y[1] - x[1]); };
    const yg = say((r) => yasGrubu(r.yas)); const ygM = new Map(yg);
    basvuruHtml = `
      <section class="kart" id="sinyalVakalar"><header><h2>${sig.duzey === 'C4' ? 'C4 sinyal vakaları' : 'Sinyal vakaları'} – sinyale konu başvurular (son 3 gün · ${sayi(bv.satirlar.length)} başvuru)</h2><div class="sag"><button class="dugme kucuk mavi" id="bvExcel">⬇ Excel'e Aktar</button></div></header>
        <div class="kart-govde yigin">
          <p class="metin-ikincil kucuk-metin">Sinyalin gerçek bir artışı mı yoksa veri / kodlama kaynaklı bir durumu mu gösterdiğine karar vermek için başvuruların <b>tanı kodu, kurum, mahalle ve yaş</b> dağılımını inceleyiniz. Sendromik sürveyans verisi kimliksizdir.</p>
          <div class="izgara k2">
            <div><h4 class="birak-etiket">ICD-10 tanı kodu</h4>${yatayCubuk(say((r) => `${r.icd} – ${r.icdAd}`).map(([ad, deger]) => ({ ad, deger })))}</div>
            <div><h4 class="birak-etiket">Başvurulan kurum</h4>${yatayCubuk(say((r) => r.kurum).slice(0, 7).map(([ad, deger]) => ({ ad, deger })), { renk: RENK.seri[1] })}</div>
            <div><h4 class="birak-etiket">Mahalle (ilk 8)</h4>${yatayCubuk(say((r) => r.mahalle).slice(0, 8).map(([ad, deger]) => ({ ad, deger })), { renk: RENK.seri[2] })}</div>
            <div><h4 class="birak-etiket">Yaş grubu</h4>${yatayCubuk(YAS_GRUPLARI.map((g) => ({ ad: g, deger: ygM.get(g) || 0 })), { renk: RENK.seri[6] })}</div>
          </div>
          <details><summary>Başvuru satır listesi (${sayi(bv.satirlar.length)})</summary>
            <div class="tablo-kap" style="max-height:340px;overflow:auto;margin-top:8px"><table class="tablo"><thead><tr><th>Başvuru zamanı</th><th>Kurum</th><th>Mahalle</th><th>ICD-10</th><th>Yaş</th><th>Cinsiyet</th><th>Yatış</th></tr></thead><tbody>
            ${bv.satirlar.slice(0, 400).map((r) => `<tr><td class="dar">${fmtTarihSaat(r.ms)}</td><td>${esc(r.kurum)}</td><td>${esc(r.mahalle)}</td><td>${esc(r.icd)}</td><td>${r.yas}</td><td>${r.cins === 'E' ? 'Erkek' : 'Kadın'}</td><td>${r.yatis}</td></tr>`).join('')}
            </tbody></table></div></details>
        </div></section>`;
  }

  const dg = sig?.deger;
  const degerHtml = !sig ? '' : `
    <section class="kart" id="degerKart"><header><h2>Sinyal değerlendirme formu</h2>${dg ? `<div class="sag"><span class="rozet gri">${esc(SINYAL_DURUM[dg.karar])} · ${fmtTarihSaat(dg.z)} · ${esc(dg.kim)}</span></div>` : ''}</header>
      <div class="kart-govde">
        ${degerYetki ? '' : hastaneNotu + '<br>'}
        <form id="degerForm" class="izci-form">
          <fieldset class="form-bolum" ${degerYetki ? '' : 'disabled'}><legend>1. Sinyalin doğrulanması</legend>
            <div class="alan alan-secim" role="group" aria-label="Artışın niteliği"><div class="alan-ad">Başvurulardaki artışın niteliği</div><div class="secenekler" style="flex-direction:column">
              ${[['gercek', 'Gerçek artış (klinik olarak uyumlu başvurular)'], ['kodlama', 'Veri / kodlama kaynaklı (ör. tek kurumda belirli ICD-10 kodunun yoğun kullanımı)'], ['mukerrer', 'Mükerrer kayıt / veri aktarım sorunu'], ['rastlanti', 'Rastlantısal dalgalanma (anlamlı kümelenme yok)']].map(([k, ad]) => `<label><input type="radio" name="nitelik" value="${k}" ${dg?.nitelik === k ? 'checked' : ''} required> ${ad}</label>`).join('')}</div></div>
            <div class="alan alan-secim" role="group"><div class="alan-ad">Başvuruların yoğunlaştığı kurum(lar) arandı mı?</div><div class="secenekler">${['Evet', 'Hayır'].map((x) => `<label><input type="radio" name="kurumArandi" value="${x}" ${dg?.kurumArandi === x ? 'checked' : ''}> ${x}</label>`).join('')}</div></div>
            <div class="alan alan-secim" role="group"><div class="alan-ad">Yer – zaman – kişi yönünden kümelenme var mı?</div><div class="secenekler">${['Evet', 'Hayır', 'Değerlendirilemedi'].map((x) => `<label><input type="radio" name="kume" value="${x}" ${dg?.kume === x ? 'checked' : ''}> ${x}</label>`).join('')}</div></div>
          </fieldset>
          <fieldset class="form-bolum" ${degerYetki ? '' : 'disabled'}><legend>2. Risk değerlendirmesi ve yapılan işlemler</legend>
            <div class="alan"><label class="alan-ad" for="dKaynak">Olası kaynak</label><select name="kaynak" id="dKaynak">${['Belirlenemedi', 'İçme-kullanma suyu', 'Gıda / toplu yemek', 'Kişiden kişiye bulaş', 'Kaynak şüphesi yok'].map((x) => `<option ${dg?.kaynak === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
            <div class="alan alan-secim" role="group"><div class="alan-ad">Yapılan işlemler</div><div class="secenekler" style="flex-direction:column">${['Başvuru (vaka) listesi incelendi', 'Saha ekibi görevlendirildi', 'Klinik numune alındı', 'Su numunesi alındı / bakiye klor ölçüldü', 'İlgili kurumlar (belediye, tarım, okul vb.) bilgilendirildi', 'Üst birime bilgi verildi'].map((x) => `<label><input type="checkbox" name="islem" value="${x}" ${dg?.islem?.includes(x) ? 'checked' : ''}> ${x}</label>`).join('')}</div></div>
            <div class="alan alan-secim" role="group"><div class="alan-ad">Erken uyarı düzeyi (Yönetmelik md. 21–23)</div><div class="secenekler" style="flex-direction:column">
              ${[['0', 'Düzey 0 – halk sağlığı riski taşıyan olay yok'], ['1', 'Düzey 1 – olayın görülme olasılığı var; bilgi paylaşımı'], ['2', 'Düzey 2 – potansiyel tehdit (kanıta dayalı yüksek risk)'], ['3', 'Düzey 3 – kesin tehdit (ani gelişen halk sağlığı tehdidi)']].map(([k, ad]) => `<label><input type="radio" name="euDuzey" value="${k}" ${dg?.euDuzey === k ? 'checked' : ''} required> ${ad}</label>`).join('')}</div></div>
          </fieldset>
          <fieldset class="form-bolum" ${degerYetki ? '' : 'disabled'}><legend>3. Karar</legend>
            <div class="alan"><label class="alan-ad" for="dKarar">Sinyalin sonucu</label><select name="karar" id="dKarar" required><option value="">Seçiniz…</option>${Object.entries(SINYAL_DURUM).filter(([k]) => k !== 'yeni' && k !== 'inceleniyor').map(([k, ad]) => `<option value="${k}" ${dg?.karar === k ? 'selected' : ''}>${ad}</option>`).join('')}</select></div>
            <div class="alan"><label class="alan-ad" for="dNot">Açıklama</label><textarea name="not" id="dNot" rows="3">${esc(dg?.not || '')}</textarea></div>
            <div class="form-eylem"><button class="dugme birincil" type="submit">Değerlendirmeyi kaydet</button></div>
          </fieldset>
        </form>
        <div id="geriBildirim"></div>
      </div></section>`;

  kok.innerHTML = `
    <div class="ekmek"><a href="#/sinyal-listesi">Sinyal Listesi</a> › <a href="#/sinyal?s=${sk}">Hızlı Sinyal Takip</a> › ${esc(birimAd(b))}</div>
    ${sayfaBas(`${birimAd(b)} · ${S[sk].ad}`, sig ? `${sinyalRozet(sig.duzey)} İlk sinyal ${fmtTarih(sig.ilkMs)} · son sinyal ${fmtTarih(sig.sonMs)} · son 7 gün ${zincir(sig.zincir)}` : 'Bu birimde son 14 günde sinyal epizodu yok; seri izleme amaçlı gösterilmektedir.')}
    <div class="yigin">
      <section class="kart"><header><h2>Günlük başvuru sayısı ve C2 eşiği (son 45 gün)</h2></header>
        <div class="kart-govde">${cizgiGrafik({ noktalar: nk, yBaslik: 'Başvuru sayısı', seriAd: 'Gözlenen başvuru', esikAd: `C2 eşiği (taban ort. + ${a.esikC2}·ss)`, xAdim: 5 })}
        <p class="kucuk-metin metin-ikincil">İzlenen tanı kodları: ${S[sk].icd.map((x) => `<b>${x[0]}</b> ${esc(x[1])}`).join(' · ')}</p></div></section>
      <section class="kart"><header><h2>Son 14 gün – sinyal istatistikleri</h2></header>
        <div class="kart-govde sifir tablo-kap"><table class="tablo"><thead><tr><th>Tarih</th><th class="sayi">Gözlenen</th><th class="sayi">Beklenen (C2 tabanı)</th><th class="sayi">C1</th><th class="sayi">C2</th><th class="sayi">C3</th><th>Üretilen sinyaller</th><th>Düzey</th></tr></thead><tbody>
        ${son14.map(({ d, ms }) => `<tr><td class="dar">${fmtTarih(ms)} ${GUNLER[new Date(ms).getDay()]}</td><td class="sayi">${sayi(d.x)}</td><td class="sayi">${d.beklenen == null ? '—' : sayi(d.beklenen, 1)}</td><td class="sayi">${d.c1 == null ? '—' : sayi(d.c1, 2)}</td><td class="sayi">${d.c2 == null ? '—' : sayi(d.c2, 2)}</td><td class="sayi">${d.c3 == null ? '—' : sayi(d.c3, 2)}</td><td>${d.bayrak.map((c) => sinyalRozet(c)).join(' ') || '<span class="metin-ikincil">—</span>'}</td><td>${sinyalRozet(d.duzey)}</td></tr>`).join('')}
        </tbody></table></div>
        <div class="tablo-alt"><span>Eşikler: C1 ≥ ${a.esikC1} · C2 ≥ ${a.esikC2} · C3 ≥ ${a.esikC3} · C4 = art arda ${a.c4Ardisik} gün C3 · asgari ${a.asgariVaka} başvuru. <a href="#/sinyal-ayar">Hesaplama ayrıntıları</a></span></div></section>
      ${basvuruHtml}
      ${degerHtml}
    </div>`;

  $('#bvExcel', kok)?.addEventListener('click', () => {
    const r = [['Başvuru zamanı', 'İlçe', 'Kurum', 'Kurum tipi', 'Mahalle', 'ICD-10', 'Tanı', 'Yaş', 'Cinsiyet', 'Yatış']];
    for (const s of bv.satirlar) r.push([fmtTarihSaat(s.ms), s.ilce, s.kurum, KURUM_TIPI[s.kurumTip], s.mahalle, s.icd, s.icdAd, s.yas, s.cins === 'E' ? 'Erkek' : 'Kadın', s.yatis]);
    indir(`izci-sim_sinyal-vakalari_${il}_${sk}.csv`, csvYap(r));
  });

  const geri = () => {
    if (!sig?.deger || !bv) return;
    const g = GERCEK[bv.tur];
    const k = sig.deger.karar;
    const sonuc = g.dogru.includes(k) ? ['tamam', '✔', 'Kararınız kurguyla uyumlu.'] : g.kabul.includes(k) ? ['dikkat', '≈', 'Kararınız kabul edilebilir, ancak daha uygun bir seçenek vardı.'] : ['hata', '✖', 'Kararınız kurguyla uyumlu değil; başvuru dağılımlarını yeniden inceleyiniz.'];
    $('#geriBildirim', kok).innerHTML = `<br><div class="uyari-kutu ${sonuc[0]}"><span class="ik">${sonuc[1]}</span><div><b>Eğitim geri bildirimi:</b> Bu sinyal simülasyonda <b>${g.ad}</b> olarak kurgulanmıştı. ${sonuc[2]}<br><span class="kucuk-metin">Beklenen karar: ${g.dogru.map((x) => SINYAL_DURUM[x]).join(' veya ')}. (Geri bildirim yalnızca simülasyonda vardır; gerçek sistemde doğru yanıtı saha incelemesi verir.)</span></div></div>`;
  };
  geri();
  $('#degerForm', kok)?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const d = Object.fromEntries(fd); d.islem = fd.getAll('islem');
    if (d.karar === 'salgin' && d.euDuzey === '0') { bildir('Salgın incelemesi başlatılan bir olayda erken uyarı düzeyi 0 olamaz.', 'hata'); return; }
    if (!d.islem.includes('Başvuru (vaka) listesi incelendi')) { bildir('Karar vermeden önce başvuru (vaka) listesini inceleyip ilgili kutuyu işaretleyiniz.', 'hata'); return; }
    d.z = simdi(); d.kim = `${rol.ad} (${ROL_AD[rol.tip]})`;
    sinyalDegerKaydet(sig.id, d);
    bildir('Sinyal değerlendirmesi kaydedildi.', 'basari');
    degisti();
    detay(kok, [hamId]);
    $('#geriBildirim', kok)?.scrollIntoView({ block: 'center' });
  });
}

/* ------------------------------------------------------------------ */
/* Sinyal ayarları ve yöntem                                            */
/* ------------------------------------------------------------------ */
export function ayarlar(kok) {
  const a = ayar();
  const sayiAlan = (k, ad, ek) => `<label>${ad}<input type="number" name="${k}" value="${a[k]}" ${ek}></label>`;
  kok.innerHTML = `
    ${sayfaBas('Sinyal Ayarları ve Yöntem', 'Sendromik sürveyans sinyallerinin simülasyonda nasıl hesaplandığı. Eğitici, eşikleri değiştirerek duyarlılık – özgüllük dengesini gösterebilir.')}
    <div class="yigin">
      <div class="uyari-kutu dikkat"><span class="ik">⚠️</span><div><b>Sınırlılık:</b> Gerçek İZCİ sistemindeki sinyal algoritmalarının ayrıntısı kamuya açık değildir. Sağlık Bakanlığı sunum ve eğitim duyurularında <b>C2, C3 ve C4 sinyallerinden</b> söz edilmektedir. Bu simülasyonda C1–C3 için ABD CDC'nin yayımlanmış <b>EARS</b> (Early Aberration Reporting System) tanımları kullanılmıştır. <b>C4 için resmî bir tanım bulunamamıştır</b>; "art arda süren C3" kuralı bir <b>simülasyon varsayımıdır</b>.</div></div>
      <section class="kart"><header><h2>Hesaplama</h2></header><div class="kart-govde tablo-kap">
        <table class="tablo"><thead><tr><th>Sinyal</th><th>Taban dönemi</th><th>İstatistik</th><th>Sinyal koşulu</th><th>Kaynak</th></tr></thead><tbody>
          <tr><td>${sinyalRozet('C1')}</td><td>Önceki 7 gün (t−7 … t−1)</td><td>(x<sub>t</sub> − ortalama) / standart sapma</td><td>≥ ${a.esikC1}</td><td>CDC EARS</td></tr>
          <tr><td>${sinyalRozet('C2')}</td><td>2 gün gecikmeli 7 gün (t−9 … t−3)</td><td>(x<sub>t</sub> − ortalama) / standart sapma</td><td>≥ ${a.esikC2}</td><td>CDC EARS</td></tr>
          <tr><td>${sinyalRozet('C3')}</td><td>C2 ile aynı</td><td>Son 3 günün max(0, C2 − 1) değerlerinin toplamı</td><td>≥ ${a.esikC3}</td><td>CDC EARS</td></tr>
          <tr><td>${sinyalRozet('C4')}</td><td>—</td><td>C3 sinyalinin art arda sürdüğü gün sayısı</td><td>≥ ${a.c4Ardisik} gün</td><td><span class="rozet sari">Simülasyon varsayımı</span></td></tr>
        </tbody></table>
        <p class="kucuk-metin metin-ikincil" style="margin-top:10px">Günlük başvuru sayısı asgari vaka sayısının altındaysa sinyal üretilmez. Standart sapma, taban değerinin altına düşerse taban değer kullanılır (küçük sayılarda aşırı duyarlılığı önlemek için). C2'deki 2 günlük gecikme, yavaş başlayan artışların taban dönemini "kirletmesini" azaltır; C3 birkaç güne yayılan artışları yakalar.</p>
      </div></section>
      <form class="kart" id="ayarForm"><header><h2>Eşik değerleri</h2></header><div class="kart-govde yigin">
        <div class="suzgec">
          ${sayiAlan('esikC1', 'C1 eşiği (ss)', 'min="1" max="6" step="0.5"')}
          ${sayiAlan('esikC2', 'C2 eşiği (ss)', 'min="1" max="6" step="0.5"')}
          ${sayiAlan('esikC3', 'C3 eşiği', 'min="1" max="8" step="0.5"')}
          ${sayiAlan('c4Ardisik', 'C4: art arda C3 gün sayısı', 'min="2" max="7" step="1"')}
          ${sayiAlan('asgariVaka', 'Asgari günlük başvuru', 'min="1" max="50" step="1"')}
          ${sayiAlan('ssTaban', 'Standart sapma tabanı', 'min="0.1" max="5" step="0.1"')}
        </div>
        <div class="form-eylem"><button class="dugme birincil" type="submit">Kaydet ve yeniden hesapla</button><button class="dugme" type="button" id="varsayilan">Varsayılana dön</button></div>
      </div></form>
    </div>`;
  $('#ayarForm', kok).addEventListener('submit', (e) => { e.preventDefault(); const d = Object.fromEntries([...new FormData(e.target)].map(([k, v]) => [k, Number(v)])); ayarKaydet({ ...VARSAYILAN_AYAR, ...d }); bildir('Ayarlar kaydedildi; sinyaller yeniden hesaplandı.', 'basari'); degisti(); ayarlar(kok); });
  $('#varsayilan', kok).addEventListener('click', () => { ayarKaydet(null); bildir('Varsayılan eşiklere dönüldü.'); degisti(); ayarlar(kok); });
}
