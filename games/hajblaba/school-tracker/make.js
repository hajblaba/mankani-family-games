// Creative activities, the cat game, and the "My creations" gallery.
// games.js gives the shared helpers in window.Games.
{
const {el,btn,mix,rnd,finish,paint,GAMES}=Games;
const NS='http://www.w3.org/2000/svg';
const pic=(markup,box='0 0 100 100')=>{const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox',box);s.setAttribute('aria-hidden','true');s.innerHTML=markup;return s};
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}},drop(k){try{localStorage.removeItem(k)}catch{}}};

// A text box that remembers what was typed until the work is saved.
function field(id,label,placeholder,{long=false,max=80,change}={}){
  const input=el(long?'textarea':'input',{id,placeholder,maxLength:max,autocomplete:'off'});
  if(long)input.rows=3;
  input.value=store.get('draft-'+id)||'';
  input.addEventListener('input',()=>{store.set('draft-'+id,input.value);change?.()});
  const wrap=el('label',{textContent:label},input);wrap.input=input;return wrap;
}
const forget=ids=>ids.forEach(i=>store.drop('draft-'+i));

// ---- Saving ----
const dbReady=(async()=>{try{return await window.claude?.use?.('db')}catch{return null}})();
function saver(collect,after){
  const say=el('p',{className:'say'});say.setAttribute('role','status');
  const b=btn('Save to My creations',async()=>{
    const data=collect();
    if(typeof data==='string'){say.textContent=data;return}
    b.disabled=true;say.textContent='Saving…';
    try{
      const db=await dbReady;if(!db)throw 0;
      await db.collection('creations').add({...data,created:new Date().toISOString()});
      say.textContent='Saved! Find it in My creations on the games page.';window.glitter?.(b.getBoundingClientRect());after?.();
    }catch(e){say.textContent=e?.code==='quota_exceeded'?'There is no room left. Delete an old creation and try again.':'That did not save. Please try again.'}
    b.disabled=false;
  },'main');
  return el('div',{className:'saver'},b,say);
}
Games.saver=saver;Games.field=field;Games.forget=forget;

// ---- Favorite lesson card ----
const MOODS=['🤩','😄','🤔','😂','😮','💪'],PAPER=['#ffd45c','#83dcd2','#ffa3ad','#c9b4ff','#a9d7ff'];
function lessonCard(d){
  const c=el('div',{className:'keep'});c.style.background=PAPER[d.paper]||PAPER[0];
  c.append(el('span',{className:'mood',textContent:MOODS[d.mood]||MOODS[0]}),el('strong',{textContent:d.title||'My favorite lesson'}),el('p',{textContent:d.text||'Your words will show up here.'}));
  return c;
}
function favorite(box){
  let mood=Number(store.get('draft-mood'))||0,paper=Number(store.get('draft-paper'))||0;
  const show=el('div'),draw=()=>show.replaceChildren(lessonCard({title:a.input.value,text:b.input.value,mood,paper}));
  const a=field('favLesson','What was your favorite lesson?','The day we built a volcano',{change:()=>draw()});
  const b=field('favWhy','What made it so good?','It exploded all over the table and everybody laughed',{long:true,max:600,change:()=>draw()});
  const list=el('datalist',{id:'myLessons'});a.input.setAttribute('list','myLessons');
  dbReady.then(db=>db?.collection('lessons').get()).then(s=>s&&list.append(...s.docs.map(d=>el('option',{value:String(d.data().lesson)})))).catch(()=>{});
  const choose=(label,items,now,set,paint)=>{
    const row=el('div',{className:'row'});row.setAttribute('role','group');row.setAttribute('aria-label',label);
    items.forEach((x,i)=>{const k=btn('',()=>{set(i);[...row.children].forEach(c=>c.setAttribute('aria-pressed',c===k));draw()},'swatch');paint(k,x,i);k.setAttribute('aria-pressed',i===now);row.append(k)});return row;
  };
  box.replaceChildren(el('div',{className:'maker'},el('div',{className:'stack2'},a,list,b,
    el('b',{textContent:'How did it feel?'}),choose('How did it feel?',MOODS,mood,i=>{mood=i;store.set('draft-mood',i)},(k,x)=>{k.textContent=x;k.classList.add('emo')}),
    el('b',{textContent:'Pick a card color'}),choose('Card color',PAPER,paper,i=>{paper=i;store.set('draft-paper',i)},(k,x,i)=>{k.style.background=x;k.setAttribute('aria-label',['Yellow','Teal','Pink','Purple','Blue'][i])})),show),
    saver(()=>a.input.value.trim()?{kind:'lesson',title:a.input.value.trim(),text:b.input.value.trim(),mood,paper}:'Type your favorite lesson first.',()=>{forget(['favLesson','favWhy']);a.input.value=b.input.value='';draw()}));
  draw();
}

