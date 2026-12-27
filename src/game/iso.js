// Hitungan isometrik.

// Dunia isometrik (canvas): peta pasar malam dan peta pasar induk. Panel HTML ada di ui.js.
export const FONT = '"Baloo 2", sans-serif';

export const TW = 32, TH = 16; // setengah lebar dan setengah tinggi satu ubin

export const iso = (c, r) => ({ x: (c - r) * TW, y: (c + r) * TH });

export const tileAt = (x, y) => ({ c: (x / TW + y / TH) / 2, r: (y / TH - x / TW) / 2 });

export const inRect = (t, a) => t.c >= a.c && t.c < a.c + a.w && t.r >= a.r && t.r < a.r + a.h;

export const center = a => iso(a.c + a.w / 2, a.r + a.h / 2);

export const corners = a => [iso(a.c, a.r), iso(a.c + a.w, a.r), iso(a.c + a.w, a.r + a.h), iso(a.c, a.r + a.h)];

export const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
