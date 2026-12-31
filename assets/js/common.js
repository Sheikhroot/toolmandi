// ToolMandi shared helpers
function $(s, r){ return (r||document).querySelector(s); }
function fmtKB(bytes){ if(bytes<1024) return bytes+' B'; var kb=bytes/1024; return (kb>=100?Math.round(kb):kb.toFixed(1))+' KB'; }
function downloadBlob(blob, name){ var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 800); }
function loadImageFromFile(file){ return new Promise(function(res, rej){ var url=URL.createObjectURL(file); var img=new Image(); img.onload=function(){ res({img:img, url:url}); }; img.onerror=function(e){URL.revokeObjectURL(url);rej(e)}; img.src=url; }); }
function canvasToBlob(canvas, type, q){ return new Promise(function(res){ canvas.toBlob(res, type, q); }); }
function setupDrop(dropEl, inputEl, onFiles){
  dropEl.tabIndex=0;dropEl.setAttribute("role","button")
  dropEl.onkeydown=function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();inputEl.click()}}
  dropEl.addEventListener('click', function(){ inputEl.click(); });
  inputEl.addEventListener('change', function(){ if(inputEl.files.length) onFiles(inputEl.files); inputEl.value=''; });
  ['dragover','dragenter'].forEach(function(ev){ dropEl.addEventListener(ev, function(e){ e.preventDefault(); dropEl.classList.add('over'); }); });
  ['dragleave','drop'].forEach(function(ev){ dropEl.addEventListener(ev, function(e){ e.preventDefault(); dropEl.classList.remove('over'); }); });
  dropEl.addEventListener('drop', function(e){ var f=e.dataTransfer.files; if(f.length) onFiles(f); });
}

function tmText(value){const node=document.createElement('span');node.textContent=value;return node.innerHTML}
function tmHeader(root){
 const home=root?root+'index.html':'index.html'
 document.write(`<header class="mast"><div class="wrap"><a class="mark" href="${home}"><i></i>Tool<span>Mandi</span></a><nav><a href="${home}#all">All tools</a><a href="${home}#saved">♡ Saved</a><a href="${home}#faq">FAQ</a></nav></div></header>`)
}
function tmFooter(root){
 document.write(`<footer class="site"><div class="wrap">ToolMandi &nbsp; / &nbsp; 13 free browser tools &nbsp; · &nbsp; <a href="${root}index.html">Browse all tools</a></div></footer>`)
}
