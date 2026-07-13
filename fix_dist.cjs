const fs = require('fs');
let html = fs.readFileSync('c:/Users/Dell/Desktop/tantra/dist/index.html', 'utf8');
html = html.replace(/src="\/images\//g, 'src="./images/');
html = html.replace(/src="\/videos\//g, 'src="./videos/');
fs.writeFileSync('c:/Users/Dell/Desktop/tantra/dist/index.html', html);
console.log('Fixed absolute paths to relative in HTML.');
