// Case ownership and update versions are stored separately from the timeline.
// Identity, timestamps and status are always assigned on the server.
const reporterRoles = ['Resident', 'Commuter', 'Local Business Owner', 'Other Public'];
const departments = ['', 'engineering', 'traffic', 'site'];
const stages = ['Submitted', 'Verification', 'Agency coordination', 'Completed'];
const categories = new Map([
  ['封路标志不清', 'Road closure signs'],
  ['人行道受阻', 'Pedestrian route'],
  ['商铺入口被挡', 'Shop access'],
  ['施工噪音与粉尘', 'Noise and dust'],
  ['安全隐患', 'Safety hazard'],
]);
const urgencies = new Map([
  ['一般咨询', 'General'],
  ['中度影响', 'Moderate'],
  ['紧急安全问题', 'Urgent'],
]);

function publicView(row, staff) {
  const data = JSON.parse(row.data);
  // Example cases also appear before login. Never expose reporter details there.
  if (row.example && !staff) {
    delete data.name;
    delete data.contact;
    delete data.photo;
    delete data.landmark;
  }
  return { ...data, id: row.id, version: row.version, isExample: Boolean(row.example) };
}

function readText(value, field, max, fail, min = 1) {
  if (typeof value !== 'string' || /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(value)) {
    fail(400, 'Invalid ' + field + '.');
  }
  const text = value.trim();
  if (text.length < min || text.length > max) {
    fail(400, 'Use ' + min + ' to ' + max + ' characters for ' + field + '.');
  }
  return text;
}

function checkPhoto(value, fail) {
  if (value === undefined || value === '') return '';
  const prefix = 'data:image/jpeg;base64,';
  if (typeof value !== 'string' || !value.startsWith(prefix) || value.length > 700000) {
    fail(400, 'Choose a smaller JPEG photo.');
  }
  const encoded = value.slice(prefix.length);
  if (encoded.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
    fail(400, 'Invalid photo encoding.');
  }
  const image = atob(encoded);
  if (image.length < 32 || !image.startsWith('\xff\xd8\xff') || !image.endsWith('\xff\xd9')) {
    fail(400, 'Invalid JPEG file.');
  }
  return value;
}

async function submitCase({ db, body, user, json, fail }) {
  if (user.role !== 'citizen') fail(403, 'Sign in as a citizen to report an issue.');
  const { role, category, urgency } = body;
  if (!reporterRoles.includes(role) || !categories.has(category) || !urgencies.has(urgency)) {
    fail(400, 'Choose a valid role, category and urgency.');
  }
  const name = readText(body.name, 'name', 100, fail);
  const contact = readText(body.contact, 'contact', 254, fail);
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
  const phone = /^\+?[0-9 ()-]{8,18}$/.test(contact) && contact.replace(/\D/g, '').length >= 8;
  if (!phone && !email) fail(400, 'Enter a valid email address or phone number.');
  const station = readText(body.station, 'station', 60, fail);
  if (station !== 'other' && !await db.prepare(
    "SELECT id FROM catalog WHERE kind = 'stations' AND id = ?"
  ).bind(station).first()) fail(400, 'Select a station or choose Other.');
  // The form permits an unlisted road at any station.
  const road = readText(body.road, 'road', 160, fail);
  const landmark = readText(body.landmark, 'landmark', 160, fail);
  const incidentAt = readText(body.incidentAt, 'incident time', 16, fail);
  const instant = new Date(incidentAt + ':00Z');
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(incidentAt) ||
      !Number.isFinite(instant.getTime()) || instant.toISOString().slice(0, 16) !== incidentAt) {
    fail(400, 'Enter a valid incident date and time.');
  }
  const description = readText(body.description, 'description', 1000, fail, 15);
  const photo = checkPhoto(body.photo, fail);
  const created = new Date().toISOString();
  const year = new Date(Date.now() + 8 * 3600000).getUTCFullYear(); // MYT
  for (let attempt = 0; attempt < 3; attempt++) {
    const number = crypto.getRandomValues(new Uint32Array(1))[0];
    const id = 'LRT-' + year + '-' + String(number).padStart(10, '0');
    const data = {
      id, name, contact, role, station, road, landmark, incidentAt, category, urgency,
      description, photo, created, status: 0, department: '', assignments: [],
      events: [{ time: created, reply: '反馈已提交。' }, null, null, null],
    };
    const insert = await db.prepare(
      'INSERT INTO tickets(id,owner_id,data) VALUES (?,?,?) ON CONFLICT(id) DO NOTHING'
    ).bind(id, user.id, JSON.stringify(data)).run();
    if (insert.meta.changes) return json({ ticket: { ...data, version: 0, isExample: false } }, 201);
  }
  fail(503, 'Could not allocate a case number. Please try again.');
}

