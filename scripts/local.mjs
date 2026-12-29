import {createServer} from 'node:http';
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {Readable} from 'node:stream';
import {localDatabase} from './db.mjs';
import {assets} from './assets.mjs';
import {handle,protect,prepare} from '../server/api.js';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));

const port=Number(process.env.PORT||3229);
const home=process.env.MCC_DATA||'.data';
process.umask(0o077);
mkdirSync(home,{recursive:true,mode:0o700});
const secrets=home+'/local-accounts.txt';
if(!existsSync(secrets)){
  const key=()=>randomBytes(18).toString('base64url');
  writeFileSync(secrets,'admin@mutiara.test '+key()+'\nreviewer@mutiara.test '+key()+'\n',{mode:0o600,flag:'wx'});
}
const [admin,reviewer]=readFileSync(secrets,'utf8').trim().split(/\r?\n/).map(row=>row.split(' ')[1]);
const env={DB:localDatabase(home+'/community.sqlite'),LOCAL:true,
  ADMIN_PASSWORD:admin,REVIEWER_PASSWORD:reviewer,ITERATIONS:600000};
await prepare(env);

async function serve(req) {
  const host=req.headers.host;
  if(!['127.0.0.1:'+port,'localhost:'+port].includes(host)) return new Response('Use the local URL.',{status:400});
  const url=new URL('http://'+host+req.url);
  if(url.pathname.startsWith('/api/')) {
    const options={method:req.method,headers:req.headers};
    if(!['GET','HEAD'].includes(req.method))Object.assign(options,{body:Readable.toWeb(req),duplex:'half'});
    return handle(new Request(url,options),env,req.socket.remoteAddress);
  }
  const file=assets.get(url.pathname==='/'?'/index.html':url.pathname);
  if(!file || !['GET','HEAD'].includes(req.method)) return protect(new Response('Not found',{status:404}),false);
  return protect(new Response(req.method==='HEAD'?null:readFileSync(file[0]),{headers:{'Content-Type':file[1]}}),false);
}
createServer(async (req,out)=>{
  try{
    const response=await serve(req);
    const headers=Object.fromEntries(response.headers.entries());
    const setCookies=response.headers.getSetCookie?.()||[];
    if(setCookies.length) headers['set-cookie']=setCookies;
    out.writeHead(response.status,headers);
    out.end(Buffer.from(await response.arrayBuffer()));
  }catch(e){
    console.error(e.message);
    if(!out.headersSent) out.writeHead(500);
    out.end('Unable to serve page.');
  }
}).on('error', error=>{
  if(error.code!=='EADDRINUSE') throw error;
  console.error('Port '+port+' is already in use. Stop the earlier server or choose a different PORT.');
  env.DB.close();
  process.exitCode=1;
}).listen(port,'127.0.0.1',()=>{
  console.log('Mutiara Community Connect (Enhanced)  http://127.0.0.1:'+port+'/');
  console.log('Local staff sign-in details: '+secrets);
});
