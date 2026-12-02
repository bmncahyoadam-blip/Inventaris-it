const CONFIG={clientId:"438829490752-a6jeuc33bdt8e0eigbh3aepd1jrnfkco.apps.googleusercontent.com",api:"https://script.google.com/macros/s/AKfycbx64oT2d5bFxSBXP7I1wH3plq9SBkLNs_HbNPFCZ-dA-R8qBlAtZdWrcdTMO9ZKJswdPg/exec"};
const KEY="portal_cred";
const ROLE={admin:"Admin",teknisi:"Teknisi",pelapor:"Pelapor"};
const MSG={tidak_diizinkan:"Akun tidak terdaftar atau nonaktif.",peran_tidak_cukup:"Peran Anda tidak punya izin untuk aksi ini.",token_tidak_valid:"Sesi tidak valid.",sesi:"Sesi berakhir. Masuk lagi, lalu ulangi.",data_tidak_lengkap:"Data belum lengkap."};
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const msgErr=e=>e instanceof TypeError?"Tidak bisa terhubung ke server.":(MSG[e.message]||"Gagal: "+e.message);
let items=[],types=[],user=null,filt="",cur=null,photo="",geo=null,busy=false,gis=false,wantLogin=false;

function toast(m){const t=$("ts");t.textContent=m;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>t.hidden=true,3200)}
function jwt(t){try{const b=t.split(".")[1].replace(/-/g,"+").replace(/_/g,"/");return JSON.parse(decodeURIComponent(atob(b).split("").map(c=>"%"+("00"+c.charCodeAt(0).toString(16)).slice(-2)).join("")))}catch(e){return null}}
function getCred(){try{const c=localStorage.getItem(KEY),p=c&&jwt(c);if(p&&p.exp*1000>Date.now()+120000)return c;localStorage.removeItem(KEY)}catch(e){}return ""}
function setCred(c){try{localStorage.setItem(KEY,c)}catch(e){}}
function clearCred(){try{localStorage.removeItem(KEY)}catch(e){}}

/* ---------- Login & panggilan ke server ---------- */
function lockScreen(t,p,btn,back){$("lt").textContent=t;$("lp").textContent=p||"";$("gbtn").hidden=!btn;$("lback").hidden=!back;$("lock").hidden=false}
function gisReady(){gis=true;google.accounts.id.initialize({client_id:CONFIG.clientId,callback:r=>{setCred(r.credential);$("lmsg").textContent="";boot()},auto_select:true});if(wantLogin)loginUI()}
function loginUI(msg){
  lockScreen("Masuk diperlukan","Masuk dengan akun Google yang terdaftar.",true,false);
  $("lmsg").textContent=msg||"";
  if(!gis){wantLogin=true;return}
  wantLogin=false;$("gbtn").innerHTML="";
  google.accounts.id.renderButton($("gbtn"),{theme:"outline",size:"large",text:"signin_with",locale:"id",width:280});
  google.accounts.id.prompt();
}
async function call(action,data){
  const c=getCred();
  if(!c){loginUI("Sesi berakhir. Silakan masuk lagi.");throw new Error("sesi")}
  const r=await fetch(CONFIG.api,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(Object.assign({action,idToken:c},data||{}))});
  const j=await r.json();
  if(j.error){if(j.error==="token_tidak_valid"){clearCred();loginUI("Sesi tidak valid. Silakan masuk lagi.")}throw new Error(j.error)}
  return j;
}
async function load(){
  const j=await call("inv_list");
  user=j.user;items=j.items;types=j.types;
  $("who").textContent=user.nama||user.email;$("role").textContent=ROLE[user.peran]||user.peran;$("role").hidden=false;
  $("av").textContent=(user.nama||user.email).trim().charAt(0).toUpperCase();
  $("add").hidden=false;$("imp").hidden=!hasOld();
  render();
}
async function boot(){
  if(/ISI_/.test(CONFIG.clientId+CONFIG.api)){lockScreen("Konfigurasi belum diisi","Isi clientId dan api di bagian CONFIG pada file ini.",false,true);return}
  if(!getCred()){loginUI();return}
  lockScreen("Memuat data...","",false,false);
  try{await load();$("lock").hidden=true}
  catch(e){
    if(e.message==="sesi"||e.message==="token_tidak_valid")return;
    if(e.message==="tidak_diizinkan"||e.message==="peran_tidak_cukup"){lockScreen("Akses ditolak",MSG[e.message],false,true);return}
    lockScreen("Gagal memuat",msgErr(e),false,true);$("lmsg").textContent="Muat ulang halaman untuk mencoba lagi."
  }
}

