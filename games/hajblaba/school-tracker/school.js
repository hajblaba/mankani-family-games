// School games: pack the backpack, pop the balloons, and the word hunt.
{
const {el,btn,mix,rnd,finish}=Games,$=i=>document.getElementById(i);
const image=svg=>{const i=new Image();i.src='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="140" height="140">${svg}</svg>`);return i};

// ---- Backpack catch ----
const BAG='<path fill="none" stroke="#a83244" stroke-width="8" d="M36 20q0-14 14-14t14 14"/><path fill="#e5484d" d="M16 46q0-30 34-30t34 30v44q0 6-6 6H22q-6 0-6-6z"/><path fill="#c23a45" d="M26 58h48v28H26z"/><path stroke="#ffc92e" stroke-width="5" stroke-linecap="round" d="M30 66h40"/><g fill="#14204a"><circle cx="38" cy="38" r="4"/><circle cx="62" cy="38" r="4"/></g><path d="M43 46q7 7 14 0" fill="none" stroke="#14204a" stroke-width="4" stroke-linecap="round"/>';
const RULER='<g transform="rotate(-35 50 50)"><path fill="#ffd45c" d="M6 36h88v28H6z"/><path stroke="#a86b00" stroke-width="4" d="M18 36v12M32 36v8M46 36v12M60 36v8M74 36v12"/></g>';
const SOCK='<path fill="#8fae5d" d="M34 10h30v44l22 18q8 12-6 18-12 4-22-4L38 68q-4-4-4-10z"/><path fill="#6b8a3d" d="M34 10h30v12H34z"/><path d="M14 24q8-6 0-14M20 50q8-6 0-14" fill="none" stroke="#6b8a3d" stroke-width="5" stroke-linecap="round"/>';
const PEEL='<path fill="#ffd21f" d="M46 14h10l4 26q26 10 30 40-20-4-32-22-2 22-14 34-10-14-8-34-12 14-28 16 6-26 32-36z"/><path fill="#7a4a2a" d="M46 8h10v9H46z"/>';
let pics;
function backpack(box){
  pics??={bag:image(BAG),good:[DECO[1],DECO[2],DECO[3],DECO[5],RULER].map(image),bad:[SOCK,PEEL].map(image)};
  const W=900,H=460,c=el('canvas',{width:W,height:H,className:'paper dash',tabIndex:0}),g=c.getContext('2d');
  c.setAttribute('role','img');c.setAttribute('aria-label','Backpack catch. Move with the left and right arrow keys, or your finger.');
  const say=el('p',{className:'say',textContent:'Move your finger, your mouse or the arrow keys. School things are 1 point. Stinky socks and banana peels take away 2!'}),go=btn('Start packing',()=>start(),'main');
  let run=false,raf=0,last=0,x=450,aim=450,held=0,things=[],pops=[],score=0,left=45,next=0;
  const draw=()=>{
    g.fillStyle='#bfe6ff';g.fillRect(0,0,W,H);g.fillStyle='#fff';for(const [a,b] of [[120,90],[420,60],[720,110]]){for(const [q,r] of [[-34,20],[0,30],[36,22]]){g.beginPath();g.ellipse(a+q,b,r+12,r,0,0,7);g.fill()}}
    g.fillStyle='#58c08a';g.fillRect(0,H-46,W,46);
    for(const o of things){g.save();g.translate(o.x,o.y);g.rotate(o.a);if(o.p.complete&&o.p.naturalWidth)g.drawImage(o.p,-36,-36,72,72);g.restore()}
    if(pics.bag.complete&&pics.bag.naturalWidth)g.drawImage(pics.bag,x-66,H-150,132,132);
    g.textAlign='center';g.font='600 38px Fredoka, sans-serif';for(const p of pops){g.globalAlpha=Math.max(0,p.t);g.fillStyle=p.n>0?'#17734a':'#c02f45';g.fillText(p.n>0?'+1':'−2',p.x,p.y-60*(1-p.t))}g.globalAlpha=1;
    g.fillStyle='#14204a';g.font='600 30px Fredoka, sans-serif';g.textAlign='left';g.fillText(`Packed: ${score}`,22,42);g.textAlign='right';g.fillText(`${Math.ceil(left)} seconds`,W-22,42);
  };
  const loop=now=>{
    if(!run)return;const dt=Math.min(.034,(now-last)/1000||0);last=now;left-=dt;
    if(left<=0){run=false;finish(box,'backpack',score,`You packed ${score} ${score===1?'point':'points'} of school stuff!`);return}
    if(held)aim=Math.min(W-60,Math.max(60,aim+held*760*dt));x+=(aim-x)*Math.min(1,dt*14);
    if((next-=dt)<0){const bad=Math.random()<.28;things.push({x:rnd(60,W-60),y:-40,a:0,s:Math.random()<.5?-1:1,v:rnd(170,240)+(45-left)*4,bad,p:mix(bad?pics.bad:pics.good)[0]});next=.75-(45-left)*.007}
    things=things.filter(o=>{o.y+=o.v*dt;o.a+=o.s*dt*1.5;
      if(o.y>H-140&&o.y<H-60&&Math.abs(o.x-x)<72){const n=o.bad?-2:1;score=Math.max(0,score+n);pops.push({x:o.x,y:H-150,n,t:1});return false}return o.y<H+50});
    pops=pops.filter(p=>(p.t-=dt*1.4)>0);draw();raf=requestAnimationFrame(loop);
  };
  const start=()=>{if(run)return;run=true;go.hidden=true;last=performance.now();c.focus({preventScroll:true});raf=requestAnimationFrame(loop)};
  c.addEventListener('pointerdown',e=>{e.preventDefault();c.focus({preventScroll:true})});
  for(const t of ['pointerdown','pointermove'])c.addEventListener(t,e=>{const r=c.getBoundingClientRect();aim=Math.min(W-60,Math.max(60,(e.clientX-r.left)*W/r.width))});
  c.addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();held=d}});
  c.addEventListener('keyup',e=>{if({ArrowLeft:-1,ArrowRight:1}[e.key]===held)held=0});c.addEventListener('blur',()=>{held=0});
  box.replaceChildren(say,go,c);draw();const t=setTimeout(()=>{if(!run)draw()},300);
  return()=>{run=false;clearTimeout(t);cancelAnimationFrame(raf)};
}

