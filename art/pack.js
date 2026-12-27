// sheet.png + frames.json -> assets.js (data URI), supaya game tetap bisa dibuka langsung dari file.
const fs = require('fs');
const file = fs.readFileSync(__dirname + '/sheet.png'), png = file.toString('base64');
// Ukuran lembar dalam satuan dunia, diambil dari header PNG (skala 2).
const size = [file.readUInt32BE(16) / 2, file.readUInt32BE(20) / 2];
const frames = fs.readFileSync(__dirname + '/frames.json', 'utf8');
fs.writeFileSync(__dirname + '/../assets.js',
  `// Dibuat oleh art/pack.js, jangan diedit.\nconst FRAMES = ${frames};\nconst SHEET_SIZE = ${JSON.stringify(size)};\nconst SHEET = 'data:image/png;base64,${png}';\n`);
