const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { matchBusinessPatterns, calculateBusinessScenario } = require('./business-tools.cjs');
const { handleAgent } = require('./agent.cjs');
const root = __dirname;
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.cjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.glb':'model/gltf-binary','.svg':'image/svg+xml'};
function json(res, status, body) { res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}); res.end(JSON.stringify(body)); }
async function readJson(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 100_000) throw new Error('Permintaan terlalu besar.');
  }
  try { return body ? JSON.parse(body) : {}; } catch { throw new Error('Format JSON tidak valid.'); }
}
http.createServer(async (req,res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/agent' || url.pathname === '/api/simulate' || url.pathname === '/api/match') {
    if (req.method !== 'POST') return json(res, 405, {error:'Gunakan metode POST.'});
    try {
      const body = await readJson(req);
      const result = url.pathname === '/api/agent'
        ? await handleAgent(body)
        : url.pathname === '/api/simulate'
          ? calculateBusinessScenario(body)
          : {patterns: matchBusinessPatterns(body)};
      return json(res, 200, result);
    } catch (error) {
      return json(res, 400, {error:error.message || 'Permintaan tidak dapat diproses.'});
    }
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, {error:'Metode tidak didukung.'});
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch { res.writeHead(400).end(); return; }
  const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(file,(err,data) => {
    if (err) { res.writeHead(404).end('Tidak ditemukan'); return; }
    res.writeHead(200,{'Content-Type':types[path.extname(file).toLowerCase()] || 'application/octet-stream'});
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}).listen(process.env.PORT || 8766,'127.0.0.1',() => console.log(`SimuBiz preview http://127.0.0.1:${process.env.PORT || 8766}/`));