// ---- Balloon pop ----
const BALLOONS=['#e5484d','#2456d6','#17734a','#7a4bc2','#b34d00'];
function balloons(box){
  let timer,end=0,score=0,row=0,answer=0;
  const top=el('p',{className:'count'}),ask=el('p',{className:'big sum'}),sky=el('div',{className:'balloons'}),say=el('p',{className:'say'});say.setAttribute('role','status');
  const pick=l=>{
    const kind=rnd(0,l===1?1:2),m=[0,10,30,90][l];let a,b;
    if(kind===0){a=rnd(1,m);b=rnd(1,m);answer=a+b;return `${a} + ${b}`}
    if(kind===1){a=rnd(2,m);b=rnd(1,a);answer=a-b;return `${a} − ${b}`}
    a=rnd(2,l===2?6:12);b=rnd(2,l===2?6:12);answer=a*b;return `${a} × ${b}`;
  };
  const round=l=>{
    const q=pick(l),nums=new Set([answer]);while(nums.size<5){const n=answer+rnd(-6,6);if(n>=0)nums.add(n)}
    ask.textContent=`${q} = ?`;
    sky.replaceChildren(...mix([...nums]).map((n,i)=>{
      const b=btn(String(n),()=>{
        if(n===answer){score++;row++;say.textContent=row>2?`${row} in a row!`:'Pop!';glitter(b.getBoundingClientRect());round(l);count();sky.children[0]?.focus({preventScroll:true})}
        else{row=0;b.disabled=true;b.classList.add('popped');say.textContent=`Not ${n}. Try another balloon!`}
      },'balloon');
      b.style.cssText=`background:${BALLOONS[i]};animation-delay:-${i*.7}s`;return b}));
  };
  const count=()=>{const s=Math.max(0,Math.ceil((end-Date.now())/1000));top.textContent=`${s} seconds left · ${score} popped`;if(!s){clearInterval(timer);finish(box,'balloons',score,`You popped ${score} ${score===1?'balloon':'balloons'}!`)}};
  const play=l=>{end=Date.now()+60000;box.replaceChildren(top,ask,sky,say);round(l);count();timer=setInterval(count,250)};
  box.replaceChildren(el('p',{className:'big',textContent:'Pop the balloon with the right answer!'}),el('div',{className:'row'},btn('Easy',()=>play(1),'main'),btn('Medium',()=>play(2),'main'),btn('Tricky',()=>play(3),'main')));
  return()=>clearInterval(timer);
}

