// The "My year" page: a notebook for each subject, the school report, and next year's list.
// index.html sends a "school" event with the chosen year and its lessons.
{
const {el,btn}=Games,$=i=>document.getElementById(i);
const COVERS=['#d63a5c','#2456d6','#2f9563','#7a4bc2','#e0700f','#0f8c93'];
const HOW=['Tap the stars','Still learning','Getting there','Good','Great','Amazing'];
const draftKey=()=>'draft-report-'+year;
const local={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}},drop(k){try{localStorage.removeItem(k)}catch{}}};
let year=2026,lessons=[],docs=[],loaded=false,db=null,rep=null,shownReport='';
const text=v=>typeof v==='string'?v:'',starsOf=v=>Math.min(5,Math.max(0,Math.trunc(Number(v))||0));
const same=(a,b)=>a.toLowerCase()===b.toLowerCase();
const shortDay=s=>{const d=new Date(s+'T12:00');return isNaN(d)?'':d.toLocaleDateString(undefined,{month:'short',day:'numeric'})};
const names=()=>[...new Set(lessons.map(x=>String(x.subject)))].sort((a,b)=>a.localeCompare(b));

// ---- Notebooks ----
function books(){
  const all=names();
  $('noBooks').hidden=!!all.length;
  $('books').replaceChildren(...all.map((s,i)=>{
    const mine=lessons.filter(x=>String(x.subject)===s).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
    const list=el('ul',{});list.tabIndex=0;list.setAttribute('aria-label',`${s} lessons`);
    for(const x of mine){
      const li=el('li',{className:x.done?'did':''},el('b',{textContent:String(x.lesson)}),el('small',{textContent:[shortDay(x.date),x.done?'Done':'Still to do'].filter(Boolean).join(' · ')}));
      if(x.notes)li.append(el('p',{textContent:String(x.notes)}));list.append(li);
    }
    const book=el('article',{className:'book'},el('header',{},el('h3',{textContent:s}),el('span',{textContent:`${mine.filter(x=>x.done).length} of ${mine.length} done`})),list);
    book.style.setProperty('--cover',COVERS[i%COVERS.length]);return book;
  }));
}

// ---- School report ----
function clean(d){
  const subjects=(Array.isArray(d?.subjects)?d.subjects:[]).map(s=>({subject:text(s?.subject),stars:starsOf(s?.stars),grade:text(s?.grade),note:text(s?.note)})).filter(s=>s.subject);
  for(const n of names())if(!subjects.some(s=>same(s.subject,n)))subjects.push({subject:n,stars:0,grade:'',note:''});
  return{stars:starsOf(d?.stars),proud:text(d?.proud),hard:text(d?.hard),subjects};
}
const say=t=>{$('reportSay').textContent=t};
function touched(){local.set(draftKey(),rep);say('Not saved yet')}
function stars(label,get,set){
  const word=el('span',{className:'how'}),row=el('div',{className:'stars'});row.setAttribute('role','group');row.setAttribute('aria-label',label);
  const draw=()=>{[...row.children].forEach((b,i)=>{b.classList.toggle('on',i<get());b.setAttribute('aria-pressed',i+1===get())});word.textContent=HOW[get()]};
  for(let i=1;i<=5;i++){const b=btn('★',()=>{set(get()===i?0:i);draw();touched();if(get()===5)window.glitter?.(b.getBoundingClientRect())},'star');b.setAttribute('aria-label',`${i} ${i===1?'star':'stars'}, ${HOW[i]}`);row.append(b)}
  draw();return el('div',{className:'rate'},row,word);
}
function box(id,label,placeholder,get,set,long,max){
  const i=el(long?'textarea':'input',{id,placeholder,maxLength:max,value:get(),autocomplete:'off'});if(long)i.rows=2;
  i.addEventListener('input',()=>{set(i.value);touched()});return el('label',{textContent:label},i);
}
function report(force){
  const draft=local.get(draftKey()),next=clean(draft||docs.find(d=>d.id==='report-'+year));
  const n=lessons.length,done=lessons.filter(x=>x.done).length,k=names().length;
  $('reportSum').textContent=n?`You finished ${done} of ${n} ${n===1?'lesson':'lessons'} in ${k} ${k===1?'subject':'subjects'}.`:'You can write your report even before you add lessons.';
  const sign=JSON.stringify([year,next,lessons.map(x=>[x.subject,!!x.done])]);
  if(!force&&sign===shownReport)return;
  shownReport=sign;rep=next;say(draft?'Not saved yet':'');
  $('reportAll').replaceChildren(el('b',{textContent:`How did ${year} go?`}),stars('The whole year',()=>rep.stars,v=>{rep.stars=v}));
  $('reportSubjects').replaceChildren(...rep.subjects.map((s,i)=>{
    const mine=lessons.filter(x=>same(String(x.subject),s.subject)),head=el('div',{className:'rowhead'},el('h3',{textContent:s.subject}));
    if(mine.length)head.append(el('span',{textContent:`${mine.filter(x=>x.done).length} of ${mine.length} lessons done`}));
    else head.append(btn('Remove',()=>{rep.subjects.splice(i,1);touched();report(true);$('newSubject').focus()},'del'));
    return el('div',{className:'card1'},head,stars(`How I did in ${s.subject}`,()=>s.stars,v=>{s.stars=v}),
      box('grade'+i,'Grade (optional)','A, 92%, or what your teacher wrote',()=>s.grade,v=>{s.grade=v},false,60),
      box('note'+i,'How did I do?','I got much better at this',()=>s.note,v=>{s.note=v},true,600));
  }));
  $('reportWords').replaceChildren(
    box('proud','What am I most proud of?','Finishing my science project',()=>rep.proud,v=>{rep.proud=v},true,1000),
    box('hard','What was hard?','Long division',()=>rep.hard,v=>{rep.hard=v},true,1000));
}
$('addSubject').addEventListener('submit',e=>{
  e.preventDefault();const v=$('newSubject').value.trim();if(!v)return;
  if(rep.subjects.some(s=>same(s.subject,v)))return say(`${v} is already in your report.`);
  rep.subjects.push({subject:v,stars:0,grade:'',note:''});$('newSubject').value='';touched();report(true);
});
$('saveReport').addEventListener('click',async()=>{
  if(!db||!loaded)return say('Your report is still loading. Try again in a moment.');
  const key=draftKey(),sent=JSON.stringify(rep),id='report-'+year;$('saveReport').disabled=true;say('Saving…');
  try{
    await db.collection('yearbook').doc(id).set({...JSON.parse(sent),type:'report',year});
    if(JSON.stringify(local.get(key)||JSON.parse(sent))===sent){local.drop(key);if(key===draftKey())say('Saved!')}
    else if(key===draftKey())say('Not saved yet');
    window.glitter?.($('saveReport').getBoundingClientRect());
  }catch{if(key===draftKey())say('That did not save. Please try again.')}
  $('saveReport').disabled=false;
});

