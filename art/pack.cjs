// frames.json + src/assets/sheet-N.png -> src/assets/frames.js. PNG diimpor lewat Vite.
const fs = require('fs');
const dir = __dirname + '/../src/assets/';
const frames = fs.readFileSync(__dirname + '/frames.json', 'utf8');
const count = 1 + Math.max(...Object.values(JSON.parse(frames)).map(f => f[6]));
const pages = [...Array(count).keys()];
// Ukuran lembar dalam satuan dunia, diambil dari header PNG (skala 2).
const sizes = pages.map(n => { const png = fs.readFileSync(`${dir}sheet-${n}.png`); return [png.readUInt32BE(16) / 2, png.readUInt32BE(20) / 2]; });
fs.writeFileSync(dir + 'frames.js', `// Dibuat oleh art/pack.cjs, jangan diedit. Frame: [x, y, lebar, tinggi, jangkarX, jangkarY, lembar].
${pages.map(n => `import sheet${n} from './sheet-${n}.png';`).join('\n')}

export const FRAMES = ${frames};
export const SHEET_SIZES = ${JSON.stringify(sizes)};
export const SHEETS = [${pages.map(n => `sheet${n}`).join(', ')}];
`);
