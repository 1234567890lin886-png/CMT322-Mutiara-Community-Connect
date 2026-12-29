// Existing databases retain their original rowids, so use line codes for display order.
export async function getCatalog(db) {
  const data = {stations: [], roads: [], notices: [], pedestrian: [], businesses: []};
  const {results} = await db.prepare('SELECT kind, id, data FROM catalog ORDER BY rowid').all();
  for (const row of results) data[row.kind].push({...JSON.parse(row.data), id: row.id});
  data.stations.sort((a,b) => a.code.localeCompare(b.code));
  data.roads.sort((a,b) => a.name.localeCompare(b.name));
  return data;
}

const levels = {low: '低度影响', medium: '中度影响', high: '高优先级'};
const impactTypes = ['Road Closure', 'Lane Reduction', 'Night Works'];

// Use a strict, explicit projection so the client cannot set ids or inject new properties.
async function validate({db, body, fail}, kind) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'Expected a JSON object.');

  function text(field, limit, value = body[field]) {
    if (typeof value !== 'string' || !value.trim()) fail(400, 'Missing value for ' + field + '.');
    const trimmed = value.trim();
    if (trimmed.length > limit || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(trimmed)) {
      fail(400, 'Invalid value for ' + field + ' (maximum ' + limit + ' characters).');
    }
    return trimmed;
  }
  function choice(field, options) {
    if (!options.includes(body[field])) fail(400, 'Invalid option for ' + field + '.');
    return body[field];
  }
  function dateTime(field) {
    const value = text(field, 16);
    // Datetimes describe Malaysian wall time. UTC is used only for calendar validation.
    const date = new Date(value + ':00Z');
    if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value) || !Number.isFinite(date.getTime()) ||
        date.getUTCFullYear() < 1000 || date.getUTCFullYear() > 9998 ||
        date.toISOString().slice(0, 16) !== value) fail(400, 'Invalid date or time for ' + field + '.');
    return value;
  }

  const station = text('station', 80);
  const match = await db.prepare("SELECT data FROM catalog WHERE kind = 'stations' AND id = ?")
    .bind(station).first();
  if (!match) fail(400, 'Choose a valid station.');
  if (kind === 'businesses') {
    return {station, name: text('name', 120), kind: text('kind', 100), place: text('place', 160),
      parking: text('parking', 240), walk: text('walk', 800)};
  }
  const title = text('title', 160);
  if (kind === 'pedestrian') {
    const item = {station, title, place: text('place', 160), description: text('description', 800),
      accessible: text('accessible', 180), lighting: text('lighting', 180), marshal: text('marshal', 180)};
    for (const [field, limit] of Object.entries({original: 240, alternative: 400, distance: 80, period: 180})) {
      if (body[field] !== undefined && body[field] !== '') item[field] = text(field, limit);
    }
    return item;
  }

  const road = text('road', 160);
  if (road !== JSON.parse(match.data).road) {
    const known = await db.prepare("SELECT id FROM catalog WHERE kind = 'roads' AND json_extract(data, '$.station') = ? AND json_extract(data, '$.name') = ?")
      .bind(station, road).first();
    if (!known) fail(400, 'Choose a road that belongs to this station.');
  }
  const start = dateTime('start');
  const end = dateTime('end');
  if (end <= start) fail(400, 'End must be later than start.');
  // The public schedule expands one window per day; cap oversized recurrences.
  if (Date.parse(end + 'Z') - Date.parse(start + 'Z') > 366 * 86400000) {
    fail(400, 'A notice can cover at most 366 days.');
  }
  if (!Array.isArray(body.route) || body.route.length < 1 || body.route.length > 10) {
    fail(400, 'Provide between 1 and 10 diversion steps.');
  }
  const route = body.route.map(step => text('route', 300, step));
  const level = choice('level', Object.keys(levels));
  return {station, title, road, start, end, level, levelText: levels[level], route,
    type: choice('type', impactTypes), period: choice('period', ['day', 'night']),
    people: text('people', 200), detail: text('detail', 800)};
}

export async function catalog(ctx) {
  const {path, method, user, db, json, fail} = ctx;
  if (method === 'GET' && path === '/api/catalog') return json(await getCatalog(db));
  if (!user) fail(401, 'Sign in to manage community updates.');
  if (user.role !== 'admin') fail(403, 'An administrator account is required.');
  const route = /^\/api\/catalog\/(notices|pedestrian|businesses)(?:\/([a-zA-Z0-9_-]{1,80}))?$/.exec(path);
  if (!route) fail(404, 'Content type not found.');
  const [, kind, id] = route;
  if (!id && method === 'POST') {
    const item = {...await validate(ctx, kind), updatedAt: new Date().toISOString(), id: crypto.randomUUID()};
    await db.prepare('INSERT INTO catalog (kind, id, data) VALUES (?, ?, ?)')
      .bind(kind, item.id, JSON.stringify(item)).run();
    return json({item}, 201);
  }
  if (id && method === 'PUT') {
    const item = {...await validate(ctx, kind), updatedAt: new Date().toISOString(), id};
    const result = await db.prepare('UPDATE catalog SET data = ? WHERE kind = ? AND id = ?')
      .bind(JSON.stringify(item), kind, id).run();
    if (!result.meta.changes) fail(404, 'This record no longer exists. Reload the page.');
    return json({item});
  }
  if (id && method === 'DELETE') {
    const result = await db.prepare('DELETE FROM catalog WHERE kind = ? AND id = ?').bind(kind, id).run();
    if (!result.meta.changes) fail(404, 'This record no longer exists. Reload the page.');
    return json({id});
  }
  fail(405, 'Method not allowed.');
}
