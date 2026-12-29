export function eventFixtures(db) {
  return [
    db.prepare(`INSERT OR IGNORE INTO events (id, title, location, starts_at, ends_at, agenda, announcement, details, station, capacity) VALUES
  ('komtar', 'Komtar road changes', 'Community room, Level 2, Komtar', '2027-01-09T10:00', '2027-01-09T11:30',
   'Review the temporary bus stop on Jalan Penang, walk through the proposed detour and ask the traffic team about your route.',
   'Use the lift by the east entrance. A step-free route leads to the briefing room.',
   json_object('speaker','Traffic Coordination Team · George Town Sector'), 'komtar', 36),
  ('usm', 'Night works near USM', 'Gelugor community hall, Jalan Universiti', '2027-01-16T19:00', '2027-01-16T20:00',
   'See the overnight lifting schedule and discuss noise controls and access to the campus gates with the site team.',
   'Bring your questions about late bus services. The transport team will join the discussion.',
   json_object('speaker','Site Engineering & Transport Liaison · Gelugor / USM'), 'usm', 24),
  ('bayan-baru', 'Access to shops in Bayan Baru', 'Meeting room B, Bayan Baru market', '2027-01-23T14:00', '2027-01-23T15:30',
   'Mark delivery points on a street plan and review temporary walkways with local traders and residents.',
   'Meet at the north entrance for a guided walk after the discussion.',
   json_object('speaker','Community Outreach & Trader Liaison Team'), 'bayan-baru', 12)`),
    db.prepare(`INSERT OR IGNORE INTO event_tasks (id, event_id, title, owner, due, status) VALUES
  ('komtar-route', 'komtar', 'Check the lift route and place direction signs', 'Venue team', '2027-01-08', 'doing'),
  ('komtar-map', 'komtar', 'Print detour maps for the Q&A', 'Traffic team', '2027-01-07', 'todo'),
  ('usm-audio', 'usm', 'Test the microphones', 'Venue team', '2027-01-15', 'todo'),
  ('bayan-walk', 'bayan-baru', 'Confirm the walking route with stallholders', 'Outreach team', '2027-01-20', 'todo')`)
  ];
}

// Populate only unedited examples from the original local release.
export function briefingExamples(db) {
  const examples = [
    ['komtar','2027-01-09T10:00','11:30','10:10','11:10','Bus diversions','Compare the old and temporary stops on Jalan Penang.',
      'Is the meeting room step-free?', 'Yes. Use the lift at the east entrance.', 'required','optional','optional'],
    ['usm','2027-01-16T19:00','20:00','19:10','19:45','Campus access','Plan a late return to campus during lifting work.',
      'Can students attend?', 'Yes. Bring questions about late buses or campus gates.', 'optional','off','off'],
    ['bayan-baru','2027-01-23T14:00','15:30','14:10','15:10','Market access','Trace a delivery route with the local traders.',
      'Where does the walk start?', 'Meet at the market entrance after the discussion.', 'required','required','off']
  ];
  return examples.map(([id,start,end,main,close,topic,description,question,answer,participant,area,needs])=>
    db.prepare("UPDATE events SET details=json_patch(details,?) WHERE id=? AND starts_at=? AND ends_at=? AND json_remove(details,'$.speaker')='{}'")
      .bind(JSON.stringify({program:[start.slice(11)+' Welcome | Meet the team',main+' '+topic+' | '+description,
        close+' Q&A | Ask the speakers about your route.'].join('\n'),question,answer,fields:{participant,area,needs}}),
        id,start,start.slice(0,11)+end));
}
