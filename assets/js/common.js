// ToolMandi shared helpers — upload fix + work animation (31 Dec 2026)
// Every job (choose / read / process / download / copy / calculate) shows
// a visible animated progress state. Nothing happens silently.
function $(s, r){ return (r||document).querySelector(s); }
function fmtKB(bytes){ if(bytes<1024) return bytes+' B'; var kb=bytes/1024; return (kb>=100?Math.round(kb):kb.toFixed(1))+' KB'; }
function tmText(value){ const node=document.createElement('span'); node.textContent=value==null?'':value; return node.innerHTML; }

/* ---------- animated busy / progress overlay ---------- */
var tmBusyState={count:0,timer:null,hideTimer:null,started:0};
function tmBusyEl(){
  var el=document.getElementById('tm-busy');
  if(el) return el;
  el=document.createElement('div'); el.id='tm-busy'; el.setAttribute('role','status'); el.setAttribute('aria-live','polite');
  el.innerHTML='<div class="tm-busy-card"><div class="tm-spinner" aria-hidden="true"><i></i></div>'+
    '<div class="tm-busy-text"><b id="tm-busy-label">Working…</b><span id="tm-busy-sub">Please wait a moment</span>'+
    '<div class="tm-progress"><i id="tm-busy-bar"></i></div></div>'+
    '<div class="tm-busy-pct" id="tm-busy-pct"></div></div>';
  document.body.appendChild(el);
  return el;
}
function tmBusy(label, sub){
  tmBusyState.count++;
  clearTimeout(tmBusyState.hideTimer);
  var el=tmBusyEl();
  el.classList.remove('tm-done','tm-fail');
  document.getElementById('tm-busy-label').textContent=label||'Working…';
  document.getElementById('tm-busy-sub').textContent=sub||'Please wait a moment';
  var bar=document.getElementById('tm-busy-bar');
  bar.classList.add('tm-indeterminate'); bar.style.width='';
  document.getElementById('tm-busy-pct').textContent='';
  // Show immediately: the user must see that work has started.
  requestAnimationFrame(function(){ el.classList.add('tm-show'); });
  tmBusyState.started=Date.now();
  return tmBusyState.count;
}
function tmBusyProgress(pct, label, sub){
  var el=tmBusyEl(); el.classList.add('tm-show'); el.classList.remove('tm-done','tm-fail');
  if(label) document.getElementById('tm-busy-label').textContent=label;
  if(sub) document.getElementById('tm-busy-sub').textContent=sub;
  var bar=document.getElementById('tm-busy-bar');
  bar.classList.remove('tm-indeterminate');
  var p=Math.max(0,Math.min(100,Math.round(pct)));
  bar.style.width=p+'%';
  document.getElementById('tm-busy-pct').textContent=p+'%';
}
function tmBusyDone(label, sub){
  tmBusyState.count=Math.max(0,tmBusyState.count-1);
  if(tmBusyState.count>0) return;
  var el=tmBusyEl();
  el.classList.add('tm-show','tm-done'); el.classList.remove('tm-fail');
  document.getElementById('tm-busy-label').textContent=label||'Done';
  document.getElementById('tm-busy-sub').textContent=sub||'';
  var bar=document.getElementById('tm-busy-bar');
  bar.classList.remove('tm-indeterminate'); bar.style.width='100%';
  document.getElementById('tm-busy-pct').textContent='✓';
  clearTimeout(tmBusyState.hideTimer);
  tmBusyState.hideTimer=setTimeout(function(){ el.classList.remove('tm-show'); }, 1400);
}
function tmBusyFail(label, sub){
  tmBusyState.count=0;
  var el=tmBusyEl();
  el.classList.add('tm-show','tm-fail'); el.classList.remove('tm-done');
  document.getElementById('tm-busy-label').textContent=label||'Something went wrong';
  document.getElementById('tm-busy-sub').textContent=sub||'Please try again';
  var bar=document.getElementById('tm-busy-bar');
  bar.classList.remove('tm-indeterminate'); bar.style.width='100%';
  document.getElementById('tm-busy-pct').textContent='!';
  clearTimeout(tmBusyState.hideTimer);
  tmBusyState.hideTimer=setTimeout(function(){ el.classList.remove('tm-show'); }, 3200);
}
function tmBusyHide(){
  tmBusyState.count=Math.max(0,tmBusyState.count-1);
  if(tmBusyState.count===0){
    var el=document.getElementById('tm-busy');
    if(el) el.classList.remove('tm-show');
  }
}
// Run an async job with animation from start to finish.
async function tmJob(label, sub, fn, doneLabel){
  tmBusy(label, sub);
  // Let the animation paint before heavy synchronous work blocks the thread.
  await new Promise(function(r){ requestAnimationFrame(function(){ setTimeout(r,30); }); });
  try{
    var out=await fn();
    tmBusyDone(doneLabel||'Done');
    return out;
  }catch(e){
    tmBusyFail('Could not finish', (e&&e.message)||'Please try again');
    throw e;
  }
}