/* ---------- Tampilan daftar ---------- */
const KON={"Baik":"baik","Perlu perbaikan":"perbaikan","Rusak":"rusak","Tidak dipakai":"nonaktif"};
const konTag=k=>`<span class="code kon ${KON[k]||"nonaktif"}">${esc(k)}</span>`;

const fotoSrc=id=>id?"https://drive.google.com/thumbnail?id="+encodeURIComponent(id)+"&sz=w640":"";
function render(){
  $("count").textContent=items.length+" perangkat tercatat";
  const names=["Semua"].concat(types.filter(t=>items.some(i=>i.jenis===t.n)).map(t=>t.n));
  $("chips").innerHTML=names.map(n=>`<button class="chip ${(filt||"Semua")===n?"on":""}" data-f="${esc(n)}">${esc(n)}</button>`).join("");
  const q=$("q").value.toLowerCase();
  const r=items.filter(i=>(!filt||i.jenis===filt)&&(i.kode+i.nama+i.lokasi+i.pic+i.sn).toLowerCase().includes(q)).sort((a,b)=>b.dibuat-a.dibuat);
  $("list").innerHTML=r.length?r.map(i=>`<button class="item" data-id="${esc(i.id)}">${i.foto?`<img class="th" loading="lazy" src="${fotoSrc(i.foto)}" alt="">`:`<div class="th">Tanpa foto</div>`}<div style="min-width:0"><div class="tags"><span class="code">${esc(i.kode)}</span>${konTag(i.kondisi)}</div><div class="nm">${esc(i.nama)}</div><div class="meta">${esc(i.lokasi)||"Lokasi belum diisi"}</div><div class="meta">PJ: ${esc(i.pic)||"-"}</div></div></button>`).join(""):`<div class="empty">${items.length?"Tidak ada perangkat yang cocok.":"Belum ada perangkat. Ketuk Tambah perangkat untuk mencatat yang pertama."}</div>`;
  renderSum();
}

let sumOpen=true;
function renderSum(){
  const sig=items.map(i=>i.id+i.jenis+i.kondisi+i.lokasi).join("|");
  if(sig===renderSum.sig)return;renderSum.sig=sig;
  const n=items.length,c={};items.forEach(i=>c[i.kondisi]=(c[i.kondisi]||0)+1);
  const by=k=>{const m={};items.forEach(i=>{const v=(k==="lokasi"?String(i.lokasi||"").split(",")[0].trim():i[k])||"Tidak diisi";m[v]=(m[v]||0)+1});return Object.entries(m).sort((a,b)=>b[1]-a[1])};
  const bars=(arr,key)=>{const mx=arr.length?arr[0][1]:1;return arr.map(([k,v])=>`<div class="br" data-k="${key}" data-v="${esc(k)}"><span title="${esc(k)}">${esc(k)}</span><div><i style="width:${v/mx*100}%"></i></div><em>${v}</em></div>`).join("")};
  const KOL=[["Baik","var(--acc)"],["Perlu perbaikan","#E8A317"],["Rusak","var(--bad)"],["Tidak dipakai","var(--mut)"]];
  $("sum").innerHTML=n?`<details ${sumOpen?"open":""}><summary>Ringkasan</summary>
<div class="kpi"><div><b>${n}</b><span>Total</span></div><div><b>${c["Baik"]||0}</b><span>Baik</span></div><div><b>${(c["Perlu perbaikan"]||0)+(c["Rusak"]||0)}</b><span>Perlu perhatian</span></div></div>
<div class="bars"><h4>Kondisi</h4><div class="stk">${KOL.map(([k,col])=>c[k]?`<i style="width:${c[k]/n*100}%;background:${col}" title="${k}: ${c[k]}"></i>`:"").join("")}</div>
<div class="lg">${KOL.filter(([k])=>c[k]).map(([k,col])=>`<span><b style="background:${col}"></b>${k} ${c[k]}</span>`).join("")}</div>
<h4>Per jenis</h4>${bars(by("jenis"),"jenis")}
<h4>Per lokasi (5 teratas)</h4>${bars(by("lokasi").slice(0,5),"lokasi")}</div></details>`:"";
}
$("sum").addEventListener("toggle",e=>{sumOpen=e.target.open},true);
$("sum").onclick=e=>{const b=e.target.closest(".br");if(!b)return;
  if(b.dataset.k==="jenis")filt=b.dataset.v;else $("q").value=b.dataset.v==="Tidak diisi"?"":b.dataset.v;
  render();$("list").scrollIntoView({behavior:"smooth"})};

