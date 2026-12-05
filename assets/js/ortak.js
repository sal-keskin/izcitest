// Ekranlar arasında paylaşılan küçük parçalar.
import { esc, fmtTarih, fmtTarihSaat, sayi } from './util.js';
import { H, VAKA_TIPI, TEYIT, INCELEME, ilAd } from './veri.js';

export const tipRozet = (t) => `<span class="rozet ${{ K: 'mavi', O: 'turuncu', S: 'yesil' }[t]}">${VAKA_TIPI[t]}</span>`;
export const teyitRozet = (t) => (t === 'gerekmez' ? '<span class="metin-ikincil">—</span>' : `<span class="rozet ${{ bekliyor: 'sari', teyitli: 'gri', hatali: 'kirmizi' }[t]}">${{ bekliyor: '⏳ ', teyitli: '✔ ', hatali: '✖ ' }[t]}${TEYIT[t]}</span>`);
export const incRozet = (t) => (t === 'gerekmez' ? '<span class="metin-ikincil">—</span>' : `<span class="rozet ${{ bekliyor: 'sari', devam: 'mavi', tamam: 'gri' }[t]}">${{ bekliyor: '⏳ ', devam: '✎ ', tamam: '✔ ' }[t]}${INCELEME[t]}</span>`);
export const sinyalRozet = (c) => `<span class="sinyal-rozet ${c || 'yok'}">${c || '–'}</span>`;
export const zincir = (z) => `<span class="zincir" aria-label="Son günlerin sinyal düzeyleri">${z.map((c) => `<span class="sinyal-rozet ${c || 'yok'}">${c || '·'}</span>`).join('')}</span>`;

export function sayfaBas(baslik, alt = '', sag = '') {
  return `<div class="sayfa-bas"><div><h1>${esc(baslik)}</h1>${alt ? `<p>${alt}</p>` : ''}</div>${sag ? `<div class="sag">${sag}</div>` : ''}</div>`;
}

export function vakaSatiri(c, { ilGoster = true } = {}) {
  return `<tr>
    <td class="dar"><a href="#/vaka/${esc(c.id)}">${esc(c.no)}</a>${c.senaryo ? ' <span class="rozet sari" title="Eğitim senaryosu vakası">★</span>' : ''}</td>
    <td class="dar">${fmtTarihSaat(c.bildirim)}</td>
    <td>${esc(H[c.h].ad)} <span class="metin-ikincil">(${esc(H[c.h].icd)})</span></td>
    <td class="dar">${tipRozet(c.vakaTipi)}</td>
    ${ilGoster ? `<td>${esc(ilAd(c.il))} / ${esc(c.ilce)}</td>` : ''}
    <td>${esc(c.kurum)}</td>
    <td class="dar">${teyitRozet(c.teyit)}</td>
    <td class="dar">${incRozet(c.inceleme)}</td>
    <td class="dar"><a class="dugme kucuk mavi" href="#/vaka/${esc(c.id)}">Detay Gör</a></td>
  </tr>`;
}
export const VAKA_BASLIK = (ilGoster = true) => `<tr><th>Bildirim No</th><th>Bildirim Zamanı</th><th>Hastalık (ICD-10)</th><th>Vaka Tipi</th>${ilGoster ? '<th>İl / İlçe</th>' : ''}<th>Bildirimi Yapan Kurum</th><th>Teyit</th><th>İnceleme</th><th></th></tr>`;

export const yuzde = (a, b) => (b ? `%${sayi((a / b) * 100, 1)}` : '—');
export { fmtTarih };