function tmShowFileError(message){
  tmBusyFail('File could not be opened', message);
  var old=document.getElementById('tm-file-error'); if(old) old.remove();
  var box=document.createElement('div'); box.id='tm-file-error'; box.setAttribute('role','alert');
  box.style.cssText='position:fixed;left:16px;right:16px;bottom:16px;z-index:10001;max-width:560px;margin:auto;padding:14px 16px;border-radius:12px;background:#7f1d1d;color:#fff;font:600 15px/1.45 system-ui,Arial,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.25)';
  box.textContent=message; document.body.appendChild(box);
  setTimeout(function(){ box.remove(); }, 9000);
}

function downloadBlob(blob, name){
  if(!blob){ tmShowFileError('Download could not be created. Please try again.'); return; }
  tmBusy('Preparing your download…', name||'');
  var url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url; a.download=name||'toolmandi-download'; a.style.display='none';
  document.body.appendChild(a);
  setTimeout(function(){
    a.click();
    tmBusyDone('Download started', name||'');
    setTimeout(function(){ URL.revokeObjectURL(url); a.remove(); }, 60000);
  }, 350);
}

/* ---------- image reading with real progress ---------- */
function tmReadFileWithProgress(file, label){
  return new Promise(function(resolve, reject){
    var reader=new FileReader();
    reader.onprogress=function(e){
      if(e.lengthComputable) tmBusyProgress(e.loaded/e.total*70, label||'Reading your file…', file.name+' · '+fmtKB(file.size));
    };
    reader.onload=function(){ resolve(reader.result); };
    reader.onerror=function(){ reject(new Error('The selected file could not be read. Please choose it again.')); };
    reader.readAsDataURL(file);
  });
}
async function loadImageFromFile(file){
  if(!file) throw new Error('No image was selected.');
  tmBusy('Opening your photo…', file.name+' · '+fmtKB(file.size));
  try{
    var dataUrl=await tmReadFileWithProgress(file, 'Reading your photo…');
    tmBusyProgress(82, 'Opening your photo…', 'Decoding image');
    var img=await new Promise(function(resolve, reject){
      var im=new Image(), done=false;
      var timer=setTimeout(function(){ if(!done){ done=true; reject(new Error('timeout')); } }, 30000);
      im.onload=function(){ if(!done){ done=true; clearTimeout(timer); resolve(im); } };
      im.onerror=function(){ if(!done){ done=true; clearTimeout(timer); reject(new Error('decode')); } };
      im.src=dataUrl;
    }).catch(async function(){
      // Fallback decoder (AVIF/BMP/HEIC on some browsers, EXIF orientation).
      if(window.createImageBitmap){
        try{
          var bmp=await createImageBitmap(file, {imageOrientation:'from-image'}).catch(function(){ return createImageBitmap(file); });
          var c=document.createElement('canvas'); c.width=bmp.width; c.height=bmp.height;
          c.getContext('2d').drawImage(bmp,0,0);
          var im2=new Image();
          await new Promise(function(res,rej){ im2.onload=res; im2.onerror=rej; im2.src=c.toDataURL('image/png'); });
          return im2;
        }catch(e){ /* fall through to clear error */ }
      }
      var ext=(file.name.split('.').pop()||'').toUpperCase();
      throw new Error('This '+(ext?ext+' ':'')+'image could not be opened in this browser. Please choose a JPG, PNG or WebP photo — phone HEIC photos should first be saved as JPG.');
    });
    tmBusyProgress(100, 'Photo ready', img.naturalWidth+' × '+img.naturalHeight+' px');
    setTimeout(function(){ tmBusyDone('Photo ready', file.name); }, 250);
    return {img:img, url:dataUrl};
  }catch(e){
    tmBusyFail('Photo could not be opened', e.message);
    throw e;
  }
}
function canvasToBlob(canvas, type, q){
  tmBusy('Creating your file…', 'Please wait a moment');
  return new Promise(function(resolve, reject){
    try{
      canvas.toBlob(function(blob){
        if(blob){ tmBusyHide(); resolve(blob); }
        else { tmBusyFail('File could not be created','Please try again'); reject(new Error('The image could not be created. Please try again.')); }
      }, type, q);
    }catch(e){ tmBusyFail('File could not be created','Please try again'); reject(e); }
  });
}

