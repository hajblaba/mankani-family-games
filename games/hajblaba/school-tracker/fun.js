// Glitter for the header, glitter bursts, and characters that hop when tapped.
{
const calm=matchMedia('(prefers-reduced-motion:reduce)');
const colors=['#ffe07a','#ffffff','#ff9fb0','#8ff0e2','#d3c2ff'];
const star='<svg viewBox="-10 -10 20 20"><path d="M0-10Q1.500-1.500 10 0 1.500 1.500 0 10-1.500 1.500-10 0-1.500-1.500 0-10Z"/></svg>';
const r=(a,b)=>a+Math.random()*(b-a);
const box=document.getElementById('glitter');
box.innerHTML=Array.from({length:34},(_,i)=>{const z=r(8,22);return `<i style="left:${r(1,98)}%;top:${r(2,94)}%;width:${z}px;height:${z}px;color:${colors[i%5]};animation-delay:${-r(0,5)}s;animation-duration:${r(2.5,5)}s">${star}</i>`}).join('');

// Throws glitter from the middle of a rectangle on the screen.
window.glitter=rect=>{
  if(calm.matches||!rect)return;
  const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
  for(let i=0;i<36;i++){
    const e=document.createElement('i'),z=r(8,22),a=r(0,Math.PI*2),d=r(50,190);
    e.className='spark';e.innerHTML=star;
    e.style.cssText=`left:${x-z/2}px;top:${y-z/2}px;width:${z}px;height:${z}px;color:${['#ffc92e','#ff6f86','#35c4b2','#9a78f5','#4f86ff'][i%5]}`;
    document.body.append(e);
    const dx=Math.cos(a)*d,dy=Math.sin(a)*d;
    e.animate([{transform:'scale(.2)',opacity:1},{transform:`translate(${dx}px,${dy-40}px) rotate(120deg) scale(1.200)`,opacity:1,offset:.5},{transform:`translate(${dx*1.2}px,${dy+90}px) rotate(260deg) scale(0)`,opacity:0}],{duration:r(900,1500),easing:'ease-out'}).finished.catch(()=>{}).finally(()=>e.remove());
  }
};
// Little drawings around the home page.
const I='#14204a',DECO=[
'<path fill="#ef8b3a" d="M18 16 38 30h24l20-14v44a32 30 0 0 1-64 0z"/><path fill="#ffb3a7" d="m24 26 9 7-9 8zM76 26l-9 7 9 8z"/><g fill="'+I+'"><circle cx="37" cy="54" r="5"/><circle cx="63" cy="54" r="5"/><path d="M45 63h10l-5 6z"/></g><path d="M41 72q5 6 9 0 4 6 9 0" fill="none" stroke="'+I+'" stroke-width="3" stroke-linecap="round"/>',
'<g transform="rotate(35 50 50)"><path fill="#ff8794" d="M38 14a12 10 0 0 1 24 0v6H38z"/><path fill="#cdd3df" d="M38 18h24v8H38z"/><path fill="#ffc92e" d="M38 26h24v42H38z"/><path fill="#e5a20c" d="M54 26h8v42h-8z"/><path fill="#f3d3a4" d="M38 68h24L50 94z"/><path fill="'+I+'" d="m45 83 5 11 5-11z"/></g>',
'<path fill="#dfe5f2" d="M28 8q-2 4 0 9l24 44 8-6zM72 8q2 4 0 9L48 61l-8-6z"/><g fill="none" stroke="#ff6f86" stroke-width="8"><circle cx="32" cy="76" r="13"/><circle cx="68" cy="76" r="13"/></g><path stroke="#ff6f86" stroke-width="8" d="m40 66 12-14M60 66 48 52"/><circle cx="50" cy="50" r="4" fill="'+I+'"/>',
'<path fill="#e5383b" d="M50 32C30 18 12 32 14 56c2 22 18 38 36 30 18 8 34-8 36-30 2-24-16-38-36-24z"/><path fill="#ff8f8f" d="M26 42q-6 8-4 20 6-2 6-10t6-12q-4-2-8 2z"/><path stroke="#7a4a2a" stroke-width="6" stroke-linecap="round" d="M50 32q0-12 6-20"/><path fill="#4cc27f" d="M56 20q10-14 26-8-8 16-26 8z"/>',
'<path fill="#6db8ff" d="M24 54h52l-8 38H32z"/><path stroke="#fff" stroke-width="4" d="m38 58 3 32M50 58v32M62 58l-3 32"/><path fill="#ff9fc4" d="M18 56a12 12 0 0 1 8-20 24 20 0 0 1 48 0 12 12 0 0 1 8 20z"/><circle cx="50" cy="14" r="9" fill="#e5383b"/><g stroke-width="4" stroke-linecap="round"><path stroke="#ffe07a" d="m34 42 5 4M62 30l5-3"/><path stroke="#fff" d="m52 44 6-3M42 28l4 4"/><path stroke="#7a4bc2" d="m70 46 3-5M28 48l3 3"/></g>',
'<path fill="#fff" d="M50 28Q30 14 8 22v56q22-8 42 6zM50 28q20-14 42-6v56q-22-8-42 6z"/><path fill="none" stroke="#7a4bc2" stroke-width="6" stroke-linejoin="round" d="M50 28Q30 14 8 22v56q22-8 42 6 20-14 42-6V22q-22-8-42 6zM50 28v56"/><path stroke="#ff9fb0" stroke-width="4" stroke-linecap="round" d="M18 38q10-3 20 3M18 52q10-3 20 3M62 41q10-6 20-3M62 55q10-6 20-3"/>'];
// The home page background: a repeating tile of three drawings.
window.setTile=art=>{
const tile=[[0,8,12,-14],[1,112,2,10],[2,212,20,-8],[2,24,112,24],[0,122,108,12],[1,214,120,-12],[1,6,212,-8],[2,116,208,-20],[0,216,216,16]].map(([n,x,y,a])=>`<g transform="translate(${x} ${y}) rotate(${a} 35 35) scale(.7)">${art[n]}</g>`).join('');
document.documentElement.style.setProperty('--tile',`url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="300" height="300">'+tile+'</svg>')}")`);
};
setTile([DECO[3],DECO[5],DECO[1]]);window.DECO=DECO;
for(const d of document.querySelectorAll('.deco')){
  d.innerHTML=Array.from({length:+d.dataset.n},(_,i)=>`<span><svg viewBox="0 0 100 100" style="animation-delay:${-r(0,2)}s;overflow:visible">${DECO[(i+(+d.dataset.from||0))%6]}</svg></span>`).join('');
  d.addEventListener('click',e=>{const s=e.target.closest('span');if(!s||calm.matches)return;s.animate([{transform:'none'},{transform:'translateY(-14px) rotate(180deg)'},{transform:'rotate(360deg)'}],{duration:600,easing:'ease-in-out'});glitter(s.getBoundingClientRect())});
}
document.getElementById('scene').addEventListener('click',e=>{
  const g=e.target.closest('.pal-hop');if(!g)return;
  if(!calm.matches)g.animate([{transform:'none'},{transform:'translateY(-34px) rotate(-6deg)'},{transform:'none'},{transform:'translateY(-12px) rotate(4deg)'},{transform:'none'}],{duration:800,easing:'ease-in-out'});
  glitter(g.getBoundingClientRect());
});
}
