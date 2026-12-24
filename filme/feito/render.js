// Renderiza quadros (precisa do playwright). node feito/render.js pasta w h n t1,t2,...   |  node render.js out w h n range a b (frames, 30fps)
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const [,,out,w,h,n,...r]=process.argv;const F=path.join(__dirname,'..');fs.mkdirSync(out,{recursive:true});
const mt={'.js':'text/javascript','.html':'text/html','.json':'application/json','.woff2':'font/woff2'};
const s=http.createServer((q,a)=>{const u=new URL(q.url,'http://x');if(q.method=='POST'){const b=[];q.on('data',d=>b.push(d)).on('end',()=>{fs.writeFileSync(path.join(out,path.basename(u.pathname)),Buffer.concat(b));a.end()});return}
 const f=u.pathname=='/render.html'?__dirname+'/render.html':path.join(F,path.normalize(u.pathname));fs.readFile(f,(e,d)=>{a.writeHead(e?404:200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});a.end(d)})}).listen(0,'127.0.0.1',async()=>{
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>{console.log('ERR',e.message,e.stack);process.exit(1)});p.on('console',m=>/error|warn/.test(m.type())&&console.log(m.text().slice(0,300)));
 await p.goto(`http://127.0.0.1:${s.address().port}/render.html?w=${w}&h=${h}`);await p.waitForFunction('window.READY',null,{timeout:60000});
 const L=r[0]=='range'?Array.from({length:r[2]-r[1]},(_,i)=>+r[1]+i).map(i=>[i/30,String(i).padStart(5,'0')]):r[0].split(',').map(t=>[+t,(+t).toFixed(2).padStart(5,'0')]);
 const t0=Date.now();for(const [t,k] of L){if(r[0]=='range'&&fs.existsSync(`${out}/${k}.jpg`))continue;await p.evaluate(([t,n,k])=>shoot(t,n,30,'/'+k+'.jpg'),[t,+n,k])}console.log('ms/frame',(Date.now()-t0)/L.length);await b.close();s.close()})