/* ---------- reliable upload: native input covering the whole box ---------- */
// Root cause of PC upload failure: a hidden/1px input opened by scripted
// click() plus a narrow accept list (JFIF/HEIC/TIFF files invisible in the
// picker). Fix: the real file input covers the whole drop box, so a normal
// mouse click, drag & drop, keyboard and paste all use the browser's own
// native file handling. Accept stays broad; we validate after selection.
var TM_IMAGE_ACCEPT='image/*,.jpg,.jpeg,.jfif,.png,.webp,.gif,.bmp,.avif,.heic,.heif,.tif,.tiff,.svg,.ico';
function tmPrepareFileInput(inputEl){
  inputEl.removeAttribute('hidden');
  var accept=inputEl.getAttribute('accept')||'';
  if(accept.indexOf('pdf')===-1) inputEl.setAttribute('accept', TM_IMAGE_ACCEPT);
  else inputEl.setAttribute('accept','application/pdf,.pdf');
  // Allow choosing the same file again after an error or a change of mind.
  inputEl.addEventListener('click', function(){ try{ inputEl.value=''; }catch(e){} });
}
function setupDrop(dropEl, inputEl, onFiles){
  tmPrepareFileInput(inputEl);
  dropEl.classList.add('tm-drop');
  dropEl.setAttribute('aria-label','Choose a file, or drag and drop it here');
  // Native input over the whole box.
  inputEl.className=(inputEl.className?inputEl.className+' ':'')+'tm-file-cover';
  dropEl.appendChild(inputEl);
  var lastSignature='', lastAt=0;
  async function handle(fileList, source){
    var files=Array.prototype.slice.call(fileList||[]);
    if(!files.length) return;
    var signature=files.map(function(f){ return f.name+':'+f.size+':'+f.lastModified; }).join('|');
    var now=Date.now();
    if(signature===lastSignature && now-lastAt<1500) return; // drop + change double-fire
    lastSignature=signature; lastAt=now;
    var original=dropEl.getAttribute('data-tm-original');
    if(!original){ original=dropEl.innerHTML; dropEl.setAttribute('data-tm-original', original); }
    tmBusy(source==='drop'?'Receiving dropped file…':'Reading your file…',
           files.length>1 ? files.length+' files selected' : files[0].name+' · '+fmtKB(files[0].size));
    dropEl.classList.add('tm-working');
    try{
      await new Promise(function(r){ requestAnimationFrame(function(){ setTimeout(r,30); }); });
      await onFiles(files);
      // Some tools replace drop.innerHTML with a success message, which
      // would remove the covering input. Put it back so the user can
      // choose another file (this broke repeat uploads on PC).
      if(!dropEl.contains(inputEl)){
        var p2=document.createElement('div'); p2.className='tm-drop-prompt';
        p2.innerHTML=dropEl.innerHTML; dropEl.innerHTML='';
        dropEl.appendChild(p2); dropEl.appendChild(inputEl);
      }
      dropEl.classList.remove('tm-working');
      tmBusyDone(files.length>1?files.length+' files ready':'File ready', files[0].name);
    }catch(e){
      dropEl.classList.remove('tm-working');
      // Restore the prompt, keeping the covering input in place.
      var prompt=dropEl.querySelector('.tm-drop-prompt');
      if(prompt) prompt.innerHTML=original.replace(/<input[^>]*>/gi,'');
      tmShowFileError((e&&e.message)||'This file could not be opened. Please try a JPG or PNG.');
    }finally{
      try{ inputEl.value=''; }catch(e){}
    }
  }
  // Wrap existing prompt content so we can restore it without losing input.
  var prompt=document.createElement('div'); prompt.className='tm-drop-prompt';
  Array.prototype.slice.call(dropEl.childNodes).forEach(function(n){ if(n!==inputEl) prompt.appendChild(n); });
  dropEl.insertBefore(prompt, inputEl);
  inputEl.addEventListener('change', function(){ handle(inputEl.files,'picker'); });
  ['dragenter','dragover'].forEach(function(ev){
    dropEl.addEventListener(ev, function(e){ e.preventDefault(); dropEl.classList.add('over'); });
  });
  ['dragleave','dragend'].forEach(function(ev){
    dropEl.addEventListener(ev, function(e){ e.preventDefault(); dropEl.classList.remove('over'); });
  });
  dropEl.addEventListener('drop', function(e){
    e.preventDefault(); dropEl.classList.remove('over');
    handle(e.dataTransfer&&e.dataTransfer.files,'drop');
  });
  // Paste a copied image anywhere on the page (PC Ctrl+V).
  document.addEventListener('paste', function(e){
    var items=(e.clipboardData&&e.clipboardData.files)||[];
    if(items.length) handle(items,'paste');
  });
  return handle;
}