// ---- Silly story ----
const STORIES=[
 {t:'The worst substitute teacher',q:[['animal','An animal','hamster'],['name','A silly name','Professor Wobble'],['food','A food','spaghetti'],['thing','Something in your room','a sock'],['noise','A loud noise','SPLAT'],['place','A strange place','inside a volcano'],['number','A big number','9,000']],
  s:v=>`On Monday our teacher was gone. In the chair sat a giant ${v.animal} wearing glasses. "Call me ${v.name}," it said. "Today we will study ${v.food}."\n\nFirst we had to measure it with ${v.thing}. Then came a huge ${v.noise}, and the whole classroom landed ${v.place}.\n\n"Homework!" shouted ${v.name}. "Eat ${v.number} plates of ${v.food} by tomorrow." Best. Monday. Ever.`},
 {t:'The holiday that went wrong',q:[['person','Someone you know','Grandpa'],['vehicle','Something you can ride','a shopping cart'],['place','A place','the Moon'],['food','A sticky food','maple syrup'],['animal','An animal, more than one','penguins'],['action','Something you do, like dancing','sneezing'],['prize','A strange prize','a golden potato']],
  s:v=>`We were supposed to have a quiet holiday. Then ${v.person} showed up in ${v.vehicle} and yelled, "Get in, we are going to ${v.place}!"\n\nHalfway there we got stuck in a river of ${v.food}. Forty ${v.animal} came to help, but only if we won a contest for ${v.action}.\n\n${v.person} won easily. The prize was ${v.prize}. We still have no idea where to keep it.`},
 {t:'The secret under the school',q:[['object','A small object','a paper clip'],['color','A color','purple'],['creature','A made-up creature','snorfle'],['food','A snack','popcorn'],['word','A magic word','Bloopadoo'],['body','A body part','elbows'],['job','A job','astronaut']],
  s:v=>`I dropped ${v.object} behind the lockers, and a tiny ${v.color} door swung open. Down the stairs lived a ${v.creature}, eating ${v.food} and doing our lost homework.\n\n"To keep my secret," it whispered, "say ${v.word} and wiggle your ${v.body}."\n\nSo I did. Now every Friday I go down there, and the ${v.creature} is teaching me how to be ${/^[aeiou]/i.test(v.job)?'an':'a'} ${v.job}.`}];
function story(box){
  let at=rnd(0,STORIES.length-1);
  const ask=()=>{
    const s=STORIES[at],form=el('form',{className:'blanks'}),fs=s.q.map(([k,l,p])=>field(`story${at}-${k}`,l,p,{max:40}));
    fs.forEach(f=>f.input.required=true);
    form.append(...fs,el('div',{className:'row wide'},el('button',{className:'main',textContent:'Read my story'}),btn('Different story',()=>{at=(at+1)%STORIES.length;ask()})));
    form.addEventListener('submit',e=>{
      e.preventDefault();const v={};
      s.q.forEach(([k],i)=>v[k]=fs[i].input.value.trim());
      const empty=fs.find((f,i)=>!v[s.q[i][0]]);if(empty){empty.input.value='';empty.input.focus();return}
      const text=s.s(v),head=el('p',{className:'big',textContent:s.t,tabIndex:-1});
      box.replaceChildren(el('div',{className:'page'},head,el('p',{textContent:text})),saver(()=>({kind:'story',title:s.t,text})),
        el('div',{className:'row'},btn('Change my words',ask),btn('New story',()=>{forget(s.q.map(([k])=>`story${at}-${k}`));at=(at+1)%STORIES.length;ask()})));
      window.glitter?.(head.getBoundingClientRect());head.focus();
    });
    box.replaceChildren(el('p',{className:'big',textContent:'Type the funniest words you can. No peeking at the story!'}),form);
  };
  ask();
}