// ---- Next year ----
const goalSay=t=>{$('goalSay').textContent=t};
function goals(){
  $('goalTitle').textContent=`What I want to learn in ${year+1}`;
  const mine=docs.filter(d=>d.type==='goal'&&Number(d.year)===year+1).sort((a,b)=>String(a.created).localeCompare(String(b.created)));
  const act=document.activeElement?.closest?.('#goals li')?.dataset.id;
  $('noGoals').hidden=!loaded||!!mine.length;
  $('goals').replaceChildren(...mine.map(g=>{
    const tick=el('input',{type:'checkbox',checked:!!g.done}),li=el('li',{className:g.done?'did':''});li.dataset.id=g.id;
    tick.addEventListener('change',async()=>{const on=tick.checked,spot=tick.getBoundingClientRect();tick.disabled=true;
      try{await db.collection('yearbook').doc(g.id).update({done:on});goalSay('');if(on)window.glitter?.(spot)}catch{tick.checked=!on;tick.disabled=false;goalSay('That did not save. Please try again.')}});
    const del=btn('Delete',async()=>{
      if(del.textContent==='Delete'){del.textContent='Tap again to delete';setTimeout(()=>{del.textContent='Delete'},4000);return}
      del.disabled=true;try{await db.collection('yearbook').doc(g.id).delete();goalSay('')}catch{del.disabled=false;goalSay('That did not delete. Please try again.')}},'del');
    li.append(el('label',{className:'check'},tick,el('span',{textContent:text(g.text)})),del);return li;
  }));
  if(act)[...$('goals').children].find(l=>l.dataset.id===act)?.querySelector('input')?.focus();
}
const goalBox=$('newGoal');goalBox.value=local.get('draft-goal')||'';
goalBox.addEventListener('input',()=>local.set('draft-goal',goalBox.value));
$('addGoal').addEventListener('submit',async e=>{
  e.preventDefault();const v=goalBox.value.trim();if(!v)return;
  if(!db||!loaded)return goalSay('Your list is still loading. Try again in a moment.');
  $('goalBtn').disabled=true;
  try{await db.collection('yearbook').add({type:'goal',year:year+1,text:v,done:false,created:new Date().toISOString()});goalBox.value='';local.drop('draft-goal');goalSay('');window.glitter?.($('goalBtn').getBoundingClientRect())}
  catch{goalSay('That did not save. Please try again.')}
  $('goalBtn').disabled=false;goalBox.focus();
});

// ---- Start ----
function all(){for(const e of document.querySelectorAll('.yr'))e.textContent=year;books();report();goals()}
const take=d=>{if(d){year=d.year;lessons=d.items;all()}};
document.addEventListener('school',e=>take(e.detail));
take(window.schoolNow);if(!window.schoolNow)all();
(async()=>{
  try{db=await window.claude?.use?.('db')}catch{db=null}
  if(!db){say('Saving is not available here. Open this page on claude.ai while signed in.');return}
  db.collection('yearbook').onSnapshot(s=>{
    if(s.metadata.fromCache&&s.empty&&!loaded)return;
    loaded=true;docs=s.docs.map(d=>({...d.data(),id:d.id}));report();goals();
  },()=>{loaded=false;say('Your report could not load. Reload this page to try again.')});
})();
}
