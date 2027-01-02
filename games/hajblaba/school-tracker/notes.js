// The "Notes" page: one long story about the year, and sticky notes.
// Both are kept in the "yearbook" collection: story-2026 (one per year) and type "note".
{
const {el,btn}=Games,$=i=>document.getElementById(i);
const IDEAS=['My best day','My friends','My teachers','Something funny','A trip I went on','My birthday','Something new I learned','My favorite things','Something that was hard','What I want to remember'];
const COLORS=[['Yellow','#ffe07a'],['Pink','#ffb9c6'],['Blue','#b5dcff'],['Green','#b4ebc8'],['Purple','#d8c9ff']];
const local={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}},drop(k){try{localStorage.removeItem(k)}catch{}}};
const text=v=>typeof v==='string'?v:'',key=y=>'draft-story-'+y;
let year=2026,docs=[],loaded=false,db=null,timer=0;

// ---- The story ----
const story=$('story'),say=t=>{$('storySay').textContent=t};
const pending={}; // text typed but not saved yet, by year
function count(){const n=story.value.trim().split(/\s+/).filter(Boolean).length;$('storyCount').textContent=`${n.toLocaleString()} ${n===1?'word':'words'}`}
const unsaved=y=>pending[y]??local.get(key(y));
function showStory(){
  const mine=unsaved(year),v=typeof mine==='string'?mine:text(docs.find(d=>d.id==='story-'+year)?.text);
  if(story.value!==v)story.value=v;
  story.disabled=!loaded&&typeof mine!=='string';count();
}
function typed(){pending[year]=story.value;local.set(key(year),story.value);count();say('Writing…');clearTimeout(timer);const y=year;timer=setTimeout(()=>save(y),1500)}
async function save(y,party){
  const v=unsaved(y);
  if(typeof v!=='string'){if(y===year)say('Saved!');return}
  if(!db||!loaded){if(y===year)say('Not saved yet. Your notes are still loading.');return}
  if(y===year)say('Saving…');
  try{
    await db.collection('yearbook').doc('story-'+y).set({type:'story',year:y,text:v,changed:new Date().toISOString()});
    if(unsaved(y)===v){
      const d=docs.find(d=>d.id==='story-'+y);if(d)d.text=v;else docs.push({id:'story-'+y,type:'story',year:y,text:v});
      delete pending[y];local.drop(key(y));if(y===year)say('Saved!');
    }
    if(party)window.glitter?.($('saveStory').getBoundingClientRect());
  }catch{if(y===year)say('That did not save. Please tap Save my story.')}
}
story.addEventListener('input',typed);
$('saveStory').addEventListener('click',()=>{clearTimeout(timer);save(year,true)});
$('ideas').append(...IDEAS.map(t=>btn(t,()=>{
  if(story.disabled)return;
  const old=story.value.trimEnd(),next=(old?old+'\n\n':'')+t+':\n';
  if(next.length>story.maxLength)return say('Your story is full! Use a sticky note for this one.');
  story.value=next;story.focus();story.setSelectionRange(next.length,next.length);story.scrollTop=story.scrollHeight;typed();
},'idea')));

// ---- Sticky notes ----
const box=$('noteText'),noteSay=t=>{$('noteSay').textContent=t};
let color=0,editing=null;
const keep=()=>local.set('draft-note',{text:box.value,color,editing});
function form(){
  [...$('noteColors').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===color));
  box.style.background=COLORS[color][1];
  $('saveNote').textContent=editing?'Save changes':'Stick it up';$('stopNote').hidden=!editing;
}
function reset(){editing=null;box.value='';local.drop('draft-note');form()}
$('noteColors').append(...COLORS.map(([name,c],i)=>{const b=btn('',()=>{color=i;keep();form()},'swatch');b.style.background=c;b.setAttribute('aria-label',name);return b}));
{const d=local.get('draft-note');if(d){box.value=text(d.text);color=COLORS[d.color]?d.color:0;editing=text(d.editing)||null}form()}
box.addEventListener('input',keep);
$('stopNote').addEventListener('click',()=>{reset();noteSay('');box.focus()});
$('noteForm').addEventListener('submit',async e=>{
  e.preventDefault();const v=box.value.trim();if(!v)return noteSay('Write something on your note first.');
  if(!db||!loaded)return noteSay('Your notes are still loading. Try again in a moment.');
  $('saveNote').disabled=true;const c=db.collection('yearbook');
  try{
    if(editing&&docs.some(d=>d.id===editing))await c.doc(editing).update({text:v,color});
    else await c.add({type:'note',year,text:v,color,created:new Date().toISOString()});
    reset();noteSay('');window.glitter?.($('saveNote').getBoundingClientRect());
  }catch{noteSay('That did not save. Please try again.')}
  $('saveNote').disabled=false;
});
function wall(){
  const mine=docs.filter(d=>d.type==='note'&&Number(d.year)===year).sort((a,b)=>String(b.created).localeCompare(String(a.created)));
  $('noNotes').hidden=!loaded||!!mine.length;
  $('wall').replaceChildren(...mine.map(n=>{
    const day=new Date(n.created),when=isNaN(day)?'':day.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
    const del=btn('Delete',async()=>{
      if(del.textContent==='Delete'){del.textContent='Tap again to delete';setTimeout(()=>{del.textContent='Delete'},4000);return}
      del.disabled=true;try{await db.collection('yearbook').doc(n.id).delete();if(editing===n.id)reset();noteSay('')}catch{del.disabled=false;noteSay('That did not delete. Please try again.')}});
    const edit=btn('Edit',()=>{
      if(box.value.trim()&&editing!==n.id)return noteSay('Finish the note you are writing first.'),box.focus();
      editing=n.id;box.value=text(n.text);color=COLORS[n.color]?n.color:0;keep();form();noteSay('');box.focus()});
    const a=el('article',{},el('p',{textContent:text(n.text)}),el('small',{textContent:when}),el('div',{className:'row'},edit,del));
    a.style.background=(COLORS[n.color]||COLORS[0])[1];return a;
  }));
}

// ---- Start ----
const take=d=>{if(!d)return;if(d.year!==year){say('');year=d.year}for(const e of document.querySelectorAll('.yr'))e.textContent=year;showStory();wall()};
document.addEventListener('school',e=>take(e.detail));
take(window.schoolNow||{year});
(async()=>{
  try{db=await window.claude?.use?.('db')}catch{db=null}
  if(!db){say('Saving is not available here. Open this page on claude.ai while signed in.');return}
  db.collection('yearbook').onSnapshot(s=>{
    if(s.metadata.fromCache&&s.empty&&!loaded)return;
    const first=!loaded;loaded=true;docs=s.docs.map(d=>({...d.data(),id:d.id}));showStory();wall();
    if(first&&typeof unsaved(year)==='string')save(year);
  },()=>{loaded=false;say('Your notes could not load. Reload this page to try again.')});
})();
}
