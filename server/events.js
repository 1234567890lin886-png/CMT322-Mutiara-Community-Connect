import {eventDetails,registrationProfile} from './briefing-fields.js';
import {accessRequests} from './access-requests.js';
const EARLY_MINUTES = 30;
const utc = ms => new Date(ms).toISOString().slice(0,19).replace('T',' ');
const myt = ms => new Date(ms + 8*3600000).toISOString().slice(0,16);
const opensAt = start => myt(Date.parse(start+'+08:00') - EARLY_MINUTES*60000);

// A registration's position determines its seat. Cancelling promotes the next person
// automatically, without separate seat counters or a race between writers.
const schedule = `
  WITH queue AS (
    SELECT *, row_number() OVER (PARTITION BY event_id ORDER BY id) AS position
    FROM event_registrations
  ), counts AS (
    SELECT q.event_id, COUNT(*) AS total, COUNT(q.checked_in_at) AS attended,
      SUM(q.position<=e.capacity AND json_extract(q.profile,'$.participant')='student') AS students,
      SUM(q.position<=e.capacity AND json_extract(q.profile,'$.participant')='resident') AS residents,
      SUM(q.position<=e.capacity AND json_extract(q.profile,'$.participant')='business') AS businesses,
      SUM(q.position<=e.capacity AND json_extract(q.profile,'$.participant')='other') AS others,
      SUM(q.position<=e.capacity AND length(trim(json_extract(q.profile,'$.needs')))>0) AS requests,
      SUM(q.position<=e.capacity AND length(trim(json_extract(q.profile,'$.needs')))>0
        AND COALESCE(json_extract(q.profile,'$.needsHandled'),0)=0) AS pending
    FROM queue q JOIN events e ON e.id=q.event_id GROUP BY q.event_id
  ), ratings AS (
    SELECT f.event_id, COUNT(*) AS ratingCount, SUM(f.rating) AS ratingSum
    FROM event_feedback f
    JOIN event_registrations a ON a.event_id=f.event_id AND a.user_id=f.user_id
    JOIN events b ON b.id=f.event_id
    WHERE a.checked_in_at IS NOT NULL AND b.ends_at<=?
      AND strftime('%Y-%m-%dT%H:%M',f.created_at,'+8 hours')>=b.ends_at
      AND f.created_at>=a.checked_in_at
    GROUP BY f.event_id
  )
  SELECT e.*, c.requests, c.pending, COALESCE(c.total,0) AS total,
    COALESCE(c.attended,0) AS attended, COALESCE(r.ratingCount,0) AS ratingCount,
    r.ratingSum, c.students,c.residents,c.businesses,c.others, q.name, q.position, q.code, q.checked_in_at AS checkedInAt,
    CASE WHEN length(trim(json_extract(q.profile,'$.needs')))>0 AND q.position<=e.capacity
      THEN COALESCE(json_extract(q.profile,'$.needsHandled'),0) END AS needsHandled,
    mf.rating AS myRating, mf.comment AS myComment
  FROM events e
  LEFT JOIN counts c ON c.event_id = e.id
  LEFT JOIN ratings r ON r.event_id = e.id
  LEFT JOIN queue q ON q.event_id = e.id AND q.user_id = ?
  LEFT JOIN event_feedback mf ON mf.event_id = e.id AND mf.user_id = ?
  ORDER BY e.starts_at, e.title`;

function validDate(value, time = false) {
  const stamp = time ? value : value + 'T00:00';
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(stamp)) return false;
  const date = new Date(stamp + 'Z');
  return Number.isFinite(+date) && date.toISOString().slice(0,16) === stamp;
}

function passCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(10)),
    b => b.toString(16).padStart(2,'0')).join('').toUpperCase();
}

