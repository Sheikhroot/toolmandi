// ToolMandi shared helpers
function $(s, r){ return (r||document).querySelector(s); }
function fmtKB(bytes){ if(bytes<1024) return bytes+' B'; var kb=bytes/1024; return (kb>=100?Math.round(kb):kb.toFixed(1))+' KB'; }
function tmShowFileError(message){
  var old=document.getElementById('tm-file-error'); if(old) old.remove();
  var box=document.createElement('div'); box.id='tm-file-error'; box.setAttribute('role','alert');
  box.style.cssText='position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;max-width:560px;margin:auto;padding:14px 16px;border-radius:12px;background:#7f1d1d;color:#fff;font:600 15px/1.45 system-ui,Arial,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.25)';
  box.textContent=message; document.body.appendChild(box);
  setTimeout(function(){ box.remove(); }, 9000);
}
function downloadBlob(blob, name){
  if(!blob){ tmShowFileError('Download could not be created. Please try again.'); return; }
  var url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url; a.download=name; a.style.display='none'; document.body.appendChild(a); a.click();
  setTimeout(function(){ URL.revokeObjectURL(url); a.remove(); }, 4000);
}
function loadImageFromFile(file){
  if(!file) return Promise.reject(new Error('No image was selected.'));
  return new Promise(function(resolve, reject){
    var url=URL.createObjectURL(file), img=new Image(), done=false;
    var timer=setTimeout(function(){ if(!done){ done=true; URL.revokeObjectURL(url); reject(new Error('This image took too long to open. Please try a smaller JPG or PNG.')); } }, 30000);
    img.onload=function(){ if(done) return; done=true; clearTimeout(timer);
      if(img.decode){ img.decode().catch(function(){}).finally(function(){ resolve({img:img,url:url}); }); }
      else resolve({img:img,url:url});
    };
    img.onerror=function(){
      if(done) return;
      // Some mobile/in-app browsers fail on blob URLs; retry once with a data URL.
      var reader=new FileReader();
      reader.onload=function(){ img.onerror=function(){ if(!done){ done=true; clearTimeout(timer); URL.revokeObjectURL(url); reject(new Error('This image format could not be opened. Please choose a JPG, PNG or WebP photo.')); } }; img.src=reader.result; };
      reader.onerror=function(){ if(!done){ done=true; clearTimeout(timer); URL.revokeObjectURL(url); reject(new Error('The selected image could not be read. Please choose it again.')); } };
      reader.readAsDataURL(file);
    };
    img.src=url;
  });
}
function canvasToBlob(canvas, type, q){
  return new Promise(function(resolve, reject){
    try{ canvas.toBlob(function(blob){ blob ? resolve(blob) : reject(new Error('The image could not be created. Please try again.')); }, type, q); }
    catch(e){ reject(e); }
  });
}
function tmPrepareFileInput(inputEl){
  // A display:none/hidden file input is blocked by some mobile and in-app browsers.
  // Keep it rendered but visually hidden so a tap can reliably open the picker.
  inputEl.removeAttribute('hidden');
  inputEl.style.cssText='position:absolute!important;width:1px!important;height:1px!important;opacity:0!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;white-space:nowrap!important';
  if((inputEl.getAttribute('accept')||'')==='image/*'){
    inputEl.setAttribute('accept','image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif,.jpg,.jpeg,.png,.webp,.gif,.bmp,.avif');
  }
}
function setupDrop(dropEl, inputEl, onFiles){
  tmPrepareFileInput(inputEl);
  dropEl.tabIndex=0; dropEl.setAttribute('role','button'); dropEl.setAttribute('aria-label','Choose a file');
  function openPicker(){ try{ inputEl.click(); }catch(e){ tmShowFileError('The file picker could not open. Please tap again or open ToolMandi in Chrome.'); } }
  dropEl.onkeydown=function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); openPicker(); } };
  dropEl.addEventListener('click', openPicker);
  async function handle(fileList){
    var files=Array.prototype.slice.call(fileList||[]);
    if(!files.length) return;
    var original=dropEl.innerHTML;
    dropEl.innerHTML='<b>⏳ '+tmText(files[0].name)+'</b><p>'+(files.length>1?files.length+' files selected — ':'')+'opening on your device…</p>';
    try{ await onFiles(files); }
    catch(e){ dropEl.innerHTML=original; tmShowFileError((e&&e.message)||'This file could not be opened. Please try a JPG or PNG.'); }
    finally{ try{ inputEl.value=''; }catch(e){} }
  }
  inputEl.addEventListener('change', function(){ handle(inputEl.files); });
  ['dragover','dragenter'].forEach(function(ev){ dropEl.addEventListener(ev,function(e){ e.preventDefault(); dropEl.classList.add('over'); }); });
  ['dragleave','drop'].forEach(function(ev){ dropEl.addEventListener(ev,function(e){ e.preventDefault(); dropEl.classList.remove('over'); }); });
  dropEl.addEventListener('drop', function(e){ handle(e.dataTransfer&&e.dataTransfer.files); });
}
document.addEventListener('DOMContentLoaded', function(){
  document.querySelectorAll('input[type="file"]').forEach(function(input){
    if((input.getAttribute('accept')||'')==='image/*') input.setAttribute('accept','image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif,.jpg,.jpeg,.png,.webp,.gif,.bmp,.avif');
    input.addEventListener('change', function(){
      var info=document.getElementById('info');
      if(info&&input.files&&input.files[0]) info.textContent='⏳ '+input.files[0].name+' selected — opening…';
    });
  });
});
window.addEventListener('unhandledrejection', function(e){
  var msg=e&&e.reason&&e.reason.message;
  if(msg) tmShowFileError(msg);
});

function tmText(value){const node=document.createElement('span');node.textContent=value;return node.innerHTML}
function tmHeader(root){
 const home=root?root+'index.html':'index.html'
 document.write(`<header class="mast"><div class="wrap"><a class="mark" href="${home}"><i></i>Tool<span>Mandi</span></a><nav><a href="${home}#all">All tools</a><a href="${home}#saved">♡ Saved</a><a href="${home}#faq">FAQ</a></nav></div></header>`)
}
function tmFooter(root){
 document.write(`<footer class="site"><div class="wrap">ToolMandi &nbsp; / &nbsp; 22 free tools &nbsp; · &nbsp; <a href="${root}index.html">Browse all tools</a></div></footer>`)
}
