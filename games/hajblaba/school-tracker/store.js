// Saves everything in this browser (IndexedDB), so each person's lessons and notes stay on their own device.
// Nothing is sent anywhere. It offers the same calls the other files use: collection, doc, set, add, onSnapshot...
{
const opening=new Promise((ok,no)=>{
  const r=indexedDB.open('school-tracker',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('docs',{keyPath:['c','id']});
  r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);
});
opening.catch(()=>{});
const run=async(mode,f)=>{const d=await opening;return new Promise((ok,no)=>{const t=d.transaction('docs',mode),q=f(t.objectStore('docs'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)})};
const meta={fromCache:false,hasPendingWrites:false},watching=new Set();
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,10);
const one=row=>({id:row?.id,exists:!!row,metadata:meta,data:()=>row&&structuredClone(row.d)});
const changed=c=>Promise.all([...watching].filter(w=>w.c===c).map(w=>w.send()));
const watch=(c,get,f,bad)=>{const w={c,send:()=>get().then(f,e=>bad?.(e))};watching.add(w);w.send();return()=>watching.delete(w)};
function doc(c,id=newId()){
  const get=async()=>({...one(await run('readonly',s=>s.get([c,id]))),id});
  return{id,get,
    async set(d){await run('readwrite',s=>s.put({c,id,d:structuredClone(d)}));await changed(c)},
    async update(d){const old=await get();if(!old.exists)throw Error('That is gone');await this.set({...old.data(),...d})},
    async delete(){await run('readwrite',s=>s.delete([c,id]));await changed(c)},
    onSnapshot:(f,bad)=>watch(c,get,f,bad)};
}
function collection(c,key,way){
  const get=async()=>{
    const rows=await run('readonly',s=>s.getAll(IDBKeyRange.bound([c,''],[c,'\uffff'])));
    if(key)rows.sort((a,b)=>String(a.d[key]).localeCompare(String(b.d[key]))*(way==='desc'?-1:1));
    return{docs:rows.map(one),empty:!rows.length,size:rows.length,metadata:meta};
  };
  return{get,doc:id=>doc(c,id),async add(d){const x=doc(c);await x.set(d);return x},orderBy:(k,w)=>collection(c,k,w),onSnapshot:(f,bad)=>watch(c,get,f,bad)};
}
const db={collection:c=>collection(c),doc:p=>doc(...p.split('/'))};
window.claude={use:async()=>{await opening;return db}};
navigator.storage?.persist?.().catch(()=>{});
}
