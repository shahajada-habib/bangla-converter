// Optional local preview. The app also works by double-clicking index.html.
const http = require('http');
const fs = require('fs');
const path = require('path');
const files = { 'index.html': 'text/html', 'style.css': 'text/css', 'page.css': 'text/css', 'converter.js': 'text/javascript', 'docx.js': 'text/javascript', 'app.js': 'text/javascript' };

http.createServer((req, res) => {
  const name = req.url.split('?')[0].slice(1) || 'index.html';
  if (!Object.hasOwn(files, name)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': files[name] + '; charset=utf-8', 'Cache-Control': 'no-store' });
  fs.createReadStream(path.join(__dirname, name)).pipe(res);
}).listen(5178, '127.0.0.1', () => console.log('http://localhost:5178'));
