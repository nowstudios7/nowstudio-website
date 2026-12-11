/* NOW·STUDIO · admin/theme.html (cùng pattern với social.html)
   Nháp: localStorage 'nowcms.theme.draft' → {fields:{palette}}
   Chính thức: content/theme.json → Publish qua NOWPUBLISH (/api/publish)
   Website đọc bằng js/now-theme.js. */
(function(){
const KEY='nowcms.theme.draft', SRC='../content/theme.json';
const S=window.NOWCMS_SCHEMA;
const $=id=>document.getElementById(id);
const pv=$('pv');
const PALS=[
  {id:'toi', name:'Phòng tối', dark:'#0F0E0D', paper:'#EEEDE9', accent:'#E0614A', desc:'Đen ấm, giấy ảnh trung tính, điểm nhấn đỏ như đèn phòng tráng ảnh. Sang, điện ảnh.'},
  {id:'rung',name:'Rừng & hổ phách', dark:'#0E1714', paper:'#ECEEE9', accent:'#E3A54B', desc:'Xanh rừng sâu và vàng hổ phách. Ấm, gần thiên nhiên, hợp ảnh ngoại cảnh nhiều cây lá.'},
  {id:'navy',name:'Mực navy', dark:'#0C1423', paper:'#EDF0F3', accent:'#7D97FF', desc:'Xanh mực, giấy hơi lạnh, điểm nhấn xanh cobalt. Hiện đại, thanh lịch.'},
  {id:'gach',name:'Ô liu & gạch', dark:'#1F231A', paper:'#ECEBE5', accent:'#DD7A57', desc:'Xanh ô liu và đỏ gạch nung. Mộc, ấm, hợp ảnh phong cách cổ điển.'}
];
const ids=PALS.map(p=>p.id);
let D=null, published=null, dirty=false;
const clone=o=>JSON.parse(JSON.stringify(o));
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const nameOf=id=>(PALS.find(p=>p.id===id)||PALS[0]).name;

let tt;function toast(msg,bad){const t=$('toast');t.textContent=msg;t.className='toast on'+(bad?' bad':'');clearTimeout(tt);tt=setTimeout(()=>t.className='toast'+(bad?' bad':''),2600)}
function modal(html){$('modal-body').innerHTML=html;$('mask').classList.add('on')}
function closeModal(){$('mask').classList.remove('on')}
$('mask').addEventListener('click',e=>{if(e.target===$('mask'))closeModal()});
function ask(title,body,okLabel,danger){return new Promise(res=>{
  modal(`<h3>${title}</h3>${body}<div class="m-acts"><button type="button" id="m-no">Huỷ</button><button type="button" class="${danger?'danger':'solid'}" id="m-ok">${okLabel}</button></div>`);
  $('m-no').onclick=()=>{closeModal();res(false)};$('m-ok').onclick=()=>{closeModal();res(true)};
})}

/* gửi nháp sang khung xem trước (js/now-theme.js trong trang nhận) */
let pt;function push(){clearTimeout(pt);pt=setTimeout(()=>{try{pv.contentWindow.postMessage({type:'nowcms:draft',section:'theme',data:{fields:D}},'*')}catch(e){}},80)}
pv.addEventListener('load',push);
function setDevice(m){$('stage').className='pv-stage '+(m?'mob':'desk');$('bm').classList.toggle('on',m);$('bd').classList.toggle('on',!m)}
$('bd').onclick=()=>setDevice(false);$('bm').onclick=()=>setDevice(true);
const PAGES={'p-home':'../index.html?cms=preview','p-guide':'../guide/index.html?cms=preview','p-fb':'../feedback/index.html?cms=preview'};
Object.keys(PAGES).forEach(k=>{$(k).onclick=()=>{Object.keys(PAGES).forEach(x=>$(x).classList.toggle('on',x===k));pv.src=PAGES[k]}});
$('reload').onclick=()=>{pv.src=pv.src};

function paintState(){const el=$('state');
  if(dirty){el.className='state dirty';el.textContent='Nháp chưa lưu'}
  else if(localStorage.getItem(KEY)){el.className='state saved';el.textContent='Đã lưu nháp'}
  else{el.className='state';el.textContent='Trùng bản đang chạy'}
  $('discard').disabled=!dirty&&!localStorage.getItem(KEY)}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});

function buildRail(){
  $('rail').innerHTML='<div class="rail-t">Section</div>'+Object.keys(S.sections).map(k=>{const s=S.sections[k];const href=s.admin||(k==='hero'?'hero.html':'#');
    return `<a href="${href}" class="${k==='theme'?'on':''}"><i>${s.icon||'▣'}</i>${s.title}</a>`}).join('');
}

function drawPals(){
  $('pals').innerHTML=PALS.map(p=>`<button type="button" class="palc${D.palette===p.id?' on':''}" data-id="${p.id}" aria-pressed="${D.palette===p.id}">
    <div class="sw"><i style="background:${p.dark}"></i><i style="background:${p.paper}"></i><i style="background:${p.accent}"></i></div>
    <div><b>${esc(p.name)}${published&&published.palette===p.id?'<small>Đang chạy</small>':''}</b><span>${esc(p.desc)}</span></div></button>`).join('');
  $('pals').querySelectorAll('.palc').forEach(b=>b.onclick=()=>{D.palette=b.dataset.id;dirty=true;paintState();drawPals();push()});
}

function saveDraft(){localStorage.setItem(KEY,JSON.stringify({fields:D}));dirty=false;paintState()}
$('save').onclick=()=>{saveDraft();toast('Đã lưu nháp. Khách chưa thấy cho tới khi Publish.');if(window.NOWPUBLISH)NOWPUBLISH.rescan()};
$('discard').onclick=async()=>{
  if(!await ask('Bỏ nháp?','<p>Website sẽ giữ tông đang chạy: <b>'+esc(nameOf(published.palette))+'</b>.</p>','Bỏ nháp',true))return;
  localStorage.removeItem(KEY);D=clone(published);dirty=false;drawPals();paintState();push();
  if(window.NOWPUBLISH)NOWPUBLISH.rescan();toast('Đã trở về bản đang chạy.');
};
function beforePublish(files){
  const mine=files.some(f=>f.section==='theme');
  return ask('Publish lên website?',`<p>Các file sau sẽ được cập nhật trên website:</p><ul>${files.map(f=>`<li><code>/${esc(f.path)}</code> · ${esc(f.label)}</li>`).join('')}</ul>`+
    (mine?`<p style="margin-top:12px">Toàn bộ website sẽ chuyển sang tông <b>${esc(nameOf(D.palette))}</b>.</p>`:''),'Publish ngay').then(ok=>{if(ok&&dirty)saveDraft();return ok});
}
const normalize=f=>({palette:f&&ids.indexOf(f.palette)>-1?f.palette:'toi'});

(async function boot(){
  try{const r=await fetch(SRC,{cache:'no-store'});if(r.ok){const j=await r.json();published=normalize(j.fields||j)}}catch(e){}
  if(!published)published={palette:'toi'};
  let draft=null;try{draft=JSON.parse(localStorage.getItem(KEY))}catch(e){}
  D=draft&&draft.fields?normalize(draft.fields):clone(published);
  buildRail();drawPals();paintState();push();
  NOWPUBLISH.init({section:'theme',getDoc:()=>({fields:D}),beforePublish,
    onSaved:()=>{saveDraft();published=clone(D);drawPals();toast('Đã Publish. Website đổi màu sau khoảng 1 phút.')}});
})();
})();