const wkt=t=>t?new Date(t).toLocaleString("id-ID"):"-";
function show(id){const i=items.find(x=>x.id===id);if(!i)return;
  const peta=(i.lat!==""&&i.lng!=="")?`<br><a href="https://www.google.com/maps?q=${i.lat},${i.lng}" target="_blank" rel="noopener" style="color:var(--acc)">Buka di peta (${Number(i.lat).toFixed(5)}, ${Number(i.lng).toFixed(5)})</a>`:"";
  $("dc").innerHTML=`<div class="top"><button class="btn sec" id="dx">Tutup</button><h2>Detail perangkat</h2></div>
  ${i.foto?`<img class="big" src="${fotoSrc(i.foto)}" alt="Foto ${esc(i.nama)}">`:""}
  <div class="tags"><span class="code">${esc(i.kode)}</span>${konTag(i.kondisi)}</div><h2 style="margin:6px 0 0">${esc(i.nama)}</h2>
  <dl><dt>Jenis</dt><dd>${esc(i.jenis)}</dd><dt>Nomor seri</dt><dd>${esc(i.sn)||"-"}</dd><dt>Lokasi</dt><dd>${esc(i.lokasi)||"-"}${peta}</dd><dt>Kondisi</dt><dd>${esc(i.kondisi)}</dd><dt>Keterangan</dt><dd>${esc(i.ket)||"-"}</dd><dt>Penanggung jawab</dt><dd>${esc(i.pic)||"-"}</dd><dt>Dicatat</dt><dd>${wkt(i.dibuat)}<br><span class="mut">oleh ${esc(i.dibuatOleh)}</span></dd><dt>Terakhir diubah</dt><dd>${wkt(i.diubah)}<br><span class="mut">oleh ${esc(i.diubahOleh)}</span></dd></dl>
  <div class="row" style="margin-top:22px"><button class="btn" id="de" style="flex:1">Ubah</button>${user.peran==="admin"?'<button class="btn bad" id="dd" style="flex:1">Hapus</button>':""}</div>`;
  $("det").hidden=false;$("det").scrollTop=0;
  $("dx").onclick=()=>$("det").hidden=true;
  $("de").onclick=()=>{$("det").hidden=true;openForm(i)};
  if($("dd"))$("dd").onclick=async function(){
    if(!this.dataset.s){this.dataset.s=1;this.textContent="Ketuk lagi untuk hapus";return}
    this.disabled=true;
    try{await call("inv_delete",{id});items=items.filter(x=>x.id!==id);$("det").hidden=true;render();toast("Perangkat dihapus")}
    catch(e){toast(msgErr(e));this.disabled=false}
  };
}

