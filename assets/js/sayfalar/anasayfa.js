// Ana Sayfa: özet göstergeler, haftalık epidemi eğrisi, son bildirimler, aktif sinyaller.
import { esc, GUN, sayi, cubukGrafik, yatayCubuk, RENK, epiHafta, haftaBasi, fmtTarih } from '../util.js';
import { durum, vakalar, bugun, H, gostergeler, kapsamAd, ROL_AD, ilAd } from '../veri.js';
import { aktifSinyaller, rolBirimleri, S, birimAd } from '../sinyal.js';
import { sayfaBas, vakaSatiri, VAKA_BASLIK, sinyalRozet, zincir, yuzde } from '../ortak.js';

export function ciz(kok) {
  const v = vakalar();
  const t = bugun();
  const son1 = v.filter((c) => c.bildirim >= t - GUN);
  const son7 = v.filter((c) => c.bildirim >= t - 6 * GUN);
  const son30 = v.filter((c) => c.bildirim >= t - 29 * GUN);
  const g30 = gostergeler(son30);
  const teyit = v.filter((c) => c.teyit === 'bekliyor');
  const inc = v.filter((c) => c.inceleme === 'bekliyor');
  const hastane = durum.rol.tip === 'hastane';
  const sinyaller = hastane ? [] : aktifSinyaller(rolBirimleri()).filter((s) => s.duzey === 'C3' || s.duzey === 'C4');
  const acikSinyal = sinyaller.filter((s) => !s.deger);

  // haftalık seri (son 26 hafta)
  const haftalar = [];
  const hb = haftaBasi(t);
  for (let i = 25; i >= 0; i--) haftalar.push(hb - i * 7 * GUN);
  const say = { K: haftalar.map(() => 0), O: haftalar.map(() => 0), S: haftalar.map(() => 0) };
  for (const c of v) {
    const i = Math.floor((haftaBasi(c.belirti) - haftalar[0]) / (7 * GUN));
    if (i >= 0 && i < haftalar.length) say[c.vakaTipi][i]++;
  }
  // hastalık dağılımı (son 30 gün)
  const hs = new Map();
  for (const c of son30) hs.set(c.h, (hs.get(c.h) || 0) + 1);
  const enCok = [...hs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, n]) => ({ ad: H[k].ad, deger: n }));

  const gecikme = teyit.filter((c) => t + GUN - c.bildirim > 2 * GUN).length;

  kok.innerHTML = `
    ${sayfaBas('Ana Sayfa', `${esc(ROL_AD[durum.rol.tip])} · <b>${esc(kapsamAd())}</b> kapsamındaki bildirimler`)}
    <div class="yigin">
      <div class="gostergeler" id="ozetKutular">
        <a class="gosterge ana" href="#/bildirimler?gun=1"><div class="ad">Son 24 saatte bildirim</div><div class="deger">${sayi(son1.length)}</div><div class="alt">Son 7 gün: ${sayi(son7.length)}</div></a>
        <a class="gosterge ${teyit.length ? 'uyari' : 'iyi'}" href="#/bildirimler?teyit=bekliyor"><div class="ad">Teyit bekleyen</div><div class="deger">${sayi(teyit.length)}</div><div class="alt">${gecikme ? `⚠ ${sayi(gecikme)} tanesi 48 saati aştı` : 'Geciken yok'}</div></a>
        <a class="gosterge ${inc.length ? 'uyari' : 'iyi'}" href="#/bildirimler?inceleme=bekliyor"><div class="ad">İnceleme bekleyen</div><div class="deger">${sayi(inc.length)}</div><div class="alt">Vaka / temaslı inceleme formu</div></a>
        ${hastane ? '' : `<a class="gosterge ${acikSinyal.length ? 'kritik' : 'iyi'}" href="#/sinyal-listesi"><div class="ad">Değerlendirilmemiş C3–C4 sinyal</div><div class="deger">${sayi(acikSinyal.length)}</div><div class="alt">Son 7 günde toplam ${sayi(sinyaller.length)} sinyal</div></a>`}
        <a class="gosterge" href="#/performans"><div class="ad">Zamanında bildirim (son 30 gün)</div><div class="deger">${yuzde(g30.zamaninda, g30.toplam)}</div><div class="alt">Tanıdan sonra ilk 6 saat içinde</div></a>
      </div>

      <div class="izgara k21">
        <section class="kart"><header><h2>Haftalık bildirimler – belirti başlangıç haftasına göre (son 26 hafta)</h2></header>
          <div class="kart-govde">${cubukGrafik({
            etiketler: haftalar.map((h) => `H${String(epiHafta(h).hafta).padStart(2, '0')}`),
            seriler: [{ ad: 'Kesin Vaka', renk: RENK.kesin, deger: say.K }, { ad: 'Olası Vaka', renk: RENK.olasi, deger: say.O }, { ad: 'Şüpheli Vaka', renk: RENK.supheli, deger: say.S }],
            yBaslik: 'Vaka sayısı', xAdim: 2,
          })}<p class="kucuk-metin metin-ikincil">Epidemiyolojik analizler belirti (semptom) başlangıç tarihine göre yapılır; son haftalar bildirim gecikmesi nedeniyle eksik görünebilir.</p></div>
        </section>
        <section class="kart"><header><h2>En çok bildirilen hastalıklar (son 30 gün)</h2></header>
          <div class="kart-govde">${enCok.length ? yatayCubuk(enCok) : '<div class="bos">Kayıt yok</div>'}</div>
        </section>
      </div>

      ${hastane ? '' : `<section class="kart" id="anaSinyal"><header><h2>Erken uyarı – güncel C3 / C4 sinyalleri</h2><div class="sag"><a class="dugme kucuk" href="#/sinyal">Hızlı Sinyal Takip</a><a class="dugme kucuk" href="#/sinyal-listesi">Tüm sinyaller</a></div></header>
        <div class="kart-govde sifir tablo-kap">${sinyaller.length ? `<table class="tablo"><thead><tr><th>Düzey</th><th>Birim</th><th>Sendrom</th><th>Son sinyal günü</th><th class="sayi">Gözlenen</th><th class="sayi">Beklenen</th><th>Son 7 gün</th><th>Durum</th><th></th></tr></thead><tbody>
          ${sinyaller.slice(0, 6).map((s) => `<tr><td>${sinyalRozet(s.duzey)}</td><td>${esc(birimAd(s))}</td><td>${esc(S[s.s].ad)}</td><td>${fmtTarih(s.sonMs)}</td><td class="sayi">${sayi(s.gozlenen)}</td><td class="sayi">${sayi(s.beklenen, 1)}</td><td>${zincir(s.zincir)}</td><td>${s.deger ? '<span class="rozet gri">Değerlendirildi</span>' : '<span class="rozet kirmizi">Yeni</span>'}</td><td><a class="dugme kucuk mavi" href="#/sinyal/${encodeURIComponent(s.id)}">Değerlendir</a></td></tr>`).join('')}
        </tbody></table>` : '<div class="bos">Son 7 günde C3 / C4 düzeyinde sinyal yok.</div>'}</div></section>`}

      <section class="kart"><header><h2>Son bildirimler</h2><div class="sag"><a class="dugme kucuk" href="#/bildirimler">Bildirim Listesi</a></div></header>
        <div class="kart-govde sifir tablo-kap"><table class="tablo"><thead>${VAKA_BASLIK(durum.rol.tip !== 'hastane')}</thead><tbody>
          ${v.slice(0, 10).map((c) => vakaSatiri(c, { ilGoster: durum.rol.tip !== 'hastane' })).join('') || '<tr><td colspan="9" class="bos">Kapsamınızda bildirim yok.</td></tr>'}
        </tbody></table></div>
      </section>
    </div>`;
}
