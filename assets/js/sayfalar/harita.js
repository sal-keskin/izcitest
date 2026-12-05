// Harita (CBS): il düzeyi tematik harita ve ilçe içi şematik nokta harita.
import { $, esc, GUN, sayi, maviRenk, yatayCubuk, trKarsilastir, rng, hash, sinyalRenk } from '../util.js';
import { HARITA_VIEWBOX } from '../../data/geo.js';
import { durum, ILLER, IL, ilAd, ilceler, vakalar, bugun, H, HASTALIKLAR, kimlik, MAHALLE, merkezIlce, kapsamAd } from '../veri.js';
import { SENDROMLAR, S, aktifSinyaller, DUZEYLER } from '../sinyal.js';
import { sayfaBas, tipRozet } from '../ortak.js';

const DONEM = { 30: 'Son 30 gün', 90: 'Son 90 gün', 365: 'Son 1 yıl', 0: 'Tüm dönem (3 yıl)' };

export function ciz(kok, _p, sorgu) {
  const rol = durum.rol;
  const bakanlik = rol.tip === 'bakanlik';
  const gosterge = sorgu.g || (bakanlik ? 'hiz' : 'sayi');
  const hk = H[sorgu.h] ? sorgu.h : '';
  const donem = sorgu.d != null && DONEM[sorgu.d] ? Number(sorgu.d) : 90;
  const sk = S[sorgu.s] ? sorgu.s : 'abe';
  const seciliIl = IL[sorgu.il] ? sorgu.il : (bakanlik ? '' : rol.il);
  const t = bugun();
  const v = vakalar().filter((c) => (!hk || c.h === hk) && (!donem || c.bildirim >= t - donem * GUN) && c.teyit !== 'hatali');

  const ilSay = new Map();
  for (const c of v) ilSay.set(c.il, (ilSay.get(c.il) || 0) + 1);
  const yilCarpan = donem ? 365 / donem : 1 / 3;
  const deger = (il) => { const n = ilSay.get(il.k) || 0; return gosterge === 'hiz' ? (n / il.nufus) * 100000 * yilCarpan : n; };

  let sinyalIl = new Map();
  if (gosterge === 'sinyal') for (const s of aktifSinyaller(ILLER.map((i) => ({ il: i.k, ilce: '*' })), { sendromlar: [sk] })) sinyalIl.set(s.il, s.duzey);

  const kapsamIl = (il) => bakanlik || il.k === rol.il;
  const degerler = ILLER.filter(kapsamIl).map(deger);
  const mx = Math.max(1e-9, ...degerler);
  // 5 eşit aralıklı sınıf
  const sinif = (x) => (x <= 0 ? 0 : Math.min(5, Math.ceil((x / mx) * 5)));
  const sinifRenk = ['#f3f4f6', '#cce3fd', '#9dc8f7', '#519ced', '#1b64be', '#0e3d7e'];
  const dolgu = (il) => {
    if (!kapsamIl(il)) return '#e9ecef';
    if (gosterge === 'sinyal') { const d = sinyalIl.get(il.k); return d ? sinyalRenk(d) : '#eef1f4'; }
    return sinifRenk[sinif(deger(il))];
  };
  const birim = gosterge === 'hiz' ? '100.000 nüfusta yıllık bildirim hızı' : 'Bildirim sayısı';
  const ipucu = (il) => {
    if (!kapsamIl(il)) return `<b>${esc(il.ad)}</b><br>Rol kapsamınız dışında`;
    if (gosterge === 'sinyal') return `<b>${esc(il.ad)}</b><br>${esc(S[sk].ad)}: ${sinyalIl.get(il.k) ? `<b>${sinyalIl.get(il.k)}</b> sinyali (son 7 gün)` : 'sinyal yok'}`;
    const n = ilSay.get(il.k) || 0;
    return `<b>${esc(il.ad)}</b><br>Bildirim: <b>${sayi(n)}</b><br>Hız: ${sayi((n / il.nufus) * 100000 * yilCarpan, 1)} / 100.000 (yıllık)`;
  };

  const q = (ek) => { const p = new URLSearchParams({ g: gosterge, h: hk, d: String(donem), s: sk, il: seciliIl, ...ek }); for (const [k, val] of [...p]) if (val === '') p.delete(k); return '#/harita?' + p; };

  const lejant = gosterge === 'sinyal'
    ? `<div class="harita-lejant"><span>Son 7 gündeki en yüksek düzey:</span>${DUZEYLER.map((c) => `<span><i style="background:${sinyalRenk(c)}"></i> ${c}</span>`).join('')}<span><i style="background:#eef1f4"></i> Sinyal yok</span></div>`
    : `<div class="harita-lejant"><span>${birim}:</span><span><i style="background:${sinifRenk[0]}"></i> 0</span>${[1, 2, 3, 4, 5].map((k) => {
      if (gosterge === 'hiz') return `<span><i style="background:${sinifRenk[k]}"></i> ${sayi(((k - 1) / 5) * mx, 1)}–${sayi((k / 5) * mx, 1)}</span>`;
      const alt = Math.floor(((k - 1) / 5) * mx + 1e-9) + 1, ust = Math.floor((k / 5) * mx + 1e-9); // tam sayı sınıf aralıkları
      return alt > ust ? '' : `<span><i style="background:${sinifRenk[k]}"></i> ${alt === ust ? sayi(alt) : `${sayi(alt)}–${sayi(ust)}`}</span>`;
    }).join('')}</div>`;

  // seçili il ayrıntısı
  let yan = '<div class="bos">Ayrıntı için haritadan bir il seçiniz.</div>';
  let nokta = '';
  if (seciliIl) {
    const il = IL[seciliIl];
    const iv = v.filter((c) => c.il === seciliIl);
    const hs = new Map(); for (const c of iv) hs.set(c.h, (hs.get(c.h) || 0) + 1);
    const is = new Map(); for (const c of iv) is.set(c.ilce, (is.get(c.ilce) || 0) + 1);
    yan = `<p><b style="font-size:16px">${esc(il.ad)}</b> <span class="metin-ikincil">· nüfus ≈ ${sayi(il.nufus)}</span></p>
      <p>Bildirim: <b>${sayi(iv.length)}</b> · Hız: <b>${sayi((iv.length / il.nufus) * 100000 * yilCarpan, 1)}</b> / 100.000 (yıllık)</p>
      <h4 class="birak-etiket">Hastalık dağılımı (ilk 6)</h4>${yatayCubuk([...hs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => ({ ad: H[k].ad, deger: n }))) || ''}
      <h4 class="birak-etiket" style="margin-top:12px">İlçe dağılımı (ilk 8)</h4>${yatayCubuk([...is.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => ({ ad: k, deger: n })), { renk: '#00b894' })}
      <p style="margin-top:12px"><a class="dugme kucuk" href="#/bildirimler?il=${seciliIl}${hk ? '&h=' + hk : ''}">Bildirim listesinde aç</a></p>`;

    // şematik nokta harita (ilçe → mahalle)
    const ilceSec = ilceler(seciliIl).some((x) => x.ad === sorgu.ilce) ? sorgu.ilce : (rol.ilce && rol.il === seciliIl ? rol.ilce : merkezIlce(seciliIl));
    const nv = iv.filter((c) => c.ilce === ilceSec).slice(0, 600);
    const kolon = 5, hucre = 150, yuk = 96;
    const satir = Math.ceil(MAHALLE.length / kolon);
    const grup = new Map(MAHALLE.map((m) => [m, []]));
    for (const c of nv) { const m = kimlik(c).mahalle; (grup.get(m) || grup.get(MAHALLE[hash(c.id) % MAHALLE.length])).push(c); }
    const renkTip = { K: '#257de0', O: '#f47230', S: '#00b894' };
    let svg = `<svg viewBox="0 0 ${kolon * hucre} ${satir * yuk}" class="nokta-harita" role="img" aria-label="${esc(ilceSec)} ilçesi mahallelere göre şematik nokta harita">`;
    MAHALLE.forEach((m, i) => {
      const x0 = (i % kolon) * hucre, y0 = Math.floor(i / kolon) * yuk;
      const l = grup.get(m);
      svg += `<g><rect x="${x0 + 2}" y="${y0 + 2}" width="${hucre - 4}" height="${yuk - 4}" rx="6" fill="${l.length >= 3 ? '#fff4e5' : '#fff'}" stroke="${l.length >= 3 ? '#f18a59' : '#dde2e8'}"/><text x="${x0 + 10}" y="${y0 + 18}" font-size="11" fill="#5a6572">${esc(m)} Mah.</text><text x="${x0 + hucre - 10}" y="${y0 + 18}" font-size="11" text-anchor="end" font-weight="700" fill="#1c2733">${l.length || ''}</text>`;
      const r = rng(hash(m + ilceSec));
      l.slice(0, 40).forEach((c) => {
        const cx = x0 + 14 + r() * (hucre - 28), cy = y0 + 30 + r() * (yuk - 44);
        svg += `<a href="#/vaka/${esc(c.id)}"><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5" fill="${renkTip[c.vakaTipi]}" stroke="#fff" stroke-width="1.5" data-ipucu="${esc(`<b>${H[c.h].ad}</b><br>${c.no}<br>${{ K: 'Kesin', O: 'Olası', S: 'Şüpheli' }[c.vakaTipi]} vaka · ${c.yas} yaş`)}"/></a>`;
      });
      svg += '</g>';
    });
    svg += '</svg>';
    nokta = `<section class="kart" id="noktaHarita"><header><h2>Şematik nokta harita – ${esc(il.ad)} / ${esc(ilceSec)} (${sayi(nv.length)} bildirim)</h2>
        <div class="sag"><label class="kucuk-metin">İlçe <select id="ilceSec">${ilceler(seciliIl).map((x) => x.ad).sort(trKarsilastir).map((a) => `<option ${a === ilceSec ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></label></div></header>
      <div class="kart-govde"><div class="lejant"><span><i class="yuvarlak" style="background:#257de0"></i>Kesin vaka</span><span><i class="yuvarlak" style="background:#f47230"></i>Olası vaka</span><span><i class="yuvarlak" style="background:#00b894"></i>Şüpheli vaka</span><span><i style="background:#fff4e5;border:1px solid #f18a59"></i>3 ve üzeri bildirim olan mahalle</span></div>
      ${svg}<p class="kucuk-metin metin-ikincil" style="margin-top:8px">Gerçek sistemde coğrafi bilgi sistemi desteğiyle vakaların dağılımı mahalle / sokak düzeyine kadar izlenebilir. Bu görünüm <b>şematiktir</b>: mahalle adları ve nokta konumları kurgusaldır, gerçek coğrafyayı yansıtmaz. Hastalık ve dönem süzgecini daraltarak kümelenmeleri (ör. aynı mahallede kızamık) arayınız.</p></div></section>`;
  }

  kok.innerHTML = `
    ${sayfaBas('Harita (CBS)', `Bildirimlerin coğrafi dağılımı · Kapsam: <b>${esc(kapsamAd())}</b>`)}
    <div class="yigin">
      <form class="kart" id="hForm"><div class="kart-govde"><div class="suzgec">
        <label>Gösterge<select name="g"><option value="sayi" ${gosterge === 'sayi' ? 'selected' : ''}>Bildirim sayısı</option><option value="hiz" ${gosterge === 'hiz' ? 'selected' : ''}>Bildirim hızı (100.000'de, yıllık)</option>${bakanlik ? `<option value="sinyal" ${gosterge === 'sinyal' ? 'selected' : ''}>Sendromik sinyal düzeyi</option>` : ''}</select></label>
        ${gosterge === 'sinyal' ? `<label>Sendrom<select name="s">${SENDROMLAR.map((s) => `<option value="${s.k}" ${s.k === sk ? 'selected' : ''}>${esc(s.ad)}</option>`).join('')}</select></label>` : `
        <label>Hastalık<select name="h"><option value="">Tüm hastalıklar</option>${HASTALIKLAR.slice().sort((a, b) => trKarsilastir(a.ad, b.ad)).map((h) => `<option value="${h.k}" ${h.k === hk ? 'selected' : ''}>${esc(h.ad)}</option>`).join('')}</select></label>
        <label>Dönem<select name="d">${Object.entries(DONEM).sort((a, b) => (Number(a[0]) || 9999) - (Number(b[0]) || 9999)).map(([k, ad]) => `<option value="${k}" ${Number(k) === donem ? 'selected' : ''}>${ad}</option>`).join('')}</select></label>`}
        <input type="hidden" name="il" value="${esc(seciliIl)}">
      </div></div></form>
      <div class="izgara k21">
        <section class="kart"><header><h2>Türkiye – il düzeyi${bakanlik ? '' : ' (yalnız kapsamınızdaki il renklendirilir)'}</h2></header>
          <div class="kart-govde harita-kap" id="haritaKap">
            <svg viewBox="${HARITA_VIEWBOX}" role="group" aria-label="Türkiye il haritası">
              ${ILLER.map((il) => `<path d="${il.d}" fill="${dolgu(il)}" data-il="${il.k}" class="${il.k === seciliIl ? 'secili' : ''}" tabindex="${kapsamIl(il) ? 0 : -1}" role="button" aria-label="${esc(il.ad)}" data-ipucu="${esc(ipucu(il))}"/>`).join('')}
              ${ILLER.map((il) => `<text x="${il.x}" y="${il.y + 2}">${esc(il.ad.length > 9 ? il.ad.slice(0, 8) + '.' : il.ad)}</text>`).join('')}
            </svg>
            ${lejant}
          </div></section>
        <section class="kart"><header><h2>İl ayrıntısı</h2></header><div class="kart-govde">${yan}</div></section>
      </div>
      ${nokta}
    </div>`;

  $('#hForm', kok).addEventListener('change', (e) => { const p = new URLSearchParams(new FormData(e.currentTarget)); for (const [k, val] of [...p]) if (val === '') p.delete(k); location.hash = '#/harita?' + p; });
  const sec = (e) => { const p = e.target.closest('path[data-il]'); if (!p) return; if (!kapsamIl(IL[p.dataset.il])) return; location.hash = q({ il: p.dataset.il, ilce: '' }); };
  $('#haritaKap', kok).addEventListener('click', sec);
  $('#haritaKap', kok).addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sec(e); } });
  $('#ilceSec', kok)?.addEventListener('change', (e) => { location.hash = q({ ilce: e.target.value }); });
}