// ---- Monster maker ----
const INK='#14204a',MC=['#7ed67a','#ff8fb3','#6db8ff','#b48cff','#ffb648','#ff7a5c'];
const PARTS={
 Body:[c=>`<path fill="${c}" d="M40 190Q30 70 100 66T160 190q-15 14-30 0-15 14-30 0-15 14-30 0-15 14-30 0z"/>`,c=>`<rect x="42" y="68" width="116" height="122" rx="30" fill="${c}"/><path fill="${c}" d="M62 184h24v18H62zM114 184h24v18h-24z"/>`,c=>`<circle cx="100" cy="130" r="64" fill="${c}"/><ellipse cx="72" cy="196" rx="20" ry="9" fill="${c}"/><ellipse cx="128" cy="196" rx="20" ry="9" fill="${c}"/>`,c=>`<path fill="${c}" d="M100 60 122 82 154 78 152 110 176 130 152 150 154 184 122 180 100 200 78 180 46 184 48 150 24 130 48 110 46 78 78 82z"/>`],
 Color:MC,
 Eyes:[`<circle cx="100" cy="112" r="24" fill="#fff"/><circle cx="104" cy="114" r="11" fill="${INK}"/>`,`<g fill="#fff"><circle cx="80" cy="112" r="17"/><circle cx="122" cy="112" r="17"/></g><g fill="${INK}"><circle cx="83" cy="114" r="8"/><circle cx="119" cy="114" r="8"/></g>`,`<g fill="#fff"><circle cx="68" cy="116" r="13"/><circle cx="100" cy="102" r="15"/><circle cx="132" cy="116" r="13"/></g><g fill="${INK}"><circle cx="70" cy="117" r="6"/><circle cx="100" cy="104" r="7"/><circle cx="130" cy="117" r="6"/></g>`,`<g fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"><path d="M64 114q14-16 28 0M108 114q14-16 28 0"/></g>`],
 Mouth:[`<path d="M72 146q28 30 56 0z" fill="${INK}"/><path d="M82 147h10v9zM108 147h10l-10 9z" fill="#fff"/>`,`<ellipse cx="100" cy="154" rx="14" ry="17" fill="${INK}"/><ellipse cx="100" cy="164" rx="9" ry="6" fill="#ff6f86"/>`,`<path d="M70 150q8 12 15 0t15 0 15 0 15 0" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,`<path d="M74 146q26 22 52 0" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M102 156h18v12a9 9 0 0 1-18 0z" fill="#ff6f86"/>`],
 Top:[`<path fill="#fff3d0" d="M62 82Q44 60 50 34q12 24 32 32zM138 82q18-22 12-48-12 24-32 32z"/>`,`<g stroke="${INK}" stroke-width="5"><path d="M84 72 72 34M116 72l12-38"/></g><g fill="#ffc92e"><circle cx="71" cy="30" r="10"/><circle cx="129" cy="30" r="10"/></g>`,`<path fill="${INK}" d="M66 78 58 40l18 20 8-32 16 30 16-30 8 32 18-20-8 38z"/>`,`<path fill="#ff6f86" d="M100 14 134 76H66z"/><circle cx="100" cy="14" r="9" fill="#ffc92e"/><g fill="#fff"><circle cx="93" cy="56" r="5"/><circle cx="109" cy="64" r="5"/><circle cx="101" cy="40" r="4"/></g>`]};
const KEYS=Object.keys(PARTS);
const monsterPic=p=>{const i=KEYS.map((k,n)=>Math.abs(Math.trunc(Number(p?.[n])||0))%PARTS[k].length);const s=pic(PARTS.Body[i[0]](MC[i[1]])+PARTS.Top[i[4]]+PARTS.Eyes[i[2]]+PARTS.Mouth[i[3]],'0 0 200 210');s.classList.add('monster');return s};
function monster(box){
  let p;try{p=JSON.parse(store.get('draft-monster'))}catch{}
  if(!Array.isArray(p)||p.length!==5)p=KEYS.map(k=>rnd(0,PARTS[k].length-1));
  const show=el('div',{className:'cage'}),draw=()=>{show.replaceChildren(monsterPic(p));store.set('draft-monster',JSON.stringify(p))};
  const name=field('monsterName','Name your monster','Sir Burps-a-lot',{max:40}),power=field('monsterPower','What is its secret power?','It turns homework into pizza',{max:120});
  const turn=(n,d)=>{const len=PARTS[KEYS[n]].length;p[n]=(p[n]+d+len)%len;draw()};
  const knobs=KEYS.map((k,n)=>{const a=btn('‹',()=>turn(n,-1),'knob'),b=btn('›',()=>turn(n,1),'knob');a.setAttribute('aria-label',`${k}: last one`);b.setAttribute('aria-label',`${k}: next one`);return el('div',{className:'knobs'},a,el('b',{textContent:k}),b)});
  box.replaceChildren(el('div',{className:'maker'},el('div',{className:'stack2'},...knobs,btn('Surprise me',()=>{p=KEYS.map(k=>rnd(0,PARTS[k].length-1));draw()},'main')),show),
    el('div',{className:'blanks'},name,power),
    saver(()=>name.input.value.trim()?{kind:'monster',title:name.input.value.trim(),text:power.input.value.trim(),parts:[...p]}:'Your monster needs a name first.',()=>{forget(['monsterName','monsterPower']);name.input.value=power.input.value=''}));
  draw();
}

// ---- Music maker ----
const NOTES=[['High C',523.25,'#ff6f86'],['A',440,'#ff9f43'],['G',392,'#ffc92e'],['E',329.63,'#35c4b2'],['D',293.66,'#4f86ff'],['Low C',261.63,'#9a78f5']],STEPS=8;
let audio;
function sound(f,when=0){
  audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume?.().catch?.(()=>{});
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+when;
  o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.16,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.42);
  o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.45);
}
const cleanSong=s=>/^[01]{48}$/.test(s)?s:'0'.repeat(48);
const beep=(song,step)=>NOTES.forEach((n,r)=>{if(song[r*STEPS+step]==='1')try{sound(n[1])}catch{}});
function music(box){
  let song=cleanSong(store.get('draft-song')||''),timer=null,step=0,speed=260;
  const cells=[],grid=el('div',{className:'beats'}),keep=()=>store.set('draft-song',song);
  const draw=()=>cells.forEach((c,i)=>{c.setAttribute('aria-pressed',song[i]==='1');c.style.background=song[i]==='1'?NOTES[Math.floor(i/STEPS)][2]:''});
  for(let i=0;i<48;i++){const n=NOTES[Math.floor(i/STEPS)],c=btn('',()=>{const on=song[i]!=='1';song=song.slice(0,i)+(on?1:0)+song.slice(i+1);if(on&&!timer)try{sound(n[1])}catch{}draw();keep()},'beat');c.setAttribute('aria-label',`${n[0]}, beat ${i%STEPS+1}`);cells.push(c);grid.append(c)}
  const stop=()=>{clearInterval(timer);timer=null;play.textContent='Play';cells.forEach(c=>c.classList.remove('now'))};
  const beat=()=>{cells.forEach((c,i)=>c.classList.toggle('now',i%STEPS===step));beep(song,step);step=(step+1)%STEPS};
  const go=()=>{clearInterval(timer);timer=setInterval(beat,speed)};
  const play=btn('Play',()=>{if(timer)return stop();step=0;play.textContent='Stop';beat();go()},'main');
  const fast=btn('Speed: normal',()=>{speed=speed===260?170:speed===170?400:260;fast.textContent='Speed: '+{260:'normal',170:'fast',400:'slow'}[speed];if(timer)go()});
  const name=field('songName','Name your song','Bus stop boogie',{max:60});
  box.replaceChildren(el('p',{className:'big',textContent:'Tap squares to make a tune, then press Play'}),grid,
    el('div',{className:'row'},play,fast,btn('Surprise me',()=>{song=Array.from({length:48},()=>Math.random()<.2?1:0).join('');draw();keep()}),btn('Clear',()=>{song='0'.repeat(48);draw();keep()})),name,
    saver(()=>!song.includes('1')?'Tap some squares first.':name.input.value.trim()?{kind:'song',title:name.input.value.trim(),song,speed}:'Your song needs a name first.',()=>{forget(['songName']);name.input.value=''}));
  draw();return stop;
}

