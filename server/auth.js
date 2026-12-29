// The browser only gets an opaque session identifier. Its digest is the DB key.
const encoder = new TextEncoder();
const hex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,'0')).join('');
export const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const digest = async value => hex(await crypto.subtle.digest('SHA-256',encoder.encode(value)));
const MAX_LIFE = 8 * 60 * 60;
export const IDLE = 15 * 60;
const now = () => Math.floor(Date.now()/1000);

async function passwordDigest(password,salt,iterations) {
  const key = await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
  return hex(await crypto.subtle.deriveBits({
    name:'PBKDF2',hash:'SHA-256',salt:encoder.encode(salt),iterations
  },key,256));
}
function matches(actual,expected) {
  if(!actual || !expected || actual.length!==expected.length) return false;
  let diff=0;
  for(let i=0;i<expected.length;i++) diff |= actual.charCodeAt(i)^expected.charCodeAt(i);
  return diff===0;
}
export async function account(db,email,password,role,iterations) {
  const salt=random(), id=crypto.randomUUID();
  const hash=await passwordDigest(password,salt,iterations);
  const result=await db.prepare(`INSERT INTO users(id,email,role,salt,iterations,digest,created)
    VALUES(?,?,?,?,?,?,?) ON CONFLICT(email) DO NOTHING`).bind(id,email,role,salt,iterations,hash,now()).run();
  return result.meta.changes ? {id,email,role} : null;
}
export async function staffAccounts(db,env) {
  for(const role of ['admin','reviewer']) {
    const secret=env[role.toUpperCase()+'_PASSWORD'];
    if(!secret || secret.length<16) continue;
    const email=role+'@mutiara.test';
    if(!await db.prepare('SELECT 1 FROM users WHERE email=?').bind(email).first()) {
      await account(db,email,secret,role,env.ITERATIONS);
    }
  }
}
function cookie(req,key) {
  const pair = (req.headers.get('Cookie')||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(key+'='));
  return pair?.slice(key.length+1)||'';
}
function setCookie(ctx,key,value,lifetime) {
  return key+'='+value+'; HttpOnly; Path=/; SameSite=Lax; Max-Age='+lifetime+(ctx.secure?'; Secure':'');
}
export async function identify(ctx) {
  const {db,request}=ctx;
  // Browsers share cookies across loopback ports. Keep Review and Enhanced independent.
  const suffix = ctx.secure ? '' : '-enhanced-' + new URL(request.url).port;
  ctx.sidName = ctx.secure ? '__Host-mcc' : 'mcc' + suffix;
  ctx.guestName = ctx.secure ? '__Host-guest' : 'guest' + suffix;
  const sid=cookie(request,ctx.sidName);
  ctx.user=null;
  if(/^[a-f0-9]{64}$/.test(sid)) {
    ctx.sid=await digest(sid);
    const stamp=now();
    const row=await db.prepare(`SELECT u.id,u.email,u.role,s.csrf,s.created FROM sessions s
      JOIN users u ON s.user_id=u.id WHERE token_hash=? AND s.last_seen>? AND s.created>?`)
      .bind(ctx.sid,stamp-IDLE,stamp-MAX_LIFE).first();
    if(row) {
      ctx.user={id:row.id,email:row.email,role:row.role};
      ctx.csrf=row.csrf;
      ctx.remaining=Math.min(IDLE,row.created+MAX_LIFE-stamp);
      // Background refresh must never count as interaction.
      const watching = ctx.method==='GET' && ctx.path==='/api/events' && new URL(request.url).searchParams.has('watch');
      if (!watching) await db.prepare('UPDATE sessions SET last_seen=? WHERE token_hash=?').bind(stamp,ctx.sid).run();
    } else {
      await db.prepare('DELETE FROM sessions WHERE token_hash=?').bind(ctx.sid).run();
    }
  }
  if(!ctx.user) {
    const guest=cookie(request,ctx.guestName);
    if(/^[a-f0-9]{64}$/.test(guest)) ctx.csrf=guest;
  }
}
export function bootstrap(ctx,data) {
  const needGuest=!ctx.csrf;
  if(needGuest) ctx.csrf=random();
  const response=ctx.json({...data,user:ctx.user,csrf:ctx.csrf,idleSeconds:ctx.remaining||IDLE});
  if(needGuest) response.headers.append('Set-Cookie',setCookie(ctx,ctx.guestName,ctx.csrf,MAX_LIFE));
  return response;
}
export function verifyWrite(ctx) {
  const {request,fail}=ctx;
  const origin=request.headers.get('Origin');
  if((origin && origin!==new URL(request.url).origin) || request.headers.get('Sec-Fetch-Site')==='cross-site') {
    fail(403,'Cross-site request denied.');
  }
  if(!ctx.user && !['/api/login','/api/register','/api/logout'].includes(ctx.path)) fail(401,'Sign in to continue.');
  if(!matches(request.headers.get('X-CSRF-Token'),ctx.csrf)) fail(403,'Reload the page and try again.');
  if(request.headers.get('Content-Type')?.split(';')[0].toLowerCase()!=='application/json') fail(415,'Expected JSON.');
}
export async function throttle(ctx,key,max) {
  const {db,fail}=ctx, stamp=now(), hash=await digest(key);
  const {hits}=await db.prepare(`INSERT INTO limits(bucket,hits,expires) VALUES(?,1,?)
    ON CONFLICT(bucket) DO UPDATE SET hits=CASE WHEN expires<=? THEN 1 ELSE hits+1 END,
    expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING hits`)
    .bind(hash,stamp+300,stamp,stamp).first();
  if(hits>max) fail(429,'Too many attempts. Try again in five minutes.');
}
export async function authenticate(ctx) {
  const {db,body,env,method,fail,path,json}=ctx;
  if(method!=='POST') fail(405,'Use POST.');
  if(path==='/api/logout') {
    if(ctx.sid) await db.prepare('DELETE FROM sessions WHERE token_hash=?').bind(ctx.sid).run();
    const res=json({ok:true});
    res.headers.append('Set-Cookie',setCookie(ctx,ctx.sidName,'',0));
    return res;
  }
  const email=typeof body.email==='string'?body.email.trim().toLowerCase():'';
  const password=body.password;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length>254 ||
     typeof password!=='string' || password.length<8 || password.length>128)
    fail(400,'Enter a valid email address and an 8–128 character password.');
  await throttle(ctx,'auth:'+ctx.ip,45);
  await throttle(ctx,'login:'+email,12);
  let user;
  if(path==='/api/register') {
    if(email.endsWith('@mutiara.test')) fail(400,'This domain is reserved for staff.');
    user=await account(db,email,password,'citizen',env.ITERATIONS);
    if(!user) fail(409,'An account already uses this email.');
  } else {
    const record=await db.prepare('SELECT * FROM users WHERE email=?').bind(email).first();
    const value=await passwordDigest(password,record?.salt||random(),record?.iterations||env.ITERATIONS);
    if(!record || !matches(value,record.digest)) fail(401,'Email or password is incorrect.');
    user={id:record.id,email,role:record.role};
  }
  const token=random(), csrf=random(), stamp=now();
  await db.batch([
    db.prepare('DELETE FROM sessions WHERE token_hash=? OR last_seen<=? OR created<=?').bind(ctx.sid||'',stamp-IDLE,stamp-MAX_LIFE),
    db.prepare('DELETE FROM limits WHERE expires<=?').bind(stamp),
    db.prepare('INSERT INTO sessions(token_hash,user_id,csrf,created,last_seen) VALUES(?,?,?,?,?)')
      .bind(await digest(token),user.id,csrf,stamp,stamp)
  ]);
  const response=json({user,csrf});
  response.headers.append('Set-Cookie',setCookie(ctx,ctx.sidName,token,MAX_LIFE));
  return response;
}
