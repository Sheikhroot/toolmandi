(()=>{
const cards=[...document.querySelectorAll('.tile')], tabs=[...document.querySelectorAll('[data-tab]')],input=$('#find')
let saved=new Set(),tab='all'
try{saved=new Set(JSON.parse(localStorage.getItem('tm.saved')||'[]'))}catch{}
function render(){
 let n=0
 for(const el of cards){
 const key=el.dataset.key,liked=saved.has(key),btn=el.querySelector('button')
 btn.textContent=liked?'♥':'♡';btn.setAttribute('aria-pressed',liked)
 const text=(key+' '+el.querySelector('a').textContent).toLowerCase()
 el.hidden=!(tab==='all'||tab===el.dataset.group||(tab==='saved'&&liked))||!input.value.toLowerCase().trim().split(/\s+/).every(q=>text.includes(q))
 if(!el.hidden)n++
 }
 tabs.forEach(t=>t.setAttribute('aria-pressed',t.dataset.tab===tab))
 $('#empty').hidden=!!n
 $('#empty').textContent=tab==='saved'&&!saved.size?'Select a heart on any tool to save it here.':'No matching tools. Try a shorter search or select All tools.'
 $('#notice').textContent=n+' of '+cards.length+' tools'
}
cards.forEach(el=>el.querySelector('button').onclick=()=>{
 const key=el.dataset.key;saved.has(key)?saved.delete(key):saved.add(key)
 render()
 try{localStorage.setItem('tm.saved',JSON.stringify([...saved]))}catch{$('#notice').textContent='Saved for this page only.'}
})
function route(){
 const hash=location.hash.slice(1).replace('-tools','').replace(/^image$/,'images')
 tab=tabs.some(b=>b.dataset.tab===hash)?hash:'all';input.value='';render()
 if(tab!=='all')$('#all').scrollIntoView()
}
tabs.forEach(b=>b.onclick=()=>{history.replaceState(null,'','#'+b.dataset.tab);tab=b.dataset.tab;input.value='';render()})
window.addEventListener('hashchange',route)
input.oninput=render
document.addEventListener('keydown',e=>{if(e.key==='/'&&e.target!==input){e.preventDefault();input.focus()}})
route()
})()