// ---- Cat dash ----
function cat(box){
  const W=900,H=380,G=310,c=el('canvas',{width:W,height:H,className:'paper dash',tabIndex:0}),g=c.getContext('2d');
  c.setAttribute('role','img');c.setAttribute('aria-label','Cat dash. Press space, or tap, to jump.');
  const say=el('p',{className:'big',textContent:'Tap or press space to jump. Tap again in the air for a double jump!'});say.setAttribute('role','status');
  let run=false,raf=0,last=0,y,v,jumps,things,stars,score,t,next,nextStar,left=false;
  const reset=()=>{y=0;v=0;jumps=0;things=[];stars=[];score=0;t=0;next=1.2;nextStar=.7};reset();
  const oval=(x,y,a,b,f)=>{g.fillStyle=f;g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fill()};
  const star=(x,y,r)=>{g.fillStyle='#ffd84d';g.beginPath();for(let i=0;i<10;i++){const q=i%2?r*.45:r,a=i*Math.PI/5-Math.PI/2;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.fill()};
  const draw=()=>{
    g.fillStyle='#5aa9f5';g.fillRect(0,0,W,H);oval(780,70,38,38,'#ffdc5e');
    for(const [x,h,s] of [[100,70,20],[480,110,26],[820,150,16]]){const q=((x-t*s)%1100+1100)%1100-100;oval(q,h,34,20,'#fff');oval(q+30,h-10,32,24,'#fff');oval(q+62,h,30,18,'#fff')}
    for(let i=0;i<5;i++)oval(((i*300-t*60)%1500+1500)%1500-200,G+20,210,90,'#58c08a');
    g.fillStyle='#2f9563';g.fillRect(0,G,W,H-G);g.fillStyle='#3fae77';for(let i=0;i<12;i++)g.fillRect(((i*90-t*(320+t*7))%1080+1080)%1080-80,G+22,44,7);
    for(const s of stars)star(s.x,s.y,17);
    for(const o of things){const f=['#ff7fa6','#7a4bc2','#ff9f43'];for(let i=0;i<o.n;i++){g.fillStyle=f[(i+o.k)%3];g.fillRect(o.x+(i%2)*5,G-22*(i+1),46,20);g.fillStyle='#fff';g.fillRect(o.x+(i%2)*5+38,G-22*(i+1)+3,8,14)}}
    const Y=G-y,step=run&&!y?Math.sin(t*18)*9:4;g.strokeStyle='#ef8b3a';g.lineWidth=9;g.lineCap='round';
    g.beginPath();g.moveTo(104,Y-38);g.quadraticCurveTo(74,Y-46,76,Y-72+step);g.stroke();
    for(const [x,s] of [[116,step],[128,-step],[152,step],[164,-step]]){g.beginPath();g.moveTo(x,Y-20);g.lineTo(x+s,Y-4);g.stroke()}
    oval(138,Y-32,38,20,'#ef8b3a');oval(176,Y-54,24,21,'#ef8b3a');
    g.fillStyle='#ef8b3a';for(const x of [156,180]){g.beginPath();g.moveTo(x,Y-64);g.lineTo(x+4,Y-88);g.lineTo(x+18,Y-68);g.fill()}
    oval(174,Y-57,3.5,3.5,INK);oval(190,Y-57,3.5,3.5,INK);oval(183,Y-49,3,2,'#ff6f86');
    g.fillStyle='#14204a';g.font='600 30px Fredoka, sans-serif';g.fillText(`Stars: ${score}`,24,46);
  };
  const end=()=>{run=false;cancelAnimationFrame(raf);window.glitter?.(c.getBoundingClientRect());finish(box,'cat',score,`You caught ${score} ${score===1?'star':'stars'}!`)};
  const step=dt=>{
    t+=dt;const speed=320+t*7;
    v-=2100*dt;y+=v*dt;if(y<=0){y=0;v=0;jumps=0}
    if((next-=dt)<0){things.push({x:W+20,n:rnd(1,t>12?3:2),k:rnd(0,2)});next=rnd(120,220)/100}
    if((nextStar-=dt)<0){stars.push({x:W+20,y:G-rnd(50,190)});nextStar=rnd(50,110)/100}
    for(const o of [...things,...stars])o.x-=speed*dt;
    things=things.filter(o=>o.x>-80);
    stars=stars.filter(s=>{if(Math.abs(s.x-150)<52&&Math.abs(s.y-(G-y-42))<48){score++;return false}return s.x>-30});
    return things.some(o=>o.x<184&&o.x+42>112&&y<o.n*22-8);
  };
  const loop=now=>{if(left||!run)return;const dt=Math.min(.034,(now-last)/1000||0);last=now;const hit=step(dt);draw();if(hit)return end();raf=requestAnimationFrame(loop)};
  const jump=()=>{if(!run){run=true;reset();last=performance.now();say.textContent='Catch the stars and jump over the books!';raf=requestAnimationFrame(loop);return}if(jumps<2){v=760;jumps++}};
  c.addEventListener('pointerdown',e=>{e.preventDefault();c.focus({preventScroll:true});jump()});
  c.addEventListener('keydown',e=>{if([' ','ArrowUp','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)jump()}});
  box.replaceChildren(say,c);draw();setTimeout(()=>{if(!left)c.focus({preventScroll:true})});
  return()=>{left=true;run=false;cancelAnimationFrame(raf)};
}

// ---- Cards on the games page ----
const HOLIDAY=['Draw something you did over the holidays','Draw the best meal you had over the holidays','Draw a place you went over the holidays','Draw the funniest thing that happened over the holidays','Draw who you spent the holidays with','Draw what you wish you did over the holidays'];
const cat0='<path fill="#ef8b3a" d="M20 22 38 34h24l18-12v40a30 28 0 0 1-60 0z"/><g fill="#14204a"><circle cx="38" cy="56" r="5"/><circle cx="62" cy="56" r="5"/><path d="M45 66h10l-5 6z"/></g>';
const add={
 holiday:{s:'Make',n:'My holiday drawing',d:'Draw something you did over the holidays',c:'#ffa3ad',a:'<path fill="#fff" d="M8 18h84v64H8z"/><path fill="#7cc7ff" d="M14 24h72v34H14z"/><path fill="#58c08a" d="M14 58q34-22 72-4v22H14z"/><circle cx="70" cy="36" r="8" fill="#ffc92e"/><path stroke="#7a4bc2" stroke-width="8" stroke-linecap="round" d="m60 90 28-36"/>',run:b=>paint(b,{key:'holiday',ideas:HOLIDAY,next:'Another idea',ask:'What is happening in your picture?'})},
 favorite:{s:'Make',n:'My favorite lesson',d:'Type it and turn it into a card',c:'#83dcd2',a:'<path fill="#fff" d="M16 14h68v72H16z"/><path stroke="#2456d6" stroke-width="5" stroke-linecap="round" d="M28 54h44M28 66h44M28 78h26"/><path fill="#ffc92e" d="m50 18 6 11 12 2-9 9 2 12-11-6-11 6 2-12-9-9 12-2z"/>',run:favorite},
 story:{s:'Make',n:'Silly story maker',d:'Your words make the story ridiculous',c:'#ffd45c',a:'<path fill="#fff" d="M50 26Q30 12 8 20v58q22-8 42 6zM50 26q20-14 42-6v58q-22-8-42 6z"/><path stroke="#ff6f86" stroke-width="5" stroke-linecap="round" d="M18 36q12-3 22 3M18 50q12-3 22 3M60 39q10-6 22-3M60 53q10-6 22-3"/>',run:story},
 monster:{s:'Make',n:'Monster maker',d:'Build it, name it, give it a power',c:'#c9b4ff',a:'<path fill="#7ed67a" d="M20 90Q14 28 50 28t30 62q-8 8-15 0-8 8-15 0-8 8-15 0-8 8-15 0z"/><path fill="#fff3d0" d="M30 38Q18 26 22 8q8 14 18 20zM70 38q12-12 8-30-8 14-18 20z"/><circle cx="50" cy="50" r="14" fill="#fff"/><circle cx="52" cy="51" r="6" fill="#14204a"/><path fill="#14204a" d="M34 68q16 16 32 0z"/>',run:monster},
 music:{s:'Make',n:'Music maker',d:'Tap out your own tune',c:'#a9d7ff',a:'<path fill="#14204a" d="M36 20 82 10v14L44 32v42h-8z"/><path fill="#14204a" d="M74 16h8v48h-8z"/><ellipse cx="32" cy="76" rx="14" ry="10" fill="#ff6f86"/><ellipse cx="70" cy="66" rx="14" ry="10" fill="#7a4bc2"/>',run:music},
 cat:{s:'Play',n:'Cat dash',d:'Jump the books and catch the stars',c:'#ffd45c',a:cat0,run:cat}
};
Object.assign(GAMES.paint,{s:'Make',c:'#ffd45c',a:'<path fill="#fff" d="M50 12c26 0 42 16 42 36 0 14-10 18-22 18-10 0-12 6-8 12 4 8-4 12-12 12C26 90 8 72 8 50s18-38 42-38z"/><circle cx="30" cy="42" r="7" fill="#e5383b"/><circle cx="48" cy="28" r="7" fill="#ffc92e"/><circle cx="68" cy="36" r="7" fill="#2456d6"/><circle cx="30" cy="64" r="7" fill="#2fa84f"/>'});
Object.assign(GAMES.math,{s:'Play',c:'#ffa3ad',a:'<circle cx="50" cy="54" r="36" fill="#fff"/><path fill="#14204a" d="M42 6h16v12H42z"/><path stroke="#2456d6" stroke-width="7" stroke-linecap="round" d="M50 40v28M36 54h28"/>'});
Games.first(add);

// ---- My creations ----
const grid=el('div',{className:'made'}),note=el('p',{textContent:'Things you save will show up here.'});
const KIND={drawing:'Drawing',lesson:'Favorite lesson',story:'Silly story',monster:'Monster',song:'Song'};
let songTimer;const quiet=()=>{clearInterval(songTimer);songTimer=null;for(const b of grid.querySelectorAll('.sing'))b.textContent='Play song'};
Games.quiet=quiet;
Games.made=el('section',{id:'creations'},el('h2',{textContent:'My creations'}),note,grid);
function item(doc,db){
  const d=doc.data(),box=el('article',{});
  if(d.kind==='drawing'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d.img))box.append(el('img',{src:d.img,alt:String(d.title||'My drawing')}));
  if(d.kind==='monster')box.append(monsterPic(d.parts));
  if(d.kind==='lesson')box.append(lessonCard(d));
  else{box.append(el('strong',{textContent:String(d.title||'My drawing')}));if(d.text)box.append(el('p',{textContent:String(d.text)}))}
  const row=el('div',{className:'row'});
  if(d.kind==='song'){const b=btn('Play song',()=>{const on=b.textContent==='Stop';quiet();if(on)return;b.textContent='Stop';let i=0;const s=cleanSong(d.song),go=()=>{beep(s,i%STEPS);if(++i>=32)quiet()};go();songTimer=setInterval(go,Math.min(600,Math.max(120,Number(d.speed)||260)))},'main sing');row.append(b)}
  const x=btn('Delete',async()=>{
    if(x.textContent==='Delete'){x.textContent='Tap again to delete';setTimeout(()=>{x.textContent='Delete'},4000);return}
    x.disabled=true;try{quiet();await db.collection('creations').doc(doc.id).delete()}catch{x.disabled=false;x.textContent='Delete';note.hidden=false;note.textContent='That did not delete. Please try again.'}
  },'del');
  const day=new Date(d.created);
  row.append(x);box.append(el('small',{textContent:(KIND[d.kind]||'Creation')+(isNaN(day)?'':' · '+day.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}))}),row);
  return box;
}
dbReady.then(db=>{
  if(!db){note.textContent='Your creations are not available here. Open this page on claude.ai while signed in.';return}
  const nodes=new Map();
  db.collection('creations').orderBy('created','desc').onSnapshot(s=>{
    const now=new Set(s.docs.map(d=>d.id));for(const k of nodes.keys())if(!now.has(k))nodes.delete(k);
    for(const d of s.docs)if(!nodes.has(d.id))nodes.set(d.id,item(d,db));
    grid.replaceChildren(...s.docs.map(d=>nodes.get(d.id)));
    note.hidden=!s.empty;if(s.empty)note.textContent='Things you save will show up here.';
  },()=>{note.hidden=false;note.textContent='Your creations could not load. Reload this page to try again.'});
});
Games.menu();
}
