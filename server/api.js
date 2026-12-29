import {authenticate, bootstrap, identify, staffAccounts, throttle, verifyWrite} from './auth.js';
import {fixtures,ensureNetwork} from './seed.js';
import {eventFixtures,briefingExamples} from './event-fixtures.js';
import {getCatalog, catalog} from './catalog.js';
import {tickets} from './tickets.js';
import {events} from './events.js';

const json=(data,status=200)=>Response.json(data,{status});
class ApiError extends Error {
  constructor(status,message){super(message);this.status=status;}
}
function fail(status,message){throw new ApiError(status,message);}

// Schema migrations run at deployment. Fixtures run once, never on an ordinary restart.
export async function prepare(env) {
  const db=env.DB;
  await ensureNetwork(db);
  const done=await db.prepare("SELECT name FROM setup WHERE name='base-v1'").first();
  if(!done) {
    await db.batch([...fixtures(db),...eventFixtures(db),
      db.prepare("INSERT OR IGNORE INTO setup(name) VALUES('base-v1')")]);
  }
  if(!await db.prepare("SELECT 1 FROM setup WHERE name='briefing-examples-v1'").first()){
    await db.batch([...briefingExamples(db),db.prepare("INSERT OR IGNORE INTO setup VALUES('briefing-examples-v1')")]);
  }
  await staffAccounts(db,env);
}

async function readJson(request) {
  const limit=800000;
  if(Number(request.headers.get('Content-Length'))>limit) fail(413,'Request too large.');
  if(!request.body) return {};
  const reader=request.body.getReader(), decoder=new TextDecoder();
  let size=0, input='';
  for(;;){
    const {done,value}=await reader.read();
    if(done) break;
    size+=value.byteLength;
    if(size>limit) {await reader.cancel();fail(413,'Request too large.');}
    input+=decoder.decode(value,{stream:true});
  }
  let data;
  try {data=JSON.parse(input+decoder.decode()||'{}');}catch {fail(400,'Invalid JSON.');}
  if(!data || typeof data!=='object' || Array.isArray(data)) fail(400,'Expected a JSON object.');
  return data;
}

async function route(request,env,ip) {
  const {pathname:path,protocol}=new URL(request.url);
  const method=request.method;
  const db=env.DB;
  const ctx={db,env,path,method,request,json,fail,ip,secure:protocol==='https:'};
  if(path==='/api/health' && method==='GET') {
    // Compile a read across the required schema without scanning attendee records.
    await db.prepare(`SELECT s.name,e.station,e.details,r.profile,f.rating,m.kind,t.status
      FROM setup s, events e, event_registrations r, event_feedback f, event_messages m, event_tasks t
      WHERE 0`).first();
    return json({ok:true});
  }
  if(path==='/api/bootstrap' && method==='GET') await prepare(env);
  else if(path==='/api/catalog' && method==='GET') await ensureNetwork(db);
  await identify(ctx);
  if(method!=='GET') {
    verifyWrite(ctx);
    ctx.body=await readJson(request);
    if(ctx.user && path!=='/api/logout') await throttle(ctx,'write:'+ctx.user.id,120);
  }
  if(path==='/api/bootstrap' && method==='GET') {
    const data=await getCatalog(db);
    return bootstrap(ctx,data);
  }
  if(['/api/login','/api/register','/api/logout'].includes(path)) return authenticate(ctx);
  if(/^\/api\/tickets(?:\/|$)/.test(path)) return tickets(ctx);
  if(/^\/api\/catalog(?:\/|$)/.test(path)) return catalog(ctx);
  if(/^\/api\/events(?:\/|$)/.test(path)) return events(ctx);
  fail(404,'Unknown route.');
}
export function protect(res,secure=true) {
  const headers=new Headers(res.headers);
  headers.set('X-Content-Type-Options','nosniff');
  headers.set('X-Frame-Options','DENY');
  headers.set('Referrer-Policy','same-origin');
  headers.set('Permissions-Policy','camera=(self), microphone=(), geolocation=()');
  headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  headers.set('X-Robots-Tag','noindex, nofollow');
  headers.set('Cache-Control','no-store');
  if(secure) headers.set('Strict-Transport-Security','max-age=31536000');
  return new Response(res.body,{headers,status:res.status});
}
export async function handle(request,env,ip='local') {
  const secure=new URL(request.url).protocol==='https:';
  try {
    if(!secure && !env.LOCAL) fail(400,'HTTPS required.');
    return protect(await route(request,env,ip),secure);
  } catch(err) {
    if(err instanceof ApiError) return protect(json({error:err.message},err.status),secure);
    console.error('Unhandled API error',err.name,err.message);
    return protect(json({error:'The server could not finish this request. Please retry.'},500),secure);
  }
}
