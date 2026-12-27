// sheet.png -> assets.js (data URI), supaya game tetap bisa dibuka langsung dari file.
const fs = require('fs');
const png = fs.readFileSync(__dirname + '/sheet.png').toString('base64');
fs.writeFileSync(__dirname + '/../assets.js', `// Dibuat oleh art/pack.js, jangan diedit.\nconst SHEET = 'data:image/png;base64,${png}';\n`);