export async function events({path, method, user, db, json, fail, body = {}}) {
  const staff = ['reviewer','admin'].includes(user?.role);
  const stamp = Date.now(), now = myt(stamp);
  const access = path.match(/^\/api\/events\/([a-z0-9-]+)\/requests(?:\/([1-9]\d*))?$/);
  if (access) return accessRequests({user,db,method,body,json,fail},access[1],access[2]);
  const stmt = (sql, ...params) => db.prepare(sql).bind(...params);

  if (method === 'GET' && path === '/api/events') {
    const uid = user?.id ?? null;
    const [rows, tasks, messages] = await Promise.all([
      stmt(schedule, now, uid, uid).all(),
      staff ? db.prepare('SELECT id, event_id AS eventId, title, owner, due, status FROM event_tasks ORDER BY due, title').all() : null,
      user?.role==='citizen' ? stmt(`SELECT id,event_id AS eventId,kind,created
        FROM event_messages WHERE user_id=? ORDER BY id DESC LIMIT 100`,uid).all() : null
    ]);
    const list=rows.results.map(row=>{
      const {name,position,code,checkedInAt,total,attended,ratingCount,ratingSum,myRating,myComment,
        students,residents,businesses,others,requests,pending,needsHandled}=row;
      // Original databases have no speaker column. Only expose the public event fields.
      const {id,title,location,starts_at:startsAt,ends_at:endsAt,agenda,announcement,station,capacity}=row;
      const {speaker=row.speaker || '',...details}=JSON.parse(row.details);
      const e={id,title,location,startsAt,endsAt,agenda,announcement,station,capacity,speaker,details};
      const confirmed=Math.min(total,e.capacity);
      const groups=[students,residents,businesses,others].map(n=>Number(n)||0);
      const open=e.endsAt>now;
      const checkinStartsAt=opensAt(startsAt);
      const checkinOpen=open && now>=checkinStartsAt;
      return {
        ...e,open,checkinStartsAt,checkinOpen,confirmed,waiting:Math.max(0,total-confirmed),
        ratingCount,avgRating:ratingCount ? Number((ratingSum/ratingCount).toFixed(1)) : null,
        ...(user?.role==='admin' ? {requests:requests||0,pending:pending||0} : {}),
        ...(staff ? {checkedIn:attended,ratingSum:ratingSum||0,
          groups:[...groups,confirmed-groups.reduce((a,b)=>a+b,0)]} : {}),
        registration:position ? {
          name,checkedInAt,needsHandled:needsHandled==null ? null : !!needsHandled,
          waitPosition:Math.max(0,position-e.capacity),
          code:position<=e.capacity ? code : null,
          canRate:!open && !!checkedInAt && position<=e.capacity,
          myRating:myRating??null,myComment:myComment||''
        }:null
      };
    });
    return json({viewer:uid,events:list,tasks:tasks?.results??[],messages:messages?.results??[]});
  }

  if (method !== 'POST') fail(405, 'Unsupported briefing action.');
  if (!user) fail(401, 'Sign in first.');
  const match = path.match(/^\/api\/events(?:\/([a-z0-9-]+)\/(register|cancel|checkin|edit|tasks|rate)(?:\/([a-z0-9-]+))?)?$/);
  if (!match || (match[3] && match[2] !== 'tasks')) fail(404, 'Unknown briefing action.');
  const [,id,action,taskId] = match;
  const field = (key, max, optional = false) => {
    const value = body?.[key] ?? '';
    if (typeof value !== 'string' || (!optional && !value.trim()) || value.trim().length > max ||
        /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(value)) {
      fail(400, `Invalid ${key}. Maximum length is ${max}.`);
    }
    return value.trim();
  };

  if (action === 'register' || action === 'cancel') {
    if (user.role !== 'citizen') fail(403, 'Use a citizen account to register.');
    if (action === 'register') {
      const name = field('name',80);
      const config=await stmt('SELECT details FROM events WHERE id=? AND ends_at>?',id,now).first();
      if (!config) fail(409,'Briefing unavailable or closed.');
      const profile=registrationProfile(JSON.parse(config.details),body,field,fail);
      // Bind the validated configuration to the write in case an editor just changed it.
      const result = await stmt(`INSERT INTO event_registrations(event_id, user_id, name, code, profile)
        SELECT id, ?, ?, ?, ? FROM events WHERE id = ? AND ends_at > ? AND details=?
        ON CONFLICT(event_id,user_id) DO NOTHING`, user.id,name,passCode(),profile,id,now,config.details).run();
      if (!result.meta.changes) fail(409,'Already registered or briefing changed. Refresh the schedule.');
      return json({ok:true}, 201);
    }
    const result = await stmt(`DELETE FROM event_registrations
      WHERE event_id = ? AND user_id = ? AND checked_in_at IS NULL
      AND EXISTS (SELECT 1 FROM events WHERE id = ? AND ends_at > ?)`, id, user.id, id, now).run();
    if (!result.meta.changes) fail(409, 'Unable to cancel. Refresh the schedule to check your registration.');
    return json({ok:true});
  }

  if (action === 'rate') {
    if (user.role !== 'citizen') fail(403, 'Use a citizen account to submit feedback.');
    const rating = Number(body?.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) fail(400, 'Choose a rating between 1 and 5.');
    const comment = field('comment', 300, true);
    const saved=await stmt(`INSERT INTO event_feedback(id,event_id,user_id,rating,comment,created_at)
      SELECT ?,r.event_id,r.user_id,?,?,? FROM event_registrations r JOIN events e ON e.id=r.event_id
      WHERE r.event_id=? AND r.user_id=? AND r.checked_in_at IS NOT NULL AND e.ends_at<=?
        AND r.id IN (SELECT id FROM event_registrations WHERE event_id=? ORDER BY id
          LIMIT (SELECT capacity FROM events WHERE id=?))
      ON CONFLICT(event_id,user_id) DO UPDATE SET
        rating=excluded.rating, comment=excluded.comment, created_at=excluded.created_at`,
      crypto.randomUUID(),rating,comment,utc(stamp),id,user.id,now,id,id).run();
    if (!saved.meta.changes) fail(403,'Only checked-in attendees may rate a completed briefing.');
    return json({ok:true, rating, comment}, 201);
  }

  if (!staff) fail(403, 'Committee access required.');
  if (action === 'checkin') {
    const code = field('code',40).replace(/[-\s]/g,'').toUpperCase();
    if (!/^[0-9A-F]{20}$/.test(code)) fail(400, 'Enter the 20-character code on the pass.');
    // Registration can open well before check-in. Keep the time and seat checks atomic.
    const latestStart = myt(stamp + EARLY_MINUTES*60000);
    const record = await stmt(`UPDATE event_registrations
      SET checked_in_at = ?, checked_in_by = ?
      WHERE event_id = ? AND code = ? AND checked_in_at IS NULL AND id IN (
        SELECT id FROM event_registrations WHERE event_id = ? ORDER BY id
        LIMIT COALESCE((SELECT capacity FROM events WHERE id = ? AND starts_at <= ? AND ends_at > ?),0)
      ) RETURNING name, checked_in_at AS checkedInAt`,
      utc(stamp),user.id,id,code,id,id,latestStart,now).first();
    if (!record) {
      const future = await stmt('SELECT starts_at FROM events WHERE id=? AND starts_at>?',id,latestStart).first();
      if (future) fail(409,'Check-in opens at '+opensAt(future.starts_at).replace('T',' ')+' MYT.');
      const prior = await stmt('SELECT checked_in_at FROM event_registrations WHERE event_id = ? AND code = ?', id, code).first();
      if (prior?.checked_in_at) fail(409, 'This pass has already been checked in.');
      fail(404, 'No valid pass for this briefing. Check the code and session.');
    }
    return json(record);
  }

  if (action === 'tasks') {
    const status = field('status',5);
    if (!['todo','doing','done'].includes(status)) fail(400, 'Choose a valid task status.');
    if (taskId) {
      const result = await stmt('UPDATE event_tasks SET status = ? WHERE id = ? AND event_id = ?',status,taskId,id).run();
      if (!result.meta.changes) fail(404, 'Task not found.');
      return json({ok:true});
    }
    const due = field('due',10);
    if (!validDate(due)) fail(400, 'Choose a valid due date.');
    const key = crypto.randomUUID();
    const result = await stmt(`INSERT INTO event_tasks(id,event_id,title,owner,due,status)
      SELECT ?,id,?,?,?,? FROM events WHERE id = ?`,
      key,field('title',140),field('owner',80),due,status,id).run();
    if (!result.meta.changes) fail(404, 'Briefing not found.');
    return json({id:key},201);
  }

  if (user.role !== 'admin') fail(403, 'Administrator access required.');
  const start = field('startsAt',16), end = field('endsAt',16);
  if (!validDate(start,true) || !validDate(end,true) || end <= start) {
    fail(400, 'Choose valid times. The end must be after the start.');
  }
  const capacity = body.capacity;
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 5000) fail(400, 'Choose a capacity from 1 to 5000.');
  // Older clients can edit a briefing without clearing its mapped station.
  const station = action === 'edit' && body.station === undefined ? null : field('station',80,true);
  if (station && !await stmt("SELECT 1 FROM catalog WHERE kind='stations' AND id=?",station).first()) {
    fail(400,'Choose a valid station.');
  }
  const prior=action==='edit' ? await stmt('SELECT details FROM events WHERE id=?',id).first() : null;
  const details=eventDetails(body,field,fail,start,end,JSON.parse(prior?.details||'{}'));
  const values = [field('title',100), field('location',160), start, end,
    field('agenda',1200), field('announcement',600,true), station, capacity, details];
  if (action === 'edit') {
    // Freeze the schedule after the first admission, preserving attendance and ratings.
    const result = await stmt(`UPDATE events SET title=?, location=?, starts_at=?, ends_at=?,
      agenda=?, announcement=?, station=COALESCE(?,station), capacity=?, details=? WHERE id=?
      AND ? >= MIN(capacity,(SELECT COUNT(*) FROM event_registrations WHERE event_id=?))
      AND ((starts_at=? AND ends_at=?) OR NOT EXISTS
        (SELECT 1 FROM event_registrations WHERE event_id=? AND checked_in_at IS NOT NULL))`,
      ...values,id,capacity,id,start,end,id).run();
    if (!result.meta.changes) fail(409, 'Keep all confirmed seats. Times are locked after the first check-in.');
    return json({id});
  }
  const key = crypto.randomUUID();
  await stmt(`INSERT INTO events(title,location,starts_at,ends_at,agenda,announcement,station,capacity,details,id)
    VALUES (?,?,?,?,?,?,?,?,?,?)`, ...values,key).run();
  return json({id:key},201);
}