/* ---------- Formulir ---------- */
function pref(){const t=types.find(t=>t.n===$("jn").value);return t?t.p:"XXX"}
function nextCode(p){const pre=p+"-"+new Date().getFullYear()+"-";let m=0;items.forEach(i=>{if(i.kode.startsWith(pre)){const n=parseInt(i.kode.slice(pre.length),10);if(n>m)m=n}});return pre+String(m+1).padStart(3,"0")}
function fillTypes(sel){$("jn").innerHTML=types.map(t=>`<option value="${esc(t.n)}">${esc(t.n)} (${esc(t.p)})</option>`).join("");if(sel)$("jn").value=sel;upCode()}
function upCode(){
  const same=cur&&cur.jenis===$("jn").value;
  $("kd").textContent=same?cur.kode:nextCode(pref());
  $("kn").textContent=same?"":"Kode final ditentukan server saat disimpan.";
}
function setPh(){const s=photo||fotoSrc(cur&&cur.foto);const p=$("ph");p.style.backgroundImage=s?`url("${s}")`:"";p.innerHTML=s?"":"<span>Ketuk untuk memotret perangkat</span>"}
function setGeo(){$("gpsn").textContent=geo?`Koordinat: ${geo.lat.toFixed(5)}, ${geo.lng.toFixed(5)}`:"Koordinat belum ditandai."}
function openForm(it){
  cur=it||null;photo="";geo=(it&&it.lat!==""&&it.lng!=="")?{lat:Number(it.lat),lng:Number(it.lng)}:null;
  $("ft").textContent=it?"Ubah perangkat":"Perangkat baru";
  fillTypes(it&&it.jenis);
  $("nama").value=it?it.nama:"";$("sn").value=it?it.sn:"";$("lok").value=it?it.lokasi:"";
  $("kon").value=it?it.kondisi:"Baik";$("ket").value=it?it.ket:"";$("pic").value=it?it.pic:"";
  setPh();setGeo();upCode();$("form").hidden=false;$("form").scrollTop=0;
}
function compress(file){return new Promise(res=>{const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,800/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=im.width*s;c.height=im.height*s;c.getContext("2d").drawImage(im,0,0,c.width,c.height);res(c.toDataURL("image/jpeg",.7))};im.onerror=()=>res("");im.src=r.result};r.onerror=()=>res("");r.readAsDataURL(file)})}

$("add").onclick=()=>openForm();
$("fx").onclick=()=>$("form").hidden=true;
$("ph").onclick=()=>$("file").click();
$("file").onchange=async e=>{const f=e.target.files[0];if(!f)return;photo=await compress(f);setPh();e.target.value=""};
$("jn").onchange=upCode;
$("nt").onclick=()=>{const n=(prompt("Nama jenis baru (contoh: Proyektor)")||"").trim();if(!n)return;if(types.some(t=>t.n.toLowerCase()===n.toLowerCase())){toast("Jenis sudah ada");return}
  const p=(prompt("Kode jenis, 3 huruf (contoh: PRJ)",n.slice(0,3).toUpperCase())||"").trim().toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,4);if(!p)return;
  types.push({n,p});fillTypes(n);toast("Jenis tersimpan bersama perangkat pertama yang memakainya")};
$("gps").onclick=()=>{if(!navigator.geolocation){toast("GPS tidak tersedia. Isi lokasi secara manual.");return}
  $("gpsn").textContent="Mencari lokasi...";
  navigator.geolocation.getCurrentPosition(p=>{geo={lat:p.coords.latitude,lng:p.coords.longitude};setGeo();toast("Lokasi GPS ditandai")},()=>{setGeo();toast("Izin GPS ditolak atau tidak tersedia.")},{enableHighAccuracy:true,timeout:15000})};
