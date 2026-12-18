import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('../',import.meta.url));
const portIndex = process.argv.indexOf('--port');
const port = Number(portIndex>=0?process.argv[portIndex+1]:process.env.GENEALOGY_PORT||8766);
http.createServer(async (req, res) => {
  const pathname = new URL(req.url,'http://localhost').pathname;
  if(pathname==='/favicon.ico'){res.writeHead(204);return res.end();}
  const prefix=pathname.startsWith('/public/');
  const publicMode=process.argv.includes('--public')||prefix;
  const folder=path.join(root,publicMode?'site':'dist');
  const requested=decodeURIComponent(prefix?pathname.slice('/public/'.length):pathname.slice(1))||'index.html';
  const target=path.resolve(folder,requested);
  if(!target.startsWith(folder+path.sep)){res.writeHead(403);return res.end();}
  const type={'.html':'text/html; charset=utf-8','.webmanifest':'application/manifest+json','.js':'text/javascript; charset=utf-8','.png':'image/png','.gz':'application/octet-stream'}[path.extname(target)]||'application/octet-stream';
  try { const bytes=await readFile(target); res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});res.end(bytes); }
  catch { res.writeHead(404); res.end('Fichier absent. Construisez la version personnelle ou publique.'); }
}).listen(port, '127.0.0.1', () => console.log(`Atlas familial : http://127.0.0.1:${port}`));
