const CONFIG={clientId:"438829490752-a6jeuc33bdt8e0eigbh3aepd1jrnfkco.apps.googleusercontent.com",api:"https://script.google.com/macros/s/AKfycbx64oT2d5bFxSBXP7I1wH3plq9SBkLNs_HbNPFCZ-dA-R8qBlAtZdWrcdTMO9ZKJswdPg/exec"};
const APPS=[
  {nama:"Inventaris IT",ket:"Catat perangkat, foto, lokasi, dan penanggung jawab.",href:"inventaris/",peran:["admin","teknisi"]},
  {nama:"Manajemen Pengguna",ket:"Tambah akun, ubah peran, dan atur status akses pengguna.",href:"pengguna/",peran:["admin"]},
  {nama:"Laporan Gangguan",ket:"Laporan Gangguan IT",href:"",peran:["admin","teknisi","pelapor"],segera:true}
];
const ROLE={admin:"Admin",teknisi:"Teknisi",pelapor:"Pelapor"};
const KEY="portal_cred";
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function show(id){["load","cfg","login","denied","err","dash"].forEach(v=>$("v-"+v).hidden=v!==id)}
function jwt(t){try{const b=t.split(".")[1].replace(/-/g,"+").replace(/_/g,"/");return JSON.parse(decodeURIComponent(atob(b).split("").map(c=>"%"+("00"+c.charCodeAt(0).toString(16)).slice(-2)).join("")))}catch(e){return null}}
function getCred(){try{const c=localStorage.getItem(KEY),p=c&&jwt(c);if(p&&p.exp*1000>Date.now()+120000)return c;localStorage.removeItem(KEY)}catch(e){}return ""}
function setCred(c){try{localStorage.setItem(KEY,c)}catch(e){}}
function clearCred(){try{localStorage.removeItem(KEY)}catch(e){}}

let gisOk=false,pending=false;
function gisReady(){
  gisOk=true;
  google.accounts.id.initialize({client_id:CONFIG.clientId,callback:r=>verify(r.credential),auto_select:true});
  if(pending)loginUI();
}
function loginUI(){
  show("login");
  if(!gisOk){pending=true;return}
  pending=false;
  const b=$("gbtn");b.innerHTML="";
  google.accounts.id.renderButton(b,{theme:"outline",size:"large",text:"signin_with",locale:"id",width:280});
  google.accounts.id.prompt();
}

async function verify(cred){
  show("load");
  const p=jwt(cred)||{};
  try{
    const r=await fetch(CONFIG.api,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({action:"me",idToken:cred})});
    const j=await r.json();
    if(j.ok){setCred(cred);$("lmsg").textContent="";dash(j.user)}
    else if(j.error==="tidak_diizinkan"){clearCred();$("dmail").textContent=p.email||"";show("denied")}
    else{clearCred();$("lmsg").textContent="Sesi tidak valid. Silakan masuk lagi.";loginUI()}
  }catch(e){show("err")}
}

function dash(u){
  const nama=u.nama||u.email;
  $("av").textContent=nama.trim().charAt(0).toUpperCase();
  $("who").textContent=nama;
  $("role").textContent=ROLE[u.peran]||u.peran;
  $("hello").textContent="Halo, "+nama.trim().split(" ")[0];
  const a=APPS.filter(x=>x.peran.includes(u.peran));
  $("apps").innerHTML=a.length?a.map(x=>x.segera
    ?`<div class="app off"><h3>${esc(x.nama)}</h3><p>${esc(x.ket)}</p><span class="soon">Segera hadir</span></div>`
    :`<a class="app" href="${esc(x.href)}"><h3>${esc(x.nama)}</h3><p>${esc(x.ket)}</p></a>`).join("")
    :`<p class="mut">Belum ada aplikasi untuk peran Anda.</p>`;
  show("dash");
}

function logout(){clearCred();if(gisOk)google.accounts.id.disableAutoSelect();$("lmsg").textContent="";loginUI()}
$("out").onclick=logout;
$("out2").onclick=logout;
$("retry").onclick=start;

function start(){
  if(/ISI_/.test(CONFIG.clientId+CONFIG.api)){show("cfg");return}
  const c=getCred();
  c?verify(c):loginUI();
}
start();