$("sv").onclick=async()=>{
  if(busy)return;
  const nama=$("nama").value.trim();if(!nama){toast("Isi nama perangkat dulu");$("nama").focus();return}
  const item={id:cur?cur.id:"",jenis:$("jn").value,prefix:pref(),nama,sn:$("sn").value.trim(),lokasi:$("lok").value.trim(),lat:geo?geo.lat:"",lng:geo?geo.lng:"",kondisi:$("kon").value,ket:$("ket").value.trim(),pic:$("pic").value.trim(),foto:photo};
  busy=true;$("sv").disabled=true;$("sv").textContent="Menyimpan...";
  try{
    const j=await call("inv_save",{item});
    const k=items.findIndex(x=>x.id===j.item.id);k<0?items.push(j.item):items[k]=j.item;
    $("form").hidden=true;render();toast("Tersimpan: "+j.item.kode);
  }catch(e){toast(msgErr(e))}
  finally{busy=false;$("sv").disabled=false;$("sv").textContent="Simpan perangkat"}
};

/* ---------- Daftar, ekspor, impor ---------- */
$("list").onclick=e=>{const b=e.target.closest(".item");if(b)show(b.dataset.id)};
$("chips").onclick=e=>{const b=e.target.closest(".chip");if(!b)return;filt=b.dataset.f==="Semua"?"":b.dataset.f;render()};
$("q").oninput=render;
$("reload").onclick=async()=>{toast("Memuat ulang...");try{await load();toast("Data diperbarui")}catch(e){toast(msgErr(e))}};
$("exp").onclick=async()=>{
  const h=["Kode","Jenis","Nama","No Seri","Lokasi","Latitude","Longitude","Kondisi","Keterangan","Penanggung Jawab","Dicatat","Dicatat oleh","Diubah","Diubah oleh"];
  const c=v=>'"'+String(v==null?"":v).replace(/"/g,'""')+'"';
  const csv=[h.map(c).join(",")].concat(items.map(i=>[i.kode,i.jenis,i.nama,i.sn,i.lokasi,i.lat,i.lng,i.kondisi,i.ket,i.pic,i.dibuat?new Date(i.dibuat).toISOString():"",i.dibuatOleh,i.diubah?new Date(i.diubah).toISOString():"",i.diubahOleh].map(c).join(","))).join("\n");
  try{await navigator.clipboard.writeText(csv);toast("Data CSV disalin. Tempel ke Excel atau Sheets.")}catch(e){toast("Gagal menyalin data")}};
function oldData(){try{return JSON.parse(localStorage.getItem("inv_items")||"[]")}catch(e){return[]}}
function hasOld(){try{return oldData().length>0&&!localStorage.getItem("inv_imported")}catch(e){return false}}
$("imp").onclick=async()=>{
  const old=oldData();
  if(!old.length){toast("Tidak ada data lama");return}
  if(!confirm("Impor "+old.length+" perangkat dari browser ini ke penyimpanan pusat?"))return;
  let ok=0,skip=0,done=true;
  for(let n=0;n<old.length;n++){
    const o=old[n];toast("Mengimpor "+(n+1)+" dari "+old.length+"...");
    try{
      const j=await call("inv_save",{impor:true,item:{kode:o.kode,jenis:o.jenis,prefix:String(o.kode||"").split("-")[0],nama:o.nama,sn:o.sn,lokasi:o.lokasi,lat:o.geo?o.geo.lat:"",lng:o.geo?o.geo.lng:"",kondisi:o.kondisi,ket:o.ket,pic:o.pic,foto:o.foto,dibuat:o.dibuat}});
      j.skipped?skip++:ok++;
    }catch(e){toast("Berhenti di perangkat ke-"+(n+1)+": "+msgErr(e));done=false;break}
  }
  if(done){try{localStorage.setItem("inv_imported",String(Date.now()))}catch(e){}}
  try{await load()}catch(e){}
  if(done)toast(ok+" diimpor, "+skip+" dilewati (kode sudah ada)");
};

$("out").onclick=()=>{clearCred();if(gis)google.accounts.id.disableAutoSelect();location.href="../"};

boot();