/* ---------- animation for every other job on every tool ---------- */
var TM_ACTION_WORDS=[
  [/download/i,'Preparing your download…'],
  [/compress/i,'Compressing your photo…'],
  [/merge/i,'Merging your files…'],
  [/convert/i,'Converting…'],
  [/generate|create|make/i,'Creating…'],
  [/copy/i,'Copying…'],
  [/calculate|check/i,'Calculating…'],
  [/paste/i,'Pasting…'],
  [/search|find/i,'Searching…']
];
document.addEventListener('DOMContentLoaded', function(){
  // Plain file inputs (Crop / Signature / Remove Metadata): give them a
  // proper drop zone + animation around their existing handler.
  document.querySelectorAll('input[type="file"]').forEach(function(input){
    if(input.classList.contains('tm-file-cover')) return;
    tmPrepareFileInput(input);
    var zone=document.createElement('div');
    zone.className='drop tm-drop tm-plain-drop';
    zone.innerHTML='<div class="tm-drop-prompt"><b>📷 Click to choose a photo</b><p>or drag &amp; drop it here — JPG, PNG, WebP and more</p></div>';
    input.parentNode.insertBefore(zone, input);
    input.className=(input.className?input.className+' ':'')+'tm-file-cover';
    zone.appendChild(input);
    var originalHandler=input.onchange;
    var lastSignature='', lastAt=0;
    async function run(files){
      if(!files||!files.length) return;
      var signature=files[0].name+':'+files[0].size+':'+files[0].lastModified;
      var now=Date.now();
      if(signature===lastSignature && now-lastAt<1500) return;
      lastSignature=signature; lastAt=now;
      zone.classList.add('tm-working');
      tmBusy('Reading your photo…', files[0].name+' · '+fmtKB(files[0].size));
      try{
        if(originalHandler) await originalHandler.call(input, {target:input});
        zone.querySelector('.tm-drop-prompt').innerHTML='<b>✅ '+tmText(files[0].name)+'</b><p>'+fmtKB(files[0].size)+' — click or drop to change</p>';
        tmBusyDone('Photo ready', files[0].name);
      }catch(e){
        tmShowFileError((e&&e.message)||'This photo could not be opened. Please try a JPG or PNG.');
      }finally{
        zone.classList.remove('tm-working');
        try{ input.value=''; }catch(e){}
      }
    }
    input.onchange=null;
    input.addEventListener('change', function(){ run(Array.prototype.slice.call(input.files||[])); });
    ['dragenter','dragover'].forEach(function(ev){ zone.addEventListener(ev,function(e){ e.preventDefault(); zone.classList.add('over'); }); });
    ['dragleave','dragend'].forEach(function(ev){ zone.addEventListener(ev,function(e){ e.preventDefault(); zone.classList.remove('over'); }); });
    zone.addEventListener('drop', function(e){ e.preventDefault(); zone.classList.remove('over'); run(Array.prototype.slice.call((e.dataTransfer&&e.dataTransfer.files)||[])); });
    document.addEventListener('paste', function(e){
      var items=(e.clipboardData&&e.clipboardData.files)||[];
      if(items.length) run(Array.prototype.slice.call(items));
    });
  });

  // Every action button shows work animation. Download/copy finish with
  // their own toast; other actions show a brief working state so fast
  // jobs are still visibly acknowledged, never silent.
  document.addEventListener('click', function(e){
    var btn=e.target.closest?e.target.closest('button,.btn'):null;
    if(!btn||btn.disabled) return;
    if(btn.closest('.filters')||btn.classList.contains('chip')) return;
    var text=(btn.textContent||'').trim();
    if(/download/i.test(text)) return; // downloadBlob/canvas own the animation
    var label=null;
    for(var i=0;i<TM_ACTION_WORDS.length;i++){ if(TM_ACTION_WORDS[i][0].test(text)){ label=TM_ACTION_WORDS[i][1]; break; } }
    if(!label) label='Working…';
    btn.classList.add('tm-btn-working');
    btn.setAttribute('aria-busy','true');
    tmBusy(label, text.length<60?text:'');
    setTimeout(function waitDone(){
      // Long jobs disable their button while working; keep the animation
      // until the button is usable again.
      if(btn.disabled && document.body.contains(btn)){ setTimeout(waitDone,400); return; }
      btn.classList.remove('tm-btn-working');
      btn.removeAttribute('aria-busy');
      // If a longer job (upload/download) took over the overlay, its own
      // done/fail message wins; otherwise close with a clear Done.
      if(tmBusyState.count<=1) tmBusyDone('Done', text.length<60?text:'');
      else tmBusyHide();
    }, 900);
  }, true);
});

// Dropping a file outside the box must never navigate the page away (PC).
['dragover','drop'].forEach(function(ev){
  window.addEventListener(ev, function(e){ e.preventDefault(); }, false);
});
window.addEventListener('unhandledrejection', function(e){
  var msg=e&&e.reason&&e.reason.message;
  if(msg) tmShowFileError(msg);
});

function tmHeader(root){
 const home=root?root+'index.html':'index.html'
 document.write(`<header class="mast"><div class="wrap"><a class="mark" href="${home}"><i></i>Tool<span>Mandi</span></a><nav><a href="${home}#all">All tools</a><a href="${home}#saved">♡ Saved</a><a href="${home}#faq">FAQ</a></nav></div></header>`)
}
function tmFooter(root){
 document.write(`<footer class="site"><div class="wrap">ToolMandi &nbsp; / &nbsp; 22 free tools &nbsp; · &nbsp; <a href="${root}index.html">Browse all tools</a></div></footer>`)
}
