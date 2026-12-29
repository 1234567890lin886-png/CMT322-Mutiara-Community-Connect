// Private, per-briefing list. Only the organiser can read request text.
// Recompute confirmed seats at write time in case someone cancelled a booking.
const confirmed = `SELECT id FROM event_registrations WHERE event_id = ? ORDER BY id
  LIMIT COALESCE((SELECT capacity FROM events WHERE id = ?), 0)`;
const hasNeeds = "length(trim(json_extract(profile, '$.needs'))) > 0";

export async function accessRequests({user, db, method, body, json, fail}, eventId, registrationId) {
  if (!user) fail(401,'Sign in first.');
  if (user.role !== 'admin') fail(403,'Administrator access required.');
  if (method === 'GET' && !registrationId) {
    const {results} = await db.prepare(`SELECT id, name, json_extract(profile,'$.needs') AS request,
        COALESCE(json_extract(profile,'$.needsHandled'),0) AS handled
      FROM event_registrations WHERE id IN (${confirmed}) AND ${hasNeeds}
      ORDER BY handled, id`).bind(eventId,eventId).all();
    return json({requests:results.map(row=>({...row,handled:!!row.handled}))});
  }
  if (method !== 'POST' || !registrationId) fail(405,'Unsupported request action.');
  if (typeof body?.handled !== 'boolean') fail(400,'Choose a valid request status.');
  const result = await db.prepare(`UPDATE event_registrations
    SET profile=json_set(profile,'$.needsHandled',?)
    WHERE id=? AND id IN (${confirmed}) AND ${hasNeeds}`)
    .bind(Number(body.handled),registrationId,eventId,eventId).run();
  if (!result.meta.changes) fail(404,'Request no longer available.');
  return json({ok:true});
}
