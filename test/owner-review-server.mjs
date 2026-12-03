import { build } from 'esbuild';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const output = path.join(root, '.test-output');
export async function startOwnerReview(port = 4182) {
  await mkdir(output, { recursive: true });
  await build({ absWorkingDir: root, entryPoints: ['test/fixtures/owner-app.jsx'], outfile: path.join(output, 'review.js'), bundle: true, format: 'esm', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"development"' }, logLevel: 'silent' });
  const server = createServer(async (request, response) => {
    const pathname = new URL(request.url, `http://127.0.0.1:${port}`).pathname;
    if (pathname === '/review.js' || pathname === '/styles.css') { response.setHeader('content-type', pathname.endsWith('.css') ? 'text/css' : 'text/javascript'); response.end(await readFile(path.join(root, pathname.endsWith('.css') ? 'dist/styles.css' : '.test-output/review.js'))); return; }
    if (pathname === '/favicon.ico') { response.writeHead(204).end(); return; }
    response.setHeader('content-type', 'text/html; charset=utf-8');
    if (pathname === '/developer') { response.end(`<!doctype html><html><body style="font:16px system-ui;padding:24px;background:#f8f9fb"><h1>Builder review</h1><label>Draft<input id="draft" placeholder="A draft kept when minimized"></label><script>parent.postMessage({source:'cloudgate-developer',type:'ready'},location.origin);addEventListener('message',event=>{if(event.origin===location.origin&&event.data.type==='end')parent.postMessage({source:'cloudgate-developer',type:'ended'},location.origin)});</script></body></html>`); return; }
    response.end(`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Light SDK · Owner tools review</title><link rel="stylesheet" href="/styles.css"><style>body{margin:0;background:#f4f2eb;color:#292824;font:15px/1.5 system-ui}a{color:inherit;text-decoration:none}.review-note{padding:7px;text-align:center;font-size:10px;letter-spacing:1.4px;background:#e6e2d8}.site-header{padding:28px 6vw;display:flex;justify-content:space-between;align-items:center}.site-header>a{font-size:30px;letter-spacing:-2px;font-weight:700}.site-header>a span{vertical-align:top;font-size:12px}.site-header nav{display:flex;gap:32px;font-size:12px}.hero,.work{margin:45px 8vw 65px}.hero>p{font-size:10px;letter-spacing:2px}.hero h1{font-size:clamp(70px,9vw,135px);line-height:1.06;letter-spacing:-7px;font-weight:500;margin:38px 0}.hero h1 em{font-family:Georgia,serif;font-weight:400}.hero h1 span{display:inline-block;font-size:70px;margin-left:30px;vertical-align:top}.hero-bottom{display:flex;align-items:flex-end;justify-content:space-between}.hero-bottom a{border-bottom:1px solid;padding-bottom:5px;font-size:12px}.work h2{font-weight:500;font-size:22px}.work h2 small{font-size:11px}.work-grid{display:grid;grid-template-columns:1fr 1fr;gap:22px}.work article{padding:26px;border-radius:4px}.work article>span{font-size:9px;letter-spacing:1px}.work article strong{display:block;text-align:center;font-size:100px;font-family:Georgia,serif;font-weight:400}.work article h3{font-size:16px;font-weight:400}@media(max-width:600px){.site-header nav{gap:15px}.site-header nav a:nth-child(2){display:none}.hero,.work{margin-inline:7vw}.hero h1{letter-spacing:-4px}.hero h1 span{font-size:35px;margin-left:10px}.hero-bottom{align-items:start;flex-direction:column;gap:15px}.work-grid{grid-template-columns:1fr}}</style></head><body><div id="root"></div><script type="module" src="/review.js"></script></body></html>`);
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
  return { server, origin: `http://127.0.0.1:${port}`, close: () => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }) };
}
if (process.argv.includes('--serve')) { const { origin } = await startOwnerReview(); console.log(`Owner tools design review: ${origin}`); }
