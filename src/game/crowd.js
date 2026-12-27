// Jalan seperti di pasar: menghindar ke samping, berpapasan di sisi kanan, dan menahan langkah di belakang orang searah.
// Tanpa Phaser supaya bisa dites.
export const GAP = 13, SPACE = 14, REACH = 12; // jarak mulai menahan, jarak nyaman, geser terjauh (px lantai)
export const PATIENCE_MS = 350, PASS_MS = 900; // menahan selama ini, lalu menyelip

// Di lantai isometrik, sumbu layar y dipendekkan setengah; dikembalikan supaya jaraknya benar.
export const ground = (dx, dy) => [dx, dy * 2];

// me/other: { id, x, y, hx, hy, moving } (h = arah hadap di lantai, panjang 1).
// Hanya menahan di belakang pejalan searah: yang berdiri atau berlawanan arah dilewati lewat samping.
export function blocked(me, others) {
  return others.some(o => {
    if (o.id === me.id || !o.moving || me.hx * o.hx + me.hy * o.hy < 0.5) return false;
    const [dx, dy] = ground(o.x - me.x, o.y - me.y), far = Math.hypot(dx, dy);
    if (far > GAP) return false;
    if (far < 3) return me.id > o.id; // menumpuk (misalnya baru muncul): yang lebih baru menunggu
    return (dx * me.hx + dy * me.hy) / far > 0.7;
  });
}

// Geseran (px layar) supaya tidak menempati titik yang sama dengan orang di sekitarnya.
export function nudge(me, others) {
  let x = 0, y = 0;
  others.forEach(o => {
    if (o.id === me.id) return;
    let [dx, dy] = ground(me.x - o.x, me.y - o.y), far = Math.hypot(dx, dy);
    if (far >= SPACE) return;
    if (far < 1) [dx, dy, far] = [-me.hy, me.hx, 1]; // tepat menumpuk: minggir ke kanan
    const push = (SPACE - Math.min(far, SPACE - 1)) * (o.moving ? 0.6 : 1); // yang berdiri tidak minggir, jadi pejalan lebih banyak mengalah
    x += (dx / far) * push;
    y += (dy / far) * push;
  });
  const length = Math.hypot(x, y), k = length > REACH ? REACH / length : 1;
  return [x * k, (y * k) / 2];
}

// Geser titik belok ke kanan arah jalan, supaya dua arus tidak bertemu muka. Awal dan akhir tetap.
export function keepRight(points, shift = 6) {
  return points.map((p, n) => {
    if (!n || n === points.length - 1) return p;
    const [dx, dy] = ground(p.x - points[n - 1].x, p.y - points[n - 1].y), length = Math.hypot(dx, dy) || 1;
    return { x: p.x - (dy / length) * shift, y: p.y + (dx / length) * shift / 2 };
  });
}