async function updateCase({ body, user, db, fail, json }, id) {
  const row = await db.prepare('SELECT id,version,data,example FROM tickets WHERE id = ?').bind(id).first();
  if (!row) fail(404, 'Case not found.');
  const ticket = JSON.parse(row.data);
  const { status, department, version } = body;
  const stale = 'Another reviewer updated this case. Refresh and try again.';
  if (!Number.isSafeInteger(version)) fail(400, 'A case version is required.');
  if (version !== row.version) fail(409, stale);
  if (ticket.status === 3) fail(409, 'Completed cases cannot be changed.');
  if (status !== ticket.status && status !== ticket.status + 1) fail(400, 'Advance one stage at a time.');
  if (!departments.includes(department)) fail(400, 'Select a valid department.');
  const changed = department !== (ticket.department || '');
  const reply = readText(body.reply, 'progress update', 300, fail, 0);
  if ((reply || status !== ticket.status || !changed) && reply.length < 10) {
    fail(400, 'Write a progress update of at least 10 characters.');
  }
  const time = new Date().toISOString();
  if (changed) {
    ticket.department = department;
    ticket.assignments = [...(ticket.assignments || []), { time, department }];
  }
  if (reply) {
    const prior = ticket.events[status];
    const updates = prior ? [...(prior.updates || []), { time: prior.time, reply: prior.reply }] : [];
    ticket.events[status] = { time, reply, updates };
    ticket.status = status;
  }
  ticket.updated = time;
  // The database checks the version as part of the write to prevent lost updates.
  const result = await db.prepare(
    'UPDATE tickets SET data = ?, updated_by = ?, version = version + 1 WHERE id = ? AND version = ?'
  ).bind(JSON.stringify(ticket), user.id, id, version).run();
  if (!result.meta.changes) fail(409, stale);
  return json({ ticket: { ...ticket, version: version + 1, isExample: Boolean(row.example) } });
}

function csvCell(value) {
  const text = String(value ?? '');
  const safe = /^\s*[=+\-@]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

async function exportCases(db) {
  // Keep private contact details, free-text descriptions and attachments out of reports.
  const { results } = await db.prepare([
    'SELECT id, example,',
    "json_extract(data,'$.station') AS station, json_extract(data,'$.category') AS category,",
    "json_extract(data,'$.urgency') AS urgency, json_extract(data,'$.status') AS status,",
    "json_extract(data,'$.department') AS department, json_extract(data,'$.created') AS created,",
    "json_extract(data,'$.updated') AS updated FROM tickets ORDER BY created DESC",
  ].join(' ')).all();
  const rows = [
    ['Case ID', 'Example', 'Station', 'Category', 'Urgency', 'Stage', 'Department', 'Created (ISO)', 'Updated (ISO)'],
    ...results.map(row => [
      row.id, row.example ? 'Yes' : 'No', row.station, categories.get(row.category), urgencies.get(row.urgency),
      stages[row.status], row.department || 'Unassigned', row.created, row.updated,
    ]),
  ];
  const csv = rows.map(row => row.map(csvCell).join(',')).join('\r\n');
  return new Response('\uFEFF' + csv + '\r\n', { headers: {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': 'attachment; filename="mutiara-cases.csv"',
    'Cache-Control': 'private, no-store',
  } });
}

export async function tickets(ctx) {
  const { path, method, user, db, json, fail, body } = ctx;
  const staff = user?.role === 'admin' || user?.role === 'reviewer';
  if (path === '/api/tickets' && method === 'GET') {
    const select = 'SELECT id,version,data,example FROM tickets';
    const query = staff ? db.prepare(select) :
      db.prepare(select + ' WHERE example = 1 OR owner_id = ?').bind(user?.id ?? null);
    const { results } = await query.all();
    return json({ tickets: results.map(row => publicView(row, staff)) });
  }
  if (!user) fail(401, 'Please sign in.');
  if (method === 'POST' || method === 'PATCH') {
    if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'Provide case details.');
  }
  if (path === '/api/tickets' && method === 'POST') return submitCase(ctx);
  if (!staff) fail(403, 'This action requires a reviewer or administrator.');
  if (path === '/api/tickets/export.csv' && method === 'GET') return exportCases(db);
  const match = /^\/api\/tickets\/(LRT-\d{4}-\d+)$/.exec(path);
  if (match && method === 'PATCH') return updateCase(ctx, match[1]);
  fail(404, 'Case route not found.');
}
