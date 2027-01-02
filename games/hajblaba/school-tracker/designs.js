// Homepage designs. Each one has its own colors, background drawings and scene.
{
const $=i=>document.getElementById(i),I='#14204a';
const face=(x,y,w=13,c=I)=>`<g transform="translate(${x} ${y})"><g fill="${c}"><circle class="eye" cx="${-w}" r="4.5"/><circle class="eye" cx="${w}" r="4.5"/></g><path d="M${-w+3} 11q${w-3} 11 ${2*w-6} 0" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/><g fill="#ff8fa3"><circle cx="${-w-10}" cy="10" r="4.5"/><circle cx="${w+10}" cy="10" r="4.5"/></g></g>`;
const pal=(x,y,d)=>`<g transform="translate(${x} ${y})"><g class="pal-hop">${d}</g></g>`;
const move=(name,sec,d,extra='')=>`<g style="animation:${name} ${sec}s ease-in-out infinite alternate;${extra}">${d}</g>`;
const at=(x,y,d)=>`<g transform="translate(${x} ${y})">${d}</g>`;
const star4='M0-10Q1.5-1.5 10 0 1.5 1.5 0 10-1.5 1.5-10 0-1.5-1.5 0-10Z';
const FOOT='transform-origin:50% 100%';

const D={
 rocket:'<path fill="#fff" d="M50 6c18 16 20 40 14 62H36C30 46 32 22 50 6z"/><path fill="#ff6f86" d="M36 46 20 72l18-4zM64 46l16 26-18-4z"/><circle cx="50" cy="38" r="9" fill="#4fb3e8"/><path fill="#ffc92e" d="M40 70h20l-10 24z"/>',
 planet:'<circle cx="50" cy="50" r="27" fill="#ff9d5c"/><path fill="#ffc48a" d="M26 38h48l3 9H23z"/><ellipse cx="50" cy="52" rx="45" ry="10" fill="none" stroke="#ffe07a" stroke-width="6"/>',
 star:'<path fill="#ffc92e" d="m50 8 13 27 30 4-22 20 6 30-27-15-27 15 6-30L7 39l30-4z"/>',
 fish:'<path fill="#ff8a3d" d="M66 50 94 28v44z"/><ellipse cx="42" cy="50" rx="34" ry="23" fill="#ff8a3d"/><path fill="#fff" d="M46 28q-9 22 0 44 9 0 13-3-8-19 0-38-5-3-13-3z"/><circle cx="24" cy="44" r="5" fill="#14204a"/>',
 shell:'<path fill="#ff9fc4" d="M50 88 12 44q2-28 38-32 36 4 38 32z"/><path fill="none" stroke="#fff" stroke-width="4" d="M50 84V16M50 84 30 22M50 84 70 22M48 84 16 38M52 84 84 38"/>',
 octo:'<path fill="#a06be0" d="M18 50a32 34 0 0 1 64 0v32q-6 10-12 0-5-8-10 0-5 10-10 0-5-8-10 0-5 10-10 0-6-8-12 0z"/><circle cx="38" cy="48" r="5" fill="#14204a"/><circle cx="62" cy="48" r="5" fill="#14204a"/><path d="M42 60q8 8 16 0" fill="none" stroke="#14204a" stroke-width="4" stroke-linecap="round"/>',
 flake:'<g fill="none" stroke="#5aa9e6" stroke-width="7" stroke-linecap="round"><path d="M50 10v80M15 30l70 40M85 30 15 70"/><path d="m40 16 10 10 10-10M40 84l10-10 10 10"/></g>',
 mitten:'<path fill="#e5484d" d="M32 70V34a20 20 0 0 1 40 0v36zM34 60Q10 60 12 44q4-10 14-4l8 8z"/><rect x="28" y="68" width="48" height="18" rx="7" fill="#fff"/><path stroke="#fff" stroke-width="4" d="M36 42h32"/>',
 cocoa:'<path fill="none" stroke="#c0563b" stroke-width="8" d="M68 48h8a11 11 0 0 1 0 24h-8"/><path fill="#e0704f" d="M18 38h52v36a14 14 0 0 1-14 14H32a14 14 0 0 1-14-14z"/><ellipse cx="44" cy="38" rx="26" ry="8" fill="#6b3b24"/><g fill="#fff"><rect x="30" y="29" width="13" height="11" rx="3"/><rect x="46" y="31" width="13" height="11" rx="3"/></g><path d="M34 20q-6-7 0-13M50 20q-6-7 0-13" fill="none" stroke="#9db8d8" stroke-width="4" stroke-linecap="round"/>'};

const twinkles=[[90,50],[190,120],[270,40],[470,60],[520,170],[720,50],[690,150],[880,170],[1060,60],[1140,150]].map(([x,y],i)=>at(x,y,`<path fill="${['#ffe07a','#fff','#8ff0e2'][i%3]}" d="${star4}" style="animation:twinkle ${3+i%3}s ease-in-out -${i}s infinite"/>`)).join('');
const space=twinkles
 +at(340,92,`<g class="pal-hop"><circle r="54" fill="#ff9d5c"/><path fill="#ffc48a" d="M-50-20h100q4 8 4 14H-54q0-7 4-14z"/><ellipse rx="86" ry="17" cy="6" fill="none" stroke="#ffe07a" stroke-width="8"/>${face(0,12)}</g>`)
 +at(860,86,move('sway',4,`<g class="pal-hop"><circle r="38" fill="#5cc8b4"/><circle cx="-14" cy="-16" r="8" fill="#3aa08d"/><circle cx="20" cy="-20" r="5" fill="#3aa08d"/>${face(0,2,11)}</g>`))
 +at(600,130,move('floaty',3,`<g class="pal-hop"><path fill="#ffc92e" d="M-15 70h30L0 116z"/><path fill="#ff6f86" d="M-9 70H9L0 98z"/><path fill="#ff6f86" d="M-32 24-60 74l32-8zM32 24l28 50-32-8z"/><path fill="#fff" d="M0-96c36 34 42 100 28 168h-56C-42 4-36-62 0-96z"/><path fill="#ff6f86" d="M0-96c14 13 23 28 29 45h-58C-23-68-14-83 0-96z"/><circle cy="-14" r="25" fill="#bfe9ff" stroke="#9aa6cf" stroke-width="5"/>${face(0,-18,8)}</g>`))
 +`<path fill="#a9a0d6" d="M0 262Q300 210 620 246T1200 240V320H0z"/><path fill="#cdc6ee" d="M0 290Q340 254 700 284T1200 276V320H0z"/><g fill="#8d84c0"><ellipse cx="170" cy="262" rx="44" ry="9"/><ellipse cx="560" cy="268" rx="34" ry="7"/><ellipse cx="990" cy="264" rx="52" ry="10"/></g>`
 +pal(430,306,`<rect x="-24" y="-52" width="48" height="50" rx="16" fill="#fff"/><path fill="#d5daf0" d="M-20-8h16V0h-16zM4-8h16V0H4z"/><rect x="-11" y="-36" width="22" height="14" rx="4" fill="#ff6f86"/><circle cy="-78" r="36" fill="#fff"/><circle cy="-78" r="29" fill="#2b2f77"/><path fill="#ef8b3a" d="m-20-100 12 8H8l12-8v24a20 17 0 0 1-40 0z"/>${face(0,-82,8)}`)
 +pal(775,304,`<path d="M-12-88q-8-18-18-20M12-88q8-18 18-20" fill="none" stroke="#3f9b4b" stroke-width="5"/><circle cx="-31" cy="-109" r="7" fill="#ffc92e"/><circle cx="31" cy="-109" r="7" fill="#ffc92e"/>${move('wag',.9,'<rect x="28" y="-64" width="12" height="34" rx="6" fill="#7ed67a"/>',FOOT)}<path fill="#7ed67a" d="M-34 0v-56a34 36 0 0 1 68 0V0q-9-9-17 0-8 9-17 0-9-9-17 0-8 9-17 0z"/><circle cy="-60" r="15" fill="#fff"/><circle class="eye" cy="-60" r="7" fill="${I}"/><path d="M-12-32q12 12 24 0" fill="none" stroke="${I}" stroke-width="4" stroke-linecap="round"/>`);

const weed=(x,h,c,s)=>at(x,312,move('sway',s,`<path d="M0 0q-22-${h*.25} 0-${h*.5}t0-${h*.5}" fill="none" stroke="${c}" stroke-width="13" stroke-linecap="round"/>`,FOOT));
const bubbles=[[250,8],[390,11],[500,6],[560,9],[700,12],[830,7],[960,10],[1100,8],[120,10]].map(([x,r],i)=>at(x,300,`<circle r="${r}" fill="#ffffff30" stroke="#ffffffb0" stroke-width="2.5" style="animation:rise ${6+i%4*1.5}s linear -${i*1.3}s infinite"/>`)).join('');
const swim=(y,c,sec,delay)=>at(600,y,`<g style="animation:drive ${sec}s linear -${delay}s infinite"><path fill="${c}" d="M-26 0-52-20v40z"/><ellipse rx="33" ry="20" fill="${c}"/><path fill="#ffffff90" d="M-8-19q-8 19 0 38 7 1 12-1-7-18 0-36-5-2-12-1z"/><circle cx="18" cy="-5" r="4" fill="${I}"/></g>`);
const sea=bubbles
 +at(600,112,move('floaty',4,`<g class="pal-hop"><path fill="#3b63c9" d="M88 4q36-6 42-40 10 14 24 10-2 46-52 62z"/><path fill="#4f86ff" d="M-120 6q4-58 84-60 88 0 138 60-34 54-114 54-100 0-108-54z"/><path fill="#d8ecff" d="M-116 22q60 20 170 14-34 24-66 24-86 0-104-38z"/>${face(-72,-2,17)}<path d="M-34-58q-4-26-20-28M-34-58q4-26 20-28" fill="none" stroke="#d8ecff" stroke-width="7" stroke-linecap="round"/></g>`))
 +swim(196,'#ffc92e',19,4)+swim(60,'#ff7fa6',27,15)
 +weed(200,120,'#2f9563',3)+weed(232,86,'#48b97b',2.4)+weed(930,130,'#2f9563',2.8)+weed(966,90,'#48b97b',3.2)+weed(560,60,'#2f9563',2.6)
 +'<path fill="#f1cf8d" d="M0 268Q280 236 610 266T1200 256V320H0z"/><path fill="#e3b96c" d="M0 298Q340 276 700 298T1200 290V320H0z"/>'
 +pal(420,304,`<path fill="#a06be0" d="M-46-62a46 48 0 0 1 92 0v44q22 6 26-10 8 30-26 26-8 16-18 2-10 12-20 2-8 12-18 2-10 12-20-2-34 4-34-26 8 16 18 8z"/>${face(0,-60,15)}`)
 +pal(780,304,`<g stroke="#d93b3b" stroke-width="6" stroke-linecap="round" fill="none"><path d="m-34-16-14 14M34-16l14 14M-26-10l-8 12M26-10l8 12M-36-30l-18-16M36-30l18-16"/></g>${move('wag',.8,'<path fill="#f05252" d="M-58-68a16 16 0 1 0 8 20l-10-6z"/>',FOOT)}<path fill="#f05252" d="M58-68a16 16 0 1 1-8 20l10-6z"/><ellipse cy="-26" rx="42" ry="28" fill="#f05252"/>${face(0,-32,13)}`)
 +at(1050,292,'<path fill="#ff9fc4" d="M0 0-26-26q2-20 26-22 24 2 26 22z"/><path fill="none" stroke="#fff" stroke-width="3" d="M0-2v-42M-2-2l-14-38M2-2l14-38"/>');

const pine=(x,y)=>at(x,y,'<path fill="#7a4a2a" d="M-7 0H7v-20H-7z"/><path fill="#2c7f63" d="M0-124 32-74H16l24 32H22l22 28h-88l22-28h-18l24-32h-16z"/><path fill="#fff" d="m0-124 17 27-9-3-8 7-8-7-9 3zM-24-46l-16 4 24-32h32l24 32-16-4-12 6-12-6-12 6z"/>');
const flakes=Array.from({length:22},(_,i)=>at((i*173)%1200,-20,`<circle r="${4+i%4}" fill="#fff" style="animation:fall ${7+i%5}s linear -${i*.9}s infinite"/>`)).join('');
const snow='<path fill="#bcdcf5" d="M0 214Q200 120 430 208T830 180 1200 206V320H0z"/>'
 +pine(140,232)+pine(240,222)+pine(960,226)+pine(1080,236)
 +at(790,240,`<g class="pal-hop"><path fill="#6b4a3a" d="M30-108h18v36H30z"/><path fill="#b8694a" d="M-64-62H64V0H-64z"/><path stroke="#9a5238" stroke-width="4" d="M-64-42H64M-64-20H64"/><path fill="#7a4bc2" d="M0-122 84-58H-84z"/><path fill="#fff" d="m0-128 90 66q-12 14-22 0-10 14-22 0-12 14-24 0-10 14-22 0-12 14-22 0-12 14-24 0-10 14-22 0-10 14-22 0z"/><path fill="#5a3826" d="M-14 0v-34h28V0z"/><g fill="#ffe07a" stroke="#fff" stroke-width="4"><path d="M-50-46h22v20h-22zM28-46h22v20H28z"/></g></g>`)
 +'<path fill="#e2f1fc" d="M0 256Q300 208 620 244T1200 234V320H0z"/>'
 +pal(600,300,`<circle cy="-30" r="42" fill="#fff"/><circle cy="-92" r="33" fill="#fff"/><path d="m-38-46-40-26M38-46l40-26" stroke="#7a4a2a" stroke-width="6" stroke-linecap="round"/><path fill="${I}" d="M-32-122h64v8h-64zM-22-160h44v40h-44z"/><path fill="#ff6f86" d="M-22-130h44v9h-44z"/>${face(0,-100,12)}<path fill="#ff8a3d" d="m0-96 26 7-26 5z"/><path fill="#ff6f86" d="M-30-70q30 18 60 0l4 12q-34 20-68 0zM14-58l18 34-16 4-14-34z"/><g fill="${I}"><circle cy="-38" r="4"/><circle cy="-20" r="4"/></g>`)
 +pal(420,306,`${move('wag',.8,`<path fill="${I}" d="M-34-66q-26 14-24 40 18-4 26-20z"/>`,'transform-origin:100% 0')}<path fill="${I}" d="M34-66q26 14 24 40-18-4-26-20z"/><path fill="${I}" d="M-38-8v-58a38 42 0 0 1 76 0v58q-38 14-76 0z"/><path fill="#fff" d="M-26-10v-50q0-20 14-22 12 0 12 10 0-10 12-10 14 2 14 22v50q-26 10-52 0z"/>${face(0,-70,12)}<path fill="#ff9f43" d="M-8-66H8L0-55zM-26-4h22v7h-22zM4-4h22v7H4z"/><path fill="#ff6f86" d="M-34-46q34 14 68 0v11q-34 14-68 0z"/>`)
 +'<path fill="#fff" d="M0 300Q320 284 640 300T1200 294V320H0z"/>'+flakes;

const LOOKS={
 school:{n:'School day',c:'#2456d6',pic:DECO[3]},
 space:{n:'Outer space',c:'#241a5e',pic:D.rocket,tile:[D.rocket,D.planet,D.star],scene:space},
 sea:{n:'Under the sea',c:'#0a659b',pic:D.octo,tile:[D.fish,D.shell,D.octo],scene:sea},
 snow:{n:'Snow day',c:'#2f66ad',pic:D.flake,tile:[D.flake,D.mitten,D.cocoa],scene:snow}};
const first=$('scene').innerHTML;
let now='school',db=null,token=0;
function wear(k){
  if(!Object.hasOwn(LOOKS,k))k='school';
  if(k!==now){const l=LOOKS[k];$('scene').innerHTML=l.scene||first;setTile(l.tile||[DECO[3],DECO[5],DECO[1]])}
  now=k;document.documentElement.dataset.design=k;
  for(const b of $('looks').children)b.setAttribute('aria-pressed',b.dataset.look===k);
  try{localStorage.setItem('design',k)}catch{}
}
for(const [k,l] of Object.entries(LOOKS)){
  const b=document.createElement('button');b.type='button';b.dataset.look=k;b.style.background=l.c;
  b.innerHTML=`<svg viewBox="0 0 100 100" aria-hidden="true">${l.pic}</svg><span>${l.n}</span>`;
  b.addEventListener('click',async()=>{
    wear(k);glitter(b.getBoundingClientRect());const mine=++token;$('lookSay').textContent='';
    try{if(!db)throw 0;await db.doc('profile/look').set({design:k})}catch{if(mine===token)$('lookSay').textContent='This design will only be remembered in this browser.'}
  });
  $('looks').append(b);
}
let old;try{old=localStorage.getItem('design')}catch{}
wear(old||'school');
(async()=>{
  try{db=await window.claude?.use?.('db')}catch{db=null}
  db?.doc('profile/look').onSnapshot(s=>{if(s.exists&&!s.metadata.hasPendingWrites)wear(s.data().design)},()=>{});
})();
}
