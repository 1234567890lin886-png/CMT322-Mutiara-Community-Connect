// A small D1-compatible adapter so local tests and the Worker run the same SQL.
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';

export function localDatabase(filename) {
  const sql = new DatabaseSync(filename);
  sql.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL;');
  try {
    upgrade(sql, filename);
  } catch (error) {
    sql.close();
    throw error;
  }
  return sqliteAdapter(sql);
}

// Also used to exercise the migration journal in isolation, without local schema repairs.
export function sqliteAdapter(sql) {
  function prepare(query) {
    const stmt=sql.prepare(query);
    function bind(...args) {
      function run() {
        const res=stmt.run(...args);
        return {success:true,meta:{changes:res.changes,last_row_id:res.lastInsertRowid},results:[]};
      }
      return {bind,execute:run,run:async()=>run(),
        first:async key=>{const row=stmt.get(...args);return (key?row?.[key]:row)??null;},
        all:async ()=>({results:stmt.all(...args),success:true})};
    }
    return bind();
  }
  return {prepare,close:()=>sql.close(),async batch(statements){
    sql.exec('BEGIN IMMEDIATE');
    try{
      const replies=statements.map(s=>s.execute());
      sql.exec('COMMIT');
      return replies;
    }catch(error){sql.exec('ROLLBACK');throw error;}
  }};
}

// The original release and the Review branch used different event schemas.
// Only add fields that are absent. Never replace a registration or replay seeds.
function upgrade(sql, filename) {
  const columns = () => new Set(sql.prepare('PRAGMA table_info(events)').all().map(c => c.name));
  const hasTable = name => !!sql.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(name);
  const previous = columns();
  const applied = name => hasTable('setup') && sql.prepare("SELECT 1 FROM setup WHERE name=?").get(name);
  const needsCompatibility = !applied('briefing-compat-v1');
  if (filename !== ':memory:' && previous.size &&
      (needsCompatibility || !previous.has('station') || !previous.has('speaker') || !hasTable('event_feedback') || !previous.has('details') || !hasTable('event_messages'))) {
    // SQLite includes the current WAL contents, even when other readers are open.
    sql.prepare('VACUUM INTO ?').run(filename + '.before-upgrade-' + Date.now() + '.sqlite');
  }
  sql.exec('BEGIN IMMEDIATE');
  try {
    for (const part of ['auth','catalog','tickets','events']) {
      sql.exec(readFileSync(new URL('../server/'+part+'.sql',import.meta.url),'utf8'));
    }
    const fields = columns();
    if (!fields.has('speaker')) {
      sql.exec("ALTER TABLE events ADD COLUMN speaker TEXT NOT NULL DEFAULT ''");
      if (fields.has('details')) {
        sql.exec(`UPDATE events SET speaker=json_extract(details,'$.speaker')
          WHERE json_type(details,'$.speaker')='text'`);
      }
    }
    if (!fields.has('station')) {
      sql.exec(readFileSync(new URL('../drizzle/0001_station.sql',import.meta.url),'utf8'));
      if (fields.has('details')) {
        sql.exec(`UPDATE events SET station=COALESCE((
          SELECT id FROM catalog WHERE kind='stations' AND id=json_extract(events.details,'$.station')
        ), '') WHERE json_type(details,'$.station') IS NOT NULL`);
      }
    }
    if (hasTable('event_reviews') && !sql.prepare("SELECT 1 FROM setup WHERE name='import-reviews-v1'").get()) {
      // Older reviews belong to a registration. Retain the source rows and
      // prefer a previously saved Enhanced rating for the same attendee.
      sql.exec(`INSERT INTO event_feedback(id,event_id,user_id,rating,comment)
        SELECT 'review-' || r.id,r.event_id,r.user_id,v.score,v.comment
        FROM event_reviews v JOIN event_registrations r ON v.registration_id=r.id
        WHERE 1 ON CONFLICT(event_id,user_id) DO NOTHING;
        INSERT INTO setup(name) VALUES('import-reviews-v1');`);
    }
    // The Review branch already has some columns and notification triggers.
    if (!sql.prepare("SELECT 1 FROM setup WHERE name='briefings-p1'").get()) {
      const migration=readFileSync(new URL('../drizzle/0002_briefings.sql',import.meta.url),'utf8');
      const [details,profile,...notifications]=migration.split('--> statement-breakpoint');
      if (!fields.has('details')) sql.exec(details);
      if (!sql.prepare("SELECT 1 FROM pragma_table_info('event_registrations') WHERE name='profile'").get()) sql.exec(profile);
      sql.exec('DROP TRIGGER IF EXISTS event_changed');
      for (const statement of notifications) sql.exec(statement);
      sql.exec("INSERT INTO setup VALUES('briefings-p1')");
    }
    if (needsCompatibility) {
      sql.exec(readFileSync(new URL('../drizzle/0003_legacy_briefings.sql',import.meta.url),'utf8'));
      sql.exec("INSERT INTO setup VALUES('briefing-compat-v1')");
    }
    sql.exec('COMMIT');
  } catch (error) {
    sql.exec('ROLLBACK');
    throw error;
  }
}
