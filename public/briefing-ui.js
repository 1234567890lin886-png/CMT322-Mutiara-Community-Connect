// Presentation helpers shared by the event editor, registration and exports.
window.briefingUI = function ({t,esc,translated}) {
  const categories=['student','resident','business','other','unspecified'];
  const fields=['participant','area','needs'];
  const options=(keys,current)=>keys.map(k=>`<option value="${k}" ${current===k?'selected':''}>${t(k)}</option>`).join('');
  function settings(e) {
    const d=e.details||{};
    const multiline=(name,max,rows)=>`<label>${t(name)}<textarea name="${name}" maxlength="${max}" rows="${rows}">${esc(d[name])}</textarea></label>`;
    return `<fieldset class="ev-fields"><legend>${t('program')}</legend>
      <small>${t('programHint')}</small>
      <textarea name="program" aria-label="${t('program')}" rows="4" maxlength="1800" placeholder="10:00 Welcome | Meet the speakers&#10;10:30 Q&amp;A">${esc(d.program)}</textarea>
      ${multiline('bio',400,2)}
      <label>${t('question')}<input name="question" maxlength="180" value="${esc(d.question)}"></label>
      ${multiline('answer',600,2)}
      </fieldset><fieldset class="ev-fields"><legend>${t('formFields')}</legend>
      <small>${t('minimal')}</small>
      ${fields.map(key=>`<label class="ev-field-mode">${t(key)}<select name="${key}Mode">
        ${options(['off','optional','required'],d.fields?.[key]||'off')}</select></label>`).join('')}
      </fieldset>`;
  }
  function profile(e){
    return fields.map(key=>{
      const mode=e.details.fields?.[key];
      if(!mode || mode==='off')return '';
      const attrs=`name="${key}" ${mode==='required'?'required':''}`;
      const control=key==='participant' ? `<select ${attrs}><option value="">${t('choose')}</option>${options(categories.slice(0,4))}</select>`
        : key==='area'? `<input ${attrs} maxlength="80">` : `<textarea ${attrs} maxlength="250" rows="2"></textarea>`;
      const notice=key==='needs'?`<small>${t('requestNotice')}</small>`:'';
      return `<label>${t(key)} · ${t(mode)}${control}${notice}</label>`;
    }).join('');
  }
  function programme(e) {
    const d=e.details;
    const slots=(d.program||'').split('\n').filter(Boolean).map(line=>{
      const [time,...words]=line.split(' ');
      const [title,...description]=words.join(' ').split('|');
      const label=`<time>${esc(time.replace('T',' '))}</time> ${translated(title.trim())}`;
      return description.length?`<details><summary>${label}</summary><p>${translated(description.join('|').trim())}</p></details>`:`<div>${label}</div>`;
    });
    const faq=d.question ? `<details class="ev-question"><summary>${translated(d.question)}</summary><p>${translated(d.answer)}</p></details>`:'';
    return (slots.length ? `<div class="ev-program">${slots.join('')}</div>` : '')+faq;
  }
  function inbox(data) {
    const box=document.querySelector('#ev-inbox');
    const messages=data.messages;
    box.hidden=!messages.length;
    if(box.hidden){box.replaceChildren();return;}
    const titles=new Map(data.events.map(e=>[e.id,translated(e.title)]));
    const titleOf=m=>titles.get(m.eventId)||'';
    const label=m=>`${t('msg_'+m.kind)} · ${titleOf(m)}`;
    const time=m=>new Date(m.created.replace(' ','T')+'Z').toLocaleString(window.MutiaraI18n.locale(),
      {timeZone:'Asia/Kuala_Lumpur',dateStyle:'medium',timeStyle:'short'});
    const focus=box.contains(document.activeElement)?document.activeElement:null;
    const open=box.querySelector('details')?.open;
    const previousScroll=box.querySelector('ol')?.scrollTop||0;
    box.innerHTML=`<details ${open?'open':''}><summary><b>${t('inbox')} (${messages.length})</b> ${label(messages[0])}</summary>
      <ol>${messages.map(m=>`<li><a href="#event-${esc(m.eventId)}">${label(m)}</a><time>${time(m)} MYT</time></li>`).join('')}</ol></details>`;
    if(focus) {
      const link=[...box.querySelectorAll('a')].find(a=>a.hash===focus.hash);
      (link||box.querySelector('summary')).focus({preventScroll:true});
    }
    box.querySelector('ol').scrollTop=previousScroll;
  }
  // All three outputs use the same denominator. Ongoing sessions still have a live count.
  const percentage=(checked,confirmed)=>confirmed ? (100*checked/confirmed).toFixed(1) : '';
  const rate=e=>e.open && !e.checkinOpen ? '' : percentage(e.checkedIn,e.confirmed);
  function totals(events) {
    const sum=(key,rows=events)=>rows.reduce((n,e)=>n+e[key],0);
    const finished=events.filter(e=>!e.open);
    const checked=sum('checkedIn',finished), confirmed=sum('confirmed',finished);
    const count=sum('ratingCount');
    const avg=count?(sum('ratingSum')/count).toFixed(1):'—';
    return {count,avg,score:count?`${avg}/5 (${count})`:'—',
      attendance:{checked,confirmed,rate:percentage(checked,confirmed)},
      groups:categories.map((_,i)=>events.reduce((n,e)=>n+e.groups[i],0))};
  }
  function report(events,tasks) {
    const rows=events.map(e=>{
      const list=tasks.filter(task=>task.eventId===e.id);
      return [e.title,e.startsAt,e.capacity,e.confirmed,e.waiting,e.checkedIn,rate(e),
        list.length,list.filter(task=>task.status==='done').length,
        e.avgRating ? `${e.avgRating.toFixed(1)}/5 (${e.ratingCount})` : '',...e.groups,
        e.open ? (e.checkinOpen?'Live':'Upcoming') : 'Completed',
        e.open?'':e.confirmed,e.open?'':e.checkedIn];
    });
    const {attendance,score,groups}=totals(events);
    const sum=index=>rows.reduce((n,row)=>n+row[index],0);
    const total=['Total','',sum(2),sum(3),sum(4),sum(5),attendance.rate,sum(7),sum(8),
      score,...groups,'Rate for completed only',attendance.confirmed,attendance.checked];
    return {rows,total};
  }
  function breakdown(events,print=false) {
    const total=totals(events).groups;
    const rows=print?events.map(e=>[translated(e.title),e.groups]):[];
    rows.push([t('total'),total]);
    return `<div class="ev-groups"><h3>${t('distribution')}</h3>
      <table><thead><tr><th scope="col">${t('briefing')}</th>${categories.map(key=>`<th scope="col">${t(key)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(([title,values])=>`<tr><th scope="row">${title}</th>${values.map((n,i)=>`<td data-category="${t(categories[i])}">${n}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  return {settings,profile,programme,inbox,totals,rate,report,breakdown};
};
