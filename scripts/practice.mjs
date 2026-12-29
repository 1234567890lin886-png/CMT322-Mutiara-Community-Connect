import {randomUUID} from 'node:crypto';

// Only called by the isolated rehearsal. Never clear or reschedule an existing booking.
export async function practiceSlot(db,now=Date.now()) {
  const time=minutes=>new Date(now+(480+minutes)*60000).toISOString().slice(0,16);
  const slot=await db.prepare(`SELECT id FROM events e
    WHERE (id='practice' OR id LIKE 'practice-%') AND capacity=1
      AND starts_at<=? AND ends_at>=?
      AND NOT EXISTS (SELECT 1 FROM event_registrations WHERE event_id=e.id AND checked_in_at IS NOT NULL)
    ORDER BY ends_at DESC LIMIT 1`).bind(time(0),time(15)).first();
  if(slot) return slot.id;
  const id=await db.prepare("SELECT id FROM events WHERE id='practice'").first()
    ? 'practice-'+randomUUID() : 'practice';
  const details=JSON.stringify({
    fields:{participant:'required',area:'off',needs:'optional'},
    speaker:'Community engagement team',
    program:time(0).slice(11)+' Welcome | Meet the team\n'+time(30)+' Q&A | Ask the speakers about your route.',
    question:'Where is check-in?',answer:'Use the entrance on Level 2.'
  });
  await db.prepare(`INSERT INTO events(id,title,starts_at,ends_at,capacity,station,location,agenda,details)
    VALUES(?,?,?,?,1,'komtar','Komtar, Level 2',?,?)`)
    .bind(id,'Practice · One-seat briefing',time(0),time(120),
      'Fictional rehearsal for registration, waiting list promotion and check-in.',details).run();
  return id;
}
