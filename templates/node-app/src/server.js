const http = require('http');
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ message: 'hello from node', path: req.url, node: process.version }));
}).listen(3000, () => console.log('listening on 3000'));
