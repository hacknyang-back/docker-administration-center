// web -> app -> db(redis) 3-tier demo. No npm deps: talks RESP to redis directly.
const http = require('http');
const net = require('net');
const redis = (cmd) => new Promise((ok, fail) => {
  const s = net.connect(6379, process.env.REDIS_HOST || 'db', () => s.write(cmd + '\r\n'));
  s.on('data', (d) => { ok(d.toString().replace(/^[:+]/, '').trim()); s.end(); });
  s.on('error', fail);
});
http.createServer(async (req, res) => {
  if (req.url === '/health') return res.end('ok');
  try {
    const n = await redis('INCR visits');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<h1>${process.env.MESSAGE || 'DAC 3-Tier'}</h1><p>방문 수(redis): <b>${n}</b></p>`);
  } catch (e) { res.writeHead(503); res.end('db not ready: ' + e.message); }
}).listen(3000, () => console.log('app on 3000'));
