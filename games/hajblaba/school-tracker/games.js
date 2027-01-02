// Mini-games for the Games page. Each game has run(box), which draws the game
// and may return a function that tidies up when the player leaves.
{
const $=i=>document.getElementById(i);
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const btn=(text,fn,cls='')=>{const b=el('button',{type:'button',className:cls,textContent:text});b.addEventListener('click',fn);return b};

// Best scores are remembered in this browser.
const best=id=>{try{const v=localStorage.getItem('best-'+id);return v===null?null:Number(v)}catch{return null}};
function record(id,score,low){
  const b=best(id),win=b===null||(low?score<b:score>b);
  if(win)try{localStorage.setItem('best-'+id,score)}catch{}
  return win;
}
function finish(box,id,score,text,low){
  const win=record(id,score,low);
  const again=btn('Play again',()=>open(id),'main');
  box.replaceChildren(el('p',{className:'big',textContent:text}),el('p',{textContent:win?'That is your best so far!':`Your best is ${best(id)}.`}),again);
  again.focus();
}

function quiz(box,id,questions){
  let at=0,score=0;
  const show=()=>{
    const q=questions[at],say=el('p',{className:'say'});say.setAttribute('role','status');
    const opts=el('div',{className:'opts'});
    for(const o of q.options)opts.append(btn(o,e=>{
      const ok=o===q.answer;if(ok)score++;
      for(const b of opts.children){b.disabled=true;if(b.textContent===q.answer)b.classList.add('right')}
      if(!ok)e.currentTarget.classList.add('wrong');
      say.textContent=(ok?'Correct! ':`Not quite. The answer is ${q.answer}. `)+(q.why||'');
      const next=btn(at+1<questions.length?'Next':'See my score',()=>{at++;at<questions.length?show():finish(box,id,score,`You got ${score} out of ${questions.length}!`)},'main');
      box.append(next);next.focus();
    },'opt'));
    box.replaceChildren(el('p',{className:'count',textContent:`Question ${at+1} of ${questions.length}`}),el('p',{className:'big',textContent:q.q}),opts,say);
  };
  show();
}

const WORDS=[['planet','It goes around a star'],['bridge','It helps you cross a river'],['pencil','You write with it'],['castle','A king or queen may live here'],['garden','Flowers grow here'],['winter','The coldest season'],['rocket','It flies to space'],['island','Land with water all around it'],['monkey','It loves to climb trees'],['jungle','A thick, wild forest'],['dragon','A story animal that breathes fire'],['summer','The hottest season'],['library','A place full of books'],['blanket','It keeps you warm in bed'],['weather','Sun, rain, wind or snow'],['kitchen','The room where you cook']];
function scramble(box){
  const words=mix(WORDS).slice(0,6);let at=0,score=0;
  const show=()=>{
    const [word,clue]=words[at];let letters;do letters=mix(word);while(letters.join('')===word);
    const picked=[],slots=el('div',{className:'tiles'}),pool=el('div',{className:'tiles'}),say=el('p',{className:'say'}),end=el('div',{className:'row'});
    slots.setAttribute('aria-label','Your word');say.setAttribute('role','status');
    let over=false;
    const next=()=>{at++;at<words.length?show():finish(box,'scramble',score,`You solved ${score} of ${words.length} words!`)};
    const done=t=>{over=true;say.textContent=t;draw();const n=btn(at+1<words.length?'Next word':'See my score',next,'main');end.replaceChildren(n);n.focus()};
    const draw=()=>{
      slots.replaceChildren(...[...word].map((_,i)=>{const p=picked[i],b=btn(p===undefined?'':letters[p],()=>{picked.splice(i,1);say.textContent='';draw()},'tile slot');b.disabled=over||p===undefined;b.setAttribute('aria-label',p===undefined?'Empty space':`Take back ${letters[p]}`);return b}));
      pool.replaceChildren(...letters.map((l,i)=>{const b=btn(l,()=>{
        picked.push(i);draw();
        if(picked.length===word.length){if(picked.map(p=>letters[p]).join('')===word){score++;done('You got it!')}else say.textContent='Not yet. Tap a letter in your word to take it back.'}
      },'tile');b.disabled=over||picked.includes(i);return b}));
    };
    end.append(btn('Show me the word',()=>done(`The word was ${word}.`)));
    box.replaceChildren(el('p',{className:'count',textContent:`Word ${at+1} of ${words.length}`}),el('p',{className:'big',textContent:clue}),slots,pool,say,end);draw();
  };
  show();
}

const SPELL=[['because','becuase','becouse'],['friend','freind','frend'],['beautiful','beutiful','beautifull'],['favorite','favrite','favorit'],['different','diffrent','diferent'],['believe','beleive','belive'],['tomorrow','tommorow','tomorow'],['separate','seperate','seprate'],['definitely','definately','definitly'],['surprise','suprise','surprize'],['necessary','neccessary','necesary'],['library','libary','librery'],['February','Febuary','Februery'],['Wednesday','Wensday','Wednsday'],['receive','recieve','receeve'],['island','iland','islend']];

const OPP=[['hot','cold'],['early','late'],['ancient','modern'],['brave','afraid'],['empty','full'],['rough','smooth'],['noisy','quiet'],['victory','defeat'],['expand','shrink'],['generous','selfish'],['whisper','shout'],['arrive','leave']];
function pairs(box){
  const cards=mix(mix(OPP).slice(0,6).flatMap((p,i)=>p.map(w=>({w,i}))));
  let up=[],moves=0,found=0,timer;
  const say=el('p',{className:'say',textContent:'Turn over two cards. Find the words that are opposites.'});say.setAttribute('role','status');
  const grid=el('div',{className:'cards'});
  const hide=()=>{clearTimeout(timer);for(const c of up){c.b.textContent='?';c.b.classList.remove('up');c.b.setAttribute('aria-label','Hidden card')}up=[]};
  for(const c of cards){
    c.b=btn('?',()=>{
      if(up.length===2)hide();
      if(c.ok||up.includes(c))return;
      c.b.textContent=c.w;c.b.classList.add('up');c.b.setAttribute('aria-label',c.w);up.push(c);
      if(up.length<2)return;
      moves++;
      if(up[0].i===up[1].i){
        for(const x of up){x.ok=true;x.b.classList.add('right')}
        say.textContent=`${up[0].w} and ${up[1].w} are opposites!`;up=[];
        if(++found===6)timer=setTimeout(()=>finish(box,'pairs',moves,`All matched in ${moves} turns!`,true),1100);
      }else{say.textContent=`${up[0].w} and ${up[1].w} are not opposites.`;timer=setTimeout(hide,1500)}
    },'card');
    c.b.setAttribute('aria-label','Hidden card');grid.append(c.b);
  }
  box.replaceChildren(say,grid);
  return()=>clearTimeout(timer);
}

const PLANETS=[['Mercury','#a9a4a0',34],['Venus','#e8c27a',46],['Earth','#3f8fe0',48],['Mars','#d5593b',40],['Jupiter','#d9a066',84],['Saturn','#ecd08f',74],['Uranus','#8fdbe0',62],['Neptune','#4668e0',60]];
function planets(box){
  let at=0,wrong=0;
  const say=el('p',{className:'say',textContent:'Tap the planets in order. Start with the one closest to the Sun.'});say.setAttribute('role','status');
  const line=el('ol',{className:'orbit'}),pool=el('div',{className:'sky'});
  for(const p of mix(PLANETS)){
    const ball=el('span',{className:'ball'});ball.style.cssText=`width:${p[2]}px;height:${p[2]}px;background:radial-gradient(circle at 32% 30%,#ffffff99,transparent 45%),${p[1]}`;
    const b=btn('',()=>{
      if(p!==PLANETS[at]){wrong++;say.textContent=`${p[0]} is not next. Try again!`;return}
      at++;b.disabled=true;line.append(el('li',{textContent:p[0]}));say.textContent=`Yes! ${p[0]} is number ${at}.`;
      if(at===8)finish(box,'planets',wrong,wrong?`All 8 in order, with ${wrong} ${wrong===1?'miss':'misses'}!`:'Perfect! All 8 in order with no misses!',true);
    },'planet');
    b.append(ball,p[0]);pool.append(b);
  }
  box.replaceChildren(say,pool,line);
}

const MATTER=[['Ice cube','Solid'],['Rock','Solid'],['Wooden spoon','Solid'],['Gold ring','Solid'],['Sand grain','Solid','Each tiny grain keeps its own shape.'],['Orange juice','Liquid'],['Rain','Liquid'],['Cooking oil','Liquid'],['Honey','Liquid','It flows slowly, but it still flows.'],['Lava','Liquid','Lava is melted rock.'],['Oxygen','Gas','At room temperature, oxygen is a gas in the air.'],['Helium in a balloon','Gas'],['Air in a tire','Gas'],['Water vapor','Gas','It is water in the air that you cannot see.']];
const FACTS=[['The Sun is a star.',1,'It is the closest star to Earth.'],['Spiders are insects.',0,'Spiders have 8 legs. Insects have 6.'],['Plants use sunlight to make their food.',1,'This is called photosynthesis.'],['Sound can travel through empty space.',0,'Sound needs something to move through, like air or water.'],['The Moon goes around Earth.',1,'One trip takes about 27 days.'],['Whales are fish.',0,'Whales are mammals and breathe air.'],['A magnet sticks to every metal.',0,'It sticks to iron and steel, but not to gold or copper.'],['Your heart pumps blood around your body.',1,'It works all day and all night.'],['Lightning comes before the thunder you hear.',1,'Light travels much faster than sound.'],['Bats are blind.',0,'Bats can see. Many also use echoes to find their way.'],['Ice floats on water.',1,'Ice is less dense than liquid water.'],['Mushrooms are plants.',0,'Mushrooms are fungi.'],['A caterpillar can become a butterfly.',1,'The change is called metamorphosis.'],['Earth is the biggest planet.',0,'Jupiter is the biggest planet in our solar system.']];

function math(box){
  let tick;
  const setup=()=>{
    const op=el('select',{id:'mathOp'}),lv=el('select',{id:'mathLevel'});
    for(const [v,t] of [['mix','A mix'],['+','Adding'],['-','Taking away'],['×','Multiplying'],['÷','Dividing']])op.add(new Option(t,v));
    for(const [v,t] of [[1,'Easy'],[2,'Medium'],[3,'Hard']])lv.add(new Option(t,v));
    try{op.value=localStorage.getItem('mathOp')||'mix';lv.value=localStorage.getItem('mathLevel')||'1'}catch{}
    if(!op.value)op.value='mix';if(!lv.value)lv.value='1';
    box.replaceChildren(el('p',{className:'big',textContent:'How many can you solve in 60 seconds?'}),
      el('div',{className:'tools two'},el('label',{textContent:'Practice'},op),el('label',{textContent:'Level'},lv)),
      btn('Start',()=>{try{localStorage.setItem('mathOp',op.value);localStorage.setItem('mathLevel',lv.value)}catch{}play(op.value,Number(lv.value))},'main'));
  };
  const make=(op,l)=>{
    if(op==='mix')op=['+','-','×','÷'][rnd(0,3)];
    const big=[0,10,50,500][l],t=[0,5,10,12][l];let a,b;
    if(op==='+'){a=rnd(1,big);b=rnd(1,big);return[`${a} + ${b}`,a+b]}
    if(op==='-'){a=rnd(1,big);b=rnd(0,a);return[`${a} − ${b}`,a-b]}
    a=rnd(l===3?3:1,t);b=rnd(l===3?3:1,t);
    return op==='×'?[`${a} × ${b}`,a*b]:[`${a*b} ÷ ${a}`,b];
  };
  const play=(op,l)=>{
    const end=Date.now()+60000;let score=0,q=make(op,l);
    const time=el('p',{className:'count'}),ask=el('label',{className:'big',textContent:q[0],htmlFor:'mathAnswer'}),say=el('p',{className:'say'});
    const input=el('input',{id:'mathAnswer',inputMode:'numeric',autocomplete:'off',maxLength:6});say.setAttribute('role','status');
    const form=el('form',{className:'answer'},input,el('button',{className:'main',textContent:'Check'}));
    form.addEventListener('submit',e=>{
      e.preventDefault();if(!/^\d+$/.test(input.value.trim()))return;
      if(Number(input.value)===q[1]){score++;say.textContent='Correct!'}else say.textContent=`${q[0]} = ${q[1]}`;
      const last=q[0];do q=make(op,l);while(q[0]===last);
      ask.textContent=q[0];input.value='';input.focus();count();
    });
    const count=()=>{
      const left=Math.max(0,Math.ceil((end-Date.now())/1000));time.textContent=`${left} seconds left · ${score} correct`;
      if(!left){clearInterval(tick);finish(box,'math',score,`Time is up! You solved ${score}.`)}
    };
    box.replaceChildren(time,ask,form,say);count();tick=setInterval(count,250);input.focus();
  };
  setup();
  return()=>clearInterval(tick);
}

const IDEAS=['a treehouse in the clouds','a fish wearing a hat','your dream bedroom','a robot making breakfast','a city under the sea','an animal nobody has seen before','a snowy mountain at sunset','your favorite food with a face','a garden on the Moon','a surfing penguin'];
const COLORS=[['Black','#1c1c28'],['Red','#e5383b'],['Orange','#ff8c1a'],['Yellow','#ffd21f'],['Green','#2fa84f'],['Light blue','#4fb3e8'],['Blue','#2456d6'],['Purple','#8a4fd3'],['Pink','#ff7fb0'],['Brown','#8b5a2b'],['White','#ffffff']];
function paint(box,{key='painting',ideas=IDEAS.map(i=>'Paint '+i),next='New idea',ask='What is it called?'}={}){
  const c=el('canvas',{width:1000,height:640,className:'paper'}),g=c.getContext('2d',{willReadFrequently:true});
  c.setAttribute('role','img');c.setAttribute('aria-label','Your painting');
  let color=COLORS[6][1],size=14,last=null,undo=[],changed=false,idea=key==='holiday'?ideas[0]:ideas[rnd(0,ideas.length-1)];
  const blank=()=>{g.fillStyle='#fff';g.fillRect(0,0,1000,640)};blank();
  try{const old=localStorage.getItem(key);if(old?.startsWith('data:image/')){const i=new Image();i.onload=()=>{if(!changed)g.drawImage(i,0,0)};i.src=old}}catch{}
  const keep=()=>{try{localStorage.setItem(key,c.toDataURL('image/png'))}catch{}};
  const mark=()=>{changed=true;undo.push(g.getImageData(0,0,1000,640));if(undo.length>12)undo.shift()};
  const at=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*1000/r.width,(e.clientY-r.top)*640/r.height]};
  const line=p=>{g.strokeStyle=color;g.lineWidth=size;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(...last);g.lineTo(p[0]+.01,p[1]);g.stroke();last=p};
  c.addEventListener('pointerdown',e=>{if(last||e.button)return;e.preventDefault();c.setPointerCapture(e.pointerId);c.dataset.p=e.pointerId;mark();last=at(e);line(last)});
  c.addEventListener('pointermove',e=>{if(last&&c.dataset.p===String(e.pointerId))line(at(e))});
  for(const t of ['pointerup','pointercancel'])c.addEventListener(t,e=>{if(last&&c.dataset.p===String(e.pointerId)){last=null;keep()}});
  const title=el('p',{className:'big'}),setIdea=()=>{title.textContent=idea};setIdea();
  const press=(group,b)=>{for(const x of group.children)x.setAttribute('aria-pressed',x===b)};
  const pal=el('div',{className:'row pal'}),sizes=el('div',{className:'row'});
  for(const [n,h] of COLORS){const b=btn('',()=>{color=h;press(pal,b)},'swatch');b.style.background=h;b.setAttribute('aria-label',n);b.setAttribute('aria-pressed',h===color);pal.append(b)}
  for(const [n,s] of [['Thin',5],['Medium',14],['Thick',36],['Huge',90]]){const b=btn(n,()=>{size=s;press(sizes,b)},'size');b.setAttribute('aria-pressed',s===size);sizes.append(b)}
  const name=Games.field('name-'+key,ask,'Type a title');
  const save=Games.saver(()=>{
    if(!name.input.value.trim())return 'Give your picture a title first.';
    const small=el('canvas',{width:700,height:448});small.getContext('2d').drawImage(c,0,0,700,448);
    return{kind:'drawing',title:name.input.value.trim(),img:small.toDataURL('image/jpeg',.75)};
  },()=>{Games.forget(['name-'+key]);name.input.value=''});
  box.replaceChildren(title,pal,sizes,c,el('div',{className:'row'},
    btn(next,()=>{idea=mix(ideas.filter(i=>i!==idea))[0];setIdea()}),
    btn('Undo',()=>{const u=undo.pop();if(u){g.putImageData(u,0,0);keep()}}),
    btn('Clear the page',()=>{mark();blank();keep()})),
    el('p',{className:'count',textContent:'Paint with white to erase.'}),name,save);
}

