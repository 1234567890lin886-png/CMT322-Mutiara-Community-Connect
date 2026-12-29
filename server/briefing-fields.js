// Per-event registration settings. Only enabled fields enter the database.
const limits = {participant:20,area:80,needs:250};
const categories = ['student','resident','business','other'];

export function eventDetails(body,field,fail,start,end,old = {}) {
  const config = {...old};
  for (const [key,limit] of Object.entries({speaker:160,bio:400,question:180,answer:600,program:1800})) {
    if (key in body) config[key] = field(key,limit,true);
  }
  if (!!config.question !== !!config.answer) fail(400,'Supply both a question and an answer.');
  const fields = {...old.fields};
  for (const key of Object.keys(limits)) {
    const value = body[key+'Mode'] ?? fields[key] ?? 'off';
    if (!['off','optional','required'].includes(value)) fail(400,'Invalid form field setting.');
    fields[key]=value;
  }
  config.fields = fields;
  // Each line is an MYT start time, title and optional description separated by |.
  // Times on subsequent days may use a full local timestamp.
  let last='';
  const lines = (config.program || '').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  if (lines.length>20) fail(400,'Use no more than 20 agenda entries.');
  for (const line of lines) {
    const match = line.match(/^(?:(\d{4}-\d\d-\d\d)T)?([01]\d|2[0-3]):([0-5]\d)\s+([^|]+)(?:\|(.+))?$/);
    if (!match || !match[4].trim()) fail(400,'Use one entry per line, e.g. 10:00 Welcome | Meet the team.');
    const time = (match[1] || start.slice(0,10))+'T'+match[2]+':'+match[3];
    const date = new Date(time+'Z');
    if (!Number.isFinite(+date) || date.toISOString().slice(0,16)!==time || time<start || time>=end || time<=last)
      fail(400,'Agenda times must be in ascending order within the briefing.');
    last=time;
  }
  config.program=lines.join('\n');
  return JSON.stringify(config);
}

export function registrationProfile(config,body,field,fail) {
  const profile = {};
  for (const [key,max] of Object.entries(limits)) {
    const mode=config.fields?.[key] ?? 'off';
    if (mode==='off') {
      if (body[key]) fail(400,'The sign-up form has changed. Refresh and try again.');
      continue;
    }
    const value=field(key,max,mode!=='required');
    if (value && key==='participant' && !categories.includes(value)) fail(400,'Choose a participant category.');
    if (value) profile[key]=value;
  }
  return JSON.stringify(profile);
}
