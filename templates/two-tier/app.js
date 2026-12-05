const http = require('http');
const os = require('os');
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(`<h1>2-Tier: web → app</h1><p>응답한 app 컨테이너: ${os.hostname()}</p>`);
}).listen(3000);