const GAMES={
  scramble:{s:'English',n:'Word scramble',d:'Put the letters in order',run:scramble},
  spell:{s:'English',n:'Spelling star',d:'Find the right spelling',run:b=>quiz(b,'spell',mix(SPELL).slice(0,8).map(w=>({q:'Which one is spelled correctly?',options:mix(w),answer:w[0]})))},
  pairs:{s:'English',n:'Opposite pairs',d:'Match words that are opposites',low:1,run:pairs},
  planets:{s:'Science',n:'Planet line-up',d:'Put the planets in order',low:1,run:planets},
  matter:{s:'Science',n:'Solid, liquid or gas?',d:'Sort things from everyday life',run:b=>quiz(b,'matter',mix(MATTER).slice(0,8).map(([q,answer,why])=>({q,answer,why,options:['Solid','Liquid','Gas']})))},
  facts:{s:'Science',n:'Fact or fib?',d:'Decide if it is true',run:b=>quiz(b,'facts',mix(FACTS).slice(0,8).map(([q,t,why])=>({q,why,answer:t?'Fact':'Fib',options:['Fact','Fib']})))},
  math:{s:'Math',n:'Math dash',d:'Beat the 60 second clock',run:math},
  paint:{s:'Art',n:'Paint studio',d:'Get an idea and paint it',run:paint}
};
const UNIT={cat:'stars',pairs:'turns',planets:'misses',math:'solved',scramble:'of 6',spell:'of 8',matter:'of 8',facts:'of 8'};
let tidy=null;
function menu(){
  tidy?.();tidy=null;$('stage').hidden=true;$('menu').hidden=false;$('play').replaceChildren();
  $('menu').replaceChildren(...[['School','School games'],['Make','Make something'],['Play','Just for fun'],['Learn','Quick brain games']].map(([s,title])=>{
    const list=el('div',{className:'games '+s.toLowerCase()});
    for(const [id,g] of Object.entries(GAMES))if((g.s===s)||(s==='Learn'&&!['School','Make','Play'].includes(g.s))){
      const b=btn('',()=>open(id),'game '+g.s.toLowerCase()),v=best(id);b.id='game-'+id;if(g.c)b.style.background=g.c;
      if(g.a){const p=el('span',{className:'art0'});p.innerHTML=`<svg viewBox="0 0 100 100" aria-hidden="true">${g.a}</svg>`;b.append(p)}
      b.append(el('strong',{textContent:g.n}),el('span',{textContent:g.d}));
      if(v!==null&&UNIT[id])b.append(el('span',{className:'best',textContent:`Best: ${v} ${UNIT[id]}`}));
      list.append(b);
    }
    return el('section',{},el('h2',{textContent:title}),list);
  }));
  if(Games.made)$('menu').children[1].after(Games.made);
}
function open(id){
  Games.quiet?.();
  tidy?.();$('menu').hidden=true;$('stage').hidden=false;$('stage').dataset.game=id;
  $('gameName').textContent=GAMES[id].n;tidy=GAMES[id].run($('play'))||null;$('gameName').focus();
}
$('back').addEventListener('click',()=>{const id=$('stage').dataset.game;menu();$('game-'+id)?.focus()});
// make.js adds its activities through this. first() puts them ahead of the others.
window.Games={open,UNIT,el,btn,mix,rnd,finish,paint,GAMES,menu,first(more){const old={...GAMES};for(const k in GAMES)delete GAMES[k];Object.assign(GAMES,more,old)}};
menu();

// Pages: #lessons, #myyear, #notes, #games and #yoga
function view(){
  const v=['myyear','notes','games','yoga'].includes(location.hash.slice(1))?location.hash.slice(1):'lessons';
  for(const e of document.querySelectorAll('.v-lessons,.v-myyear,.v-notes,.v-games,.v-yoga'))e.toggleAttribute('hidden',!e.classList.contains('v-'+v));
  for(const a of document.querySelectorAll('nav a'))a.hash==='#'+v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
  if(v!=='games'){Games.quiet?.();if(!$('stage').hidden)menu()}
}
addEventListener('hashchange',view);view();
}