// ---- Word hunt ----
const WORDS=['PENCIL','TEACHER','RECESS','LUNCH','SCIENCE','READING','MUSIC','LIBRARY','PAPER','CRAYON','FRIENDS','HISTORY','GLUE','ERASER','LOCKER','BOOKS'];
function words(box){
  const N=9,own=[...new Set((window.schoolNow?.items||[]).flatMap(x=>`${x.subject} ${x.lesson}`.toUpperCase().match(/\b[A-Z]{4,8}\b/g)||[]))].filter(w=>!['WITH','FROM','THIS','THAT','ABOUT','WHAT','LESSON'].includes(w));
  const chosen=[...new Set([...mix(own).slice(0,3),...mix(WORDS)])],grid=Array(N*N).fill(''),spots=new Map();
  for(const w of chosen){
    if(spots.size===6)break;
    for(let t=0;t<200;t++){
      const [dx,dy]=[[1,0],[0,1],[1,1]][rnd(0,2)],x=rnd(0,N-1-dx*(w.length-1)),y=rnd(0,N-1-dy*(w.length-1)),at=[...w].map((_,i)=>(y+dy*i)*N+x+dx*i);
      if(at.every((p,i)=>!grid[p]||grid[p]===w[i])){at.forEach((p,i)=>grid[p]=w[i]);spots.set(w,at);break}
    }
  }
  const fill='BCDFGHJKLMNPRSTVWY';grid.forEach((l,i)=>{if(!l)grid[i]=fill[rnd(0,fill.length-1)]});
  const began=Date.now(),found=new Set(),say=el('p',{className:'say',textContent:'Tap the first letter of a word, then its last letter.'});say.setAttribute('role','status');
  const list=el('ul',{className:'hunt'}),board=el('div',{className:'letters'});let from=null,timer;
  const names=()=>list.replaceChildren(...[...spots.keys()].map(w=>el('li',{className:found.has(w)?'did':'',textContent:w.toLowerCase()})));
  const cells=grid.map((l,i)=>btn(l,()=>{
    if(from===null){from=i;cells[i].classList.add('pick');return}
    const a=from;from=null;cells[a].classList.remove('pick');if(a===i)return;
    const hit=[...spots].find(([w,p])=>!found.has(w)&&((p[0]===a&&p.at(-1)===i)||(p[0]===i&&p.at(-1)===a)));
    if(!hit){say.textContent='Not a word from the list. Try again!';return}
    found.add(hit[0]);hit[1].forEach(p=>cells[p].classList.add('got'));names();say.textContent=`You found ${hit[0].toLowerCase()}!`;glitter(cells[i].getBoundingClientRect());
    if(found.size===spots.size){const s=Math.round((Date.now()-began)/1000);timer=setTimeout(()=>finish(box,'words',s,`You found every word in ${s} seconds!`,true),1200)}
  },'letter'));
  board.append(...cells);names();box.replaceChildren(say,list,board);
  return()=>clearTimeout(timer);
}

Object.assign(Games.UNIT,{backpack:'packed',balloons:'popped',words:'seconds'});
const NEW={
 backpack:{s:'School',n:'Backpack catch',d:'Catch school stuff and dodge the stinky socks',c:'#83dcd2',a:BAG,run:backpack},
 balloons:{s:'School',n:'Balloon pop',d:'Pop the balloon with the right answer',c:'#ffa3ad',a:'<path stroke="#14204a" stroke-width="3" fill="none" d="M34 60q8 16 14 34M68 52q-10 24-18 42"/><ellipse cx="32" cy="36" rx="22" ry="26" fill="#2456d6"/><ellipse cx="68" cy="30" rx="21" ry="25" fill="#7a4bc2"/><g fill="#fff"><path d="M29 24h7v24h-7zM56 27h24v7H56z"/><path d="M65 18h7v24h-7z"/></g>',run:balloons},
 words:{s:'School',n:'Word hunt',d:'Find hidden words, even from your own lessons',c:'#ffd45c',a:'<rect x="8" y="8" width="66" height="66" rx="8" fill="#fff"/><g fill="#7a4bc2"><path d="M18 18h12v12H18zM36 18h12v12H36zM54 18h12v12H54zM18 36h12v12H18zM36 54h12v12H36z"/></g><path fill="#ff6f86" d="M36 36h12v12H36zM54 54h12v12H54z"/><circle cx="66" cy="64" r="20" fill="#bfe6ff80" stroke="#14204a" stroke-width="7"/><path stroke="#14204a" stroke-width="10" stroke-linecap="round" d="m82 80 10 12"/>',run:words}};
Games.first(NEW);Games.menu();

// Start a game right from the home page.
$('homeGames').append(...[...Object.entries(NEW),['cat',Games.GAMES.cat]].map(([id,x])=>{
  const b=btn('',()=>{location.hash='games';Games.open(id)},'game'),p=el('span',{className:'art0'});b.style.background=x.c;
  p.innerHTML=`<svg viewBox="0 0 100 100" aria-hidden="true">${x.a}</svg>`;b.append(p,el('strong',{textContent:x.n}),el('span',{textContent:x.d}));return b}));
}
