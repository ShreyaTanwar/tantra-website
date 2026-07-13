const fs = require('fs');
let html = fs.readFileSync('c:/Users/Dell/Desktop/tantra_website_READY/index.html', 'utf8');
html = html.replace(/src="\.\/videos\/[^"]+"/g, 'src="./videos/tantra-ad.mp4"');
fs.writeFileSync('c:/Users/Dell/Desktop/tantra_website_READY/index.html', html);
console.log('Fixed videos in READY folder');
