// Ikon garis 24x24 dengan warna mengikuti teks. Satu gaya untuk seluruh HUD.
const PATHS = {
  basket: 'M4 10h16l-1.6 9H5.6zM8 10l3-6M16 10l-3-6M9.5 13.5v2.5M14.5 13.5v2.5',
  home: 'M3 11l9-7 9 7M5.5 9.5V20h13V9.5M10 20v-5h4v5',
  truck: 'M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z',
  sliders: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  city: 'M4 20V9l6-3v14M10 20V4l10 4v12M3 20h18M7 12v.01M14 10v.01M14 14v.01M17 11v.01M17 15v.01',
  chart: 'M4 20h16M7 17v-5M12 17V6M17 17v-8',
  lantern: 'M12 2v3M8 5h8M7 12c0-4 2-6 5-6s5 2 5 6-2 6-5 6-5-2-5-6zM9 19h6M12 19v3M12 6v12',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  left: 'M14 6l-6 6 6 6',
  right: 'M10 6l6 6-6 6',
  sound: 'M4 9h4l5-4v14l-5-4H4zM16.5 9a4.5 4.5 0 010 6M19 6.5a8 8 0 010 11',
  mute: 'M4 9h4l5-4v14l-5-4H4zM16 9.5l5 5M21 9.5l-5 5',
  music: 'M9 18V5l11-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zM20 16a3 3 0 11-6 0 3 3 0 016 0z',
  musicOff: 'M9 18V5l11-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zM20 16a3 3 0 11-6 0 3 3 0 016 0zM3 3l18 18',
  close: 'M6 6l12 12M18 6L6 18',
  pause: 'M9 5v14M15 5v14',
  bell: 'M6 16v-5a6 6 0 0112 0v5l2 2H4zM10 21h4',
  phone: 'M7 2h10a2 2 0 012 2v16a2 2 0 01-2 2H7a2 2 0 01-2-2V4a2 2 0 012-2zM11 18.5h2',
  broom: 'M14 4l6 6M17 7l-6 6M11 13c-3-1-5 1-7 6 5-2 8-1 7-6zM7 15l3 3',
  people: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M16 4.5a3.3 3.3 0 010 6.4M17.5 14.3c2.3.7 3.7 2.700 4 5.7',
  bolt: 'M13 2L5 13h6l-1 9 9-12h-6z',
  permit: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',
};

export function svg(name, size = 22) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [key, value] of Object.entries({ viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) node.setAttribute(key, value);
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', PATHS[name]);
  node.append(path);
  return node;
}

// Ikon clay (dirender dari art/clay/ui.js) untuk menu dan papan.
const ART = import.meta.glob('../assets/ui/*.png', { eager: true, import: 'default' });

export function art(name, size = 30) {
  const image = new Image(size, size);
  image.src = ART[`../assets/ui/ui_${name}.png`];
  image.alt = '';
  image.className = 'art';
  return image;
}
