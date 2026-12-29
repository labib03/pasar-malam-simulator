// Koran Pagi: seluruhnya diturunkan dari keadaan dan nomor hari, tidak ada yang disimpan.
import { eventOn, upcoming } from './events.js';
import { venue } from './lapangan.js';
import { marketEventOn } from './market-events.js';
import { tasteHint } from './insights.js';
import { RIVAL_WILLING, rivalOn } from './pasar.js';
import { BURSA_RANK, STOCKS, change } from './stocks.js';
import { chapter, leases, tenantInfo } from './tenants.js';

const percent = v => `${v >= 0 ? 'naik' : 'turun'} ${Math.abs(Math.round(v * 1000) / 10).toLocaleString('id-ID')}%`;

export function morningNews(s) {
  const out = [];
  const today = marketEventOn(s.day), tomorrow = marketEventOn(s.day + 1);
  const taste = tasteHint(s);
  if (taste) out.push({ title: 'Selera pembeli', text: taste });
  if (today) out.push({ title: today.name, text: today.tip });
  const rival = rivalOn(s.day);
  if (rival) out.push({ title: 'Pasar sebelah diskon', text: `Malam ini pasar sebelah membanting harga ${rival.name}. Pembeli hanya rela membayar ${Math.round((1 - RIVAL_WILLING) * 100)}% lebih murah untuk golongan itu.` });
  if (tomorrow && tomorrow !== today) {
    const hit = STOCKS.filter(x => x.effects[tomorrow.id]).map(x => `${x.name} ${x.effects[tomorrow.id] > 0 ? 'diperkirakan naik' : 'diperkirakan turun'}`);
    out.push({ title: `Besok: ${tomorrow.name}`, text: `${tomorrow.tip}${s.rank >= BURSA_RANK && hit.length ? ` Di bursa: ${hit.join(', ')}.` : ''}` });
  }
  const event = eventOn(s.day), next = upcoming(s.day);
  if (event) out.push({ title: `Acara hari ini: ${event.name}`, text: event.tip });
  else if (next) out.push({ title: `${next.event.name} ${next.ahead} hari lagi`, text: next.event.tip });
  const field = venue(s.day, s.time);
  if (field && field.phase !== 'acara') out.push({ title: 'Lapangan Acara', text: field.phase === 'bongkar' ? `Panitia membongkar sisa ${field.event.name}.`
    : `${['', 'Sentuhan terakhir', 'Rangka utama berdiri', 'Truk bahan berdatangan'][field.ahead]}: panitia menyiapkan ${field.event.name}. Pasar bisa ikut mendukung.` });
  if (s.rank >= BURSA_RANK) {
    const [top] = STOCKS.map(x => ({ x, v: change(x.id, s.day) })).sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
    out.push({ title: 'Bursa Pasar', text: `${top.x.name} ${percent(top.v)} hari ini.` });
  }
  leases(s).forEach(({ st }) => {
    const t = tenantInfo(st.tenant.id);
    out.push({ title: `${t.name}, ${t.trade}`, text: t.story[chapter(st.tenant)] });
  });
  return out;
}
