/* VitaLeo – App-Logik */
/* Startfehler sichtbar machen statt leerer Seite (z. B. wenn Dateien aus verschiedenen Versionen gemischt sind) */
window.addEventListener("error",function(ev){
 try{var a=document.getElementById("app");if(a&&!a.children.length){
  var p=document.createElement("pre");p.style.cssText="white-space:pre-wrap;padding:16px;margin:16px;border:1px solid #F26B3A;border-radius:12px;color:#F5F5F7;font:13px/1.45 monospace";
  p.textContent="VitaLeo konnte nicht starten.\n\nFehler: "+(ev.message||"unbekannt")+"\nDatei: "+String(ev.filename||"").split("/").slice(-2).join("/")+", Zeile "+(ev.lineno||"?")+"\n\nTipp: Alle Dateien müssen zur selben Version gehören (index.html, css/, js/, sw.js, manifest). Im Zweifel alles aus dem ZIP neu hochladen.";
  a.appendChild(p)}}catch(e){}
});
(function(){
var $=function(i){return document.getElementById(i)},K="fit-v1";
var esc=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
/* Nährstoff-Register: [Schlüssel, Name, Einheit, Tagesziel, Nachkommastellen, Gruppe(v/m/s), "max", OpenFoodFacts-Feld] */
var NUT=[
["vita","Vitamin A","µg",800,0,"v","","vitamin-a"],
["vitb1","Vitamin B1 (Thiamin)","mg",1.1,2,"v","","vitamin-b1"],
["vitb2","Vitamin B2 (Riboflavin)","mg",1.4,2,"v","","vitamin-b2"],
["vitb3","Vitamin B3 (Niacin)","mg",16,1,"v","","vitamin-pp"],
["vitb5","Vitamin B5 (Pantothensäure)","mg",6,1,"v","","pantothenic-acid"],
["vitb6","Vitamin B6","mg",1.4,2,"v","","vitamin-b6"],
["vitb7","Vitamin B7 (Biotin)","µg",50,0,"v","","biotin"],
["vitb9","Vitamin B9 (Folat)","µg",200,0,"v","","vitamin-b9"],
["vitb12","Vitamin B12","µg",4,1,"v","","vitamin-b12"],
["vitc","Vitamin C","mg",100,0,"v","","vitamin-c"],
["vitd","Vitamin D","µg",20,1,"v","","vitamin-d"],
["vite","Vitamin E","mg",12,1,"v","","vitamin-e"],
["vitk","Vitamin K","µg",75,0,"v","","vitamin-k"],
["fe","Eisen","mg",14,1,"m","","iron"],
["mg","Magnesium","mg",350,0,"m","","magnesium"],
["ca","Kalzium","mg",1000,0,"m","","calcium"],
["zn","Zink","mg",10,1,"m","","zinc"],
["k","Kalium","mg",3500,0,"m","","potassium"],
["ph","Phosphor","mg",700,0,"m","","phosphorus"],
["iod","Jod","µg",150,0,"m","","iodine"],
["se","Selen","µg",55,0,"m","","selenium"],
["cu","Kupfer","mg",1,2,"m","","copper"],
["mn","Mangan","mg",2,2,"m","","manganese"],
["fsat","Gesättigte Fettsäuren","g",20,1,"s","max","saturated-fat"],
["fmono","Einfach ungesättigt","g",0,1,"s","","monounsaturated-fat"],
["fpoly","Mehrfach ungesättigt","g",0,1,"s","","polyunsaturated-fat"],
["om3","Omega-3","g",1.6,2,"s","","omega-3-fat"],
["om6","Omega-6","g",0,1,"s","","omega-6-fat"],
["ftrans","Transfette","g",2,2,"s","max","trans-fat"],
["chol","Cholesterin","mg",300,0,"s","max","cholesterol"],
["cholin","Cholin","mg",400,0,"s","","choline"],
["caf","Koffein","mg",400,0,"s","max","caffeine"]
];
var NUT_GROUPS=[["v","Vitamine"],["m","Mineralstoffe & Spurenelemente"],["s","Fette & Sonstiges"]];
var MICRO_KEYS=NUT.map(function(x){return x[0]}),MK={};MICRO_KEYS.forEach(function(k){MK[k]=1});
function nutOf(k){for(var i=0;i<NUT.length;i++)if(NUT[i][0]===k)return NUT[i];return k==="creatine"?["creatine","Kreatin","g",5,1,"s","",""]:null}
function nutUnit(k){var n=nutOf(k);return n?n[2]:"g"}
function nutGoals(){var o={};NUT.forEach(function(x){o[x[0]]=x[3]});o.creatine=5;return o}
function fmtN(n,d){return(+n||0).toLocaleString("de-DE",{minimumFractionDigits:0,maximumFractionDigits:d||0})}
function defaultState(){return{goals:Object.assign(nutGoals(),{kcal:2200,p:150,c:250,f:70,fi:30,su:50,sa:6,w:3000,steps:10000,mode:"Individuell",maint:2500}),products:{},combos:[],days:{},exercises:[],supps:["Kreatin","Vitamin D"],suppDoses:{"Kreatin":{v:5,u:"g"},"Vitamin D":{v:20,u:"µg"}},suppMap:{"Kreatin":{k:"creatine",f:1},"Vitamin D":{k:"vitd",f:1}},body:{},plans:[],habits:[],tasks:[],shop:[],budget:[]}}
var S=defaultState();

/* Sicherheit: Felder, die ungeprüft ins HTML gelangen (IDs, Zahlen, Einheiten), von HTML-Sonderzeichen befreien.
   Schützt vor manipulierten Backup-Dateien und fehlerhaften KI-/API-Antworten. */
var SAFE_KEYS={id:1,a:1,kcal:1,p:1,c:1,f:1,fi:1,su:1,sa:1,s:1,r:1,w:1,km:1,dur:1,v:1,u:1,ic:1,d:1,due:1,wd:1,kind:1,m:1,water:1,steps:1,src:1,ls:1,pl:1,mode:1,wk:1,hj:1,level:1};
var ISO_RE=/^\d{4}-\d{2}-\d{2}$/;
function cleanStr(x){return String(x).replace(/[<>"'`]/g,"")}
function sanitizeDeep(o,depth){
  depth=depth||0;if(depth>12||!o||typeof o!=="object")return o;
  if(Array.isArray(o)){for(var i=0;i<o.length;i++){var e=o[i];if(e&&typeof e==="object")sanitizeDeep(e,depth+1)}return o}
  Object.keys(o).forEach(function(k){
    if(k==="__proto__"||k==="constructor"||k==="prototype"){delete o[k];return}
    var v=o[k];
    if(typeof v==="string"&&(SAFE_KEYS[k]||k.length<=6&&/^(vit|fe|mg|ca|zn|k|creatine)/.test(k)))o[k]=cleanStr(v);
    else if(typeof v==="number"&&!isFinite(v))o[k]=0;
    else if(v&&typeof v==="object")sanitizeDeep(v,depth+1);
  });
  return o;
}
function sanitizeState(st){
  if(!st||typeof st!=="object")return st;
  ["days","entries"].forEach(function(dk){var D=st[dk];if(D&&typeof D==="object"){Object.keys(D).forEach(function(k){if(!ISO_RE.test(k))delete D[k]})}});
  if(st.ai){var keepAi=st.ai;delete st.ai;sanitizeDeep(st);st.ai=keepAi}else sanitizeDeep(st);
  return st;
}
try{var r0=JSON.parse(localStorage.getItem(K));if(r0&&r0.goals)S=Object.assign(S,sanitizeState(r0))}catch(e){}
S.ui=S.ui||{m:{w:1},range:"all"};
S.entries=S.entries||{};
S.grades=S.grades||{level:"ober",hj:1,wk:50,subjects:[],abi:{lk1:"",lk2:"",p3:"",p4:"",p5:""}};
S.grades.abi=S.grades.abi||{lk1:"",lk2:"",p3:"",p4:"",p5:""};
S.combos=S.combos||[];
S.habits=S.habits||[];
S.tasks=S.tasks||[];
S.todos=S.todos||[];
S.todoLists=S.todoLists||["Allgemein"];
S.shop=S.shop||[];
S.budget=S.budget||[];
S.routines=S.routines||[];
S.progressPhotos=S.progressPhotos||[];
S.ui.lastBackupPrompt=S.ui.lastBackupPrompt||"";
S.goals.steps=S.goals.steps||10000;NUT.forEach(function(x){if(S.goals[x[0]]==null)S.goals[x[0]]=x[3]});if(S.goals.creatine==null)S.goals.creatine=5;
S.cfg=Object.assign({calKcal:true,calIcons:true,calEntries:true,autoMicros:true},S.cfg||{});
S.cfg.tabs=Object.assign({w:true,v:true,r:true,n:true,l:true,b:false},S.cfg.tabs||{});
S.cfg.mods=Object.assign({steps:false,habits:true,todo:true,tasks:true,mood:false,shop:true,supps:true,weekStats:true,weekly:true,dayLook:true,photos:true,bodyMeasures:true},S.cfg.mods||{});
if(S.goals&&S.goals.mode==="Reverse")S.goals.mode="Erhaltung";

var zOpen=false,calSel=null,showAllFav=false,showAllRec=false,activeMeal="f",persistOk=null;
var BAK_KEY=K+"_autobak_v1",PRE_KEY=K+"_prerestore";

/* Speicher dauerhaft anfragen (schützt vor automatischem Löschen durch den Browser) */
try{if(navigator.storage&&navigator.storage.persist){navigator.storage.persist().then(function(ok){persistOk=!!ok;refreshOfflineStatus()}).catch(function(){})}}catch(e){}

/* Fotos liegen in IndexedDB statt im State (spart localStorage-Platz, Snapshots bleiben klein) */
var _db=null;
function idb(){return _db||(_db=new Promise(function(res,rej){try{var r=indexedDB.open("fit-photos",1);r.onupgradeneeded=function(){r.result.createObjectStore("p",{keyPath:"id"})};r.onsuccess=function(){res(r.result)};r.onerror=function(){rej(r.error)}}catch(e){rej(e)}}))}
function idbPut(id,img){return idb().then(function(db){return new Promise(function(res,rej){var tx=db.transaction("p","readwrite");tx.objectStore("p").put({id:id,img:img});tx.oncomplete=function(){res()};tx.onerror=function(){rej(tx.error)}})})}
function idbGet(id){return idb().then(function(db){return new Promise(function(res,rej){var q=db.transaction("p").objectStore("p").get(id);q.onsuccess=function(){res(q.result?q.result.img:null)};q.onerror=function(){rej(q.error)}})})}
function idbDel(id){return idb().then(function(db){return new Promise(function(res,rej){var tx=db.transaction("p","readwrite");tx.objectStore("p").delete(id);tx.oncomplete=function(){res()};tx.onerror=function(){rej(tx.error)}})})}
function idbAll(){return idb().then(function(db){return new Promise(function(res,rej){var q=db.transaction("p").objectStore("p").getAll();q.onsuccess=function(){res(q.result||[])};q.onerror=function(){rej(q.error)}})})}
function migratePhotos(){
  var list=(S.progressPhotos||[]).filter(function(x){return x&&x.img});
  if(!list.length)return Promise.resolve();
  return Promise.all(list.map(function(x){return idbPut(x.id,x.img).then(function(){delete x.img})})).then(function(){save()}).catch(function(){});
}
function hydratePhotos(){document.querySelectorAll("img[data-phid]").forEach(function(im){idbGet(im.dataset.phid).then(function(u){if(u)im.src=u}).catch(function(){})})}

/* State ohne API-Schlüssel und ohne Bilddaten (für Export und Snapshots) */
function slimObj(){var o=Object.assign({},S);delete o.ai;o.progressPhotos=(S.progressPhotos||[]).map(function(x){var c=Object.assign({},x);delete c.img;return c});return o}
function slimRaw(){return JSON.stringify(slimObj())}

function loadAutoBackups(){
  try{
    var raw=localStorage.getItem(BAK_KEY),p=raw?JSON.parse(raw):null;
    return{daily:Array.isArray(p&&p.daily)?p.daily:[],weekly:Array.isArray(p&&p.weekly)?p.weekly:[]};
  }catch(e){return{daily:[],weekly:[]}}
}
function runAutoBackup(force){
  try{
    var st=loadAutoBackups(),now=new Date(),dStamp=iso(now),wStamp=weekStart(dStamp),changed=false,rawState=null;
    var get=function(){return rawState||(rawState=slimRaw())};
    var lastD=st.daily[st.daily.length-1];
    if(force||!lastD||lastD.stamp!==dStamp){
      st.daily.push({id:"d_"+now.getTime(),kind:"daily",stamp:dStamp,ts:now.toISOString(),data:get()});
      st.daily=st.daily.slice(-7);
      changed=true;
    }
    var lastW=st.weekly[st.weekly.length-1];
    if(force||!lastW||lastW.stamp!==wStamp){
      st.weekly.push({id:"w_"+now.getTime(),kind:"weekly",stamp:wStamp,ts:now.toISOString(),data:get()});
      st.weekly=st.weekly.slice(-4);
      changed=true;
    }
    if(changed){
      try{localStorage.setItem(BAK_KEY,JSON.stringify(st))}
      catch(q){st.daily=st.daily.slice(-3);st.weekly=st.weekly.slice(-2);localStorage.setItem(BAK_KEY,JSON.stringify(st))}
    }
  }catch(e){}
}
function savePreRestore(){try{localStorage.setItem(PRE_KEY,JSON.stringify({ts:new Date().toISOString(),data:slimRaw()}))}catch(e){}}
function replaceState(parsed){
  var keep=S.ai;
  S=sanitizeState(mergeState(defaultState(),sanitizeState(parsed)));
  if(keep)S.ai=keep;else delete S.ai;
  save();
}
function restoreAutoBackup(kind,id){
  var raw=null,label="";
  if(kind==="safety"){
    try{var pr=JSON.parse(localStorage.getItem(PRE_KEY));if(pr&&pr.data){raw=pr.data;label="Stand vor der letzten Wiederherstellung"}}catch(e){}
  }else{
    var st=loadAutoBackups(),list=kind==="weekly"?st.weekly:st.daily;
    var item=list.filter(function(x){return x.id===id})[0];
    if(item&&item.data){raw=item.data;label="Auto-Backup ("+item.stamp+")"}
  }
  if(!raw){showToast("Snapshot nicht gefunden.",true);return}
  try{
    var parsed=JSON.parse(raw);
    if(!isValidBackupData(parsed)){showToast("Snapshot-Daten unvollständig.",true);return}
    savePreRestore();
    replaceState(parsed);
    showToast(label+" wiederhergestellt (ersetzt den aktuellen Stand).");
    render();
  }catch(e){showToast("Wiederherstellung fehlgeschlagen.",true)}
}
function isValidBackupData(d){
  if(!d||typeof d!=="object"||Array.isArray(d))return false;
  return Boolean(d.goals||d.days||d.products||d.grades||d.plans||d.habits);
}
function mergeState(base,inc){
  var out=Object.assign({},base,inc);
  out.goals=Object.assign(nutGoals(),{kcal:2200,p:150,c:250,f:70,fi:30,su:50,sa:6,w:3000,steps:10000,mode:"Individuell",maint:2500},base.goals||{},inc.goals||{});
  if(out.goals.mode==="Reverse")out.goals.mode="Erhaltung";
  out.cfg=Object.assign({calKcal:true,calIcons:true,calEntries:true,autoMicros:true},base.cfg||{},inc.cfg||{});
  out.cfg.tabs=Object.assign({w:true,v:true,r:true,n:true,l:true,b:false},base.cfg&&base.cfg.tabs||{},inc.cfg&&inc.cfg.tabs||{});
  out.cfg.mods=Object.assign({steps:false,habits:true,todo:true,tasks:true,mood:false,shop:true,supps:true,weekStats:true,weekly:true,dayLook:true,photos:true,bodyMeasures:true},base.cfg&&base.cfg.mods||{},inc.cfg&&inc.cfg.mods||{});
  out.ui=Object.assign({m:{w:1},range:"all",lastBackupPrompt:""},base.ui||{},inc.ui||{});
  out.grades=Object.assign({level:"ober",hj:1,wk:50,subjects:[],abi:{lk1:"",lk2:"",p3:"",p4:"",p5:""}},base.grades||{},inc.grades||{});
  out.grades.abi=Object.assign({lk1:"",lk2:"",p3:"",p4:"",p5:""},(base.grades&&base.grades.abi)||{},(inc.grades&&inc.grades.abi)||{});
  out.products=Object.assign({},base.products||{},inc.products||{});
  out.combos=Array.isArray(inc.combos)?inc.combos:(base.combos||[]);
  out.days=Object.assign({},base.days||{},inc.days||{});
  out.supps=Array.isArray(inc.supps)?inc.supps:(base.supps||["Kreatin","Vitamin D"]);
  out.suppDoses=Object.assign({},base.suppDoses||{},inc.suppDoses||{});
  out.suppMap=Object.assign({},base.suppMap||{},inc.suppMap||{});
  out.suppComp=Object.assign({},base.suppComp||{},inc.suppComp||{});
  out.body=Object.assign({},base.body||{},inc.body||{});
  out.plans=Array.isArray(inc.plans)?inc.plans:(base.plans||[]);
  out.exercises=Array.isArray(inc.exercises)?inc.exercises:(base.exercises||[]);
  out.habits=Array.isArray(inc.habits)?inc.habits:(base.habits||[]);
  out.tasks=Array.isArray(inc.tasks)?inc.tasks:(base.tasks||[]);
  out.shop=Array.isArray(inc.shop)?inc.shop:(base.shop||[]);
  out.budget=Array.isArray(inc.budget)?inc.budget:(base.budget||[]);
  out.routines=Array.isArray(inc.routines)?inc.routines:(base.routines||[]);
  out.entries=Object.assign({},base.entries||{},inc.entries||{});
  out.progressPhotos=Array.isArray(inc.progressPhotos)?inc.progressPhotos:(base.progressPhotos||[]);
  return out;
}
var toastTimer=null;
function showToast(msg,isErr){
  var el=$("toast");
  if(!el){
    el=document.createElement("div");
    el.id="toast";
    el.setAttribute("role","status");
    el.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:calc(136px + env(safe-area-inset-bottom,0px));max-width:min(480px,calc(100% - 28px));padding:10px 14px;border-radius:14px;font-size:14px;font-weight:600;z-index:20;box-shadow:0 8px 24px rgba(0,0,0,.45);transition:opacity .2s";
    document.body.appendChild(el);
  }
  el.textContent=msg;
  el.style.background=isErr?"#3B1216":"#1C1C1F";
  el.style.color=isErr?"#FCA5A5":"#F5F5F7";
  el.style.border="1px solid "+(isErr?"#F44336":"#F26B3A");
  el.hidden=false;
  el.style.opacity="1";
  clearTimeout(toastTimer);
  toastTimer=setTimeout(function(){el.style.opacity="0";setTimeout(function(){el.hidden=true},220)},2800);
}
function save(){
  try{
    var raw=JSON.stringify(S);
    localStorage.setItem(K,raw);
    runAutoBackup(false);
    try{scheduleDirBackup()}catch(e){}
    return true;
  }catch(e){
    var isQuota=e&&(e.name==="QuotaExceededError"||e.code===22||e.code===1014);
    if(isQuota){
      try{
        localStorage.removeItem(BAK_KEY);
        localStorage.setItem(K,JSON.stringify(S));
        showToast("Speicher war voll – alte Auto-Backups bereinigt & gespeichert.");
        return true;
      }catch(e3){}
    }
    showToast(isQuota?"Speicher voll – bitte JSON-Backup exportieren!":"Speichern im Browser fehlgeschlagen.",true);
    return false;
  }
}
function iso(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function pd(k){var a=k.split("-");return new Date(+a[0],+a[1]-1,+a[2])}
var today=iso(new Date()),cur=today,view="t",cm=today.slice(0,7),recOut="";
var MN=[["f","Frühstück"],["m","Mittagessen"],["a","Abendessen"],["s","Snacks"]],WD=["Mo","Di","Mi","Do","Fr","Sa","So"];
var ICAL='<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
var IWK='<svg viewBox="0 0 24 24"><path d="M4 19V9M10 19V5M16 19v-7M22 19v-4"/></svg>';
function shift(k,n){var d=pd(k);d.setDate(d.getDate()+n);return iso(d)}
var maxD=shift(today,3);
function fmt(n){return Math.round(n).toLocaleString("de-DE")}
function lab(k){var o={};o[today]="Heute";o[shift(today,-1)]="Gestern";o[shift(today,1)]="Morgen";return o[k]||pd(k).toLocaleDateString("de-DE",{weekday:"long"})}
function dstr(k){return pd(k).toLocaleDateString("de-DE",{day:"numeric",month:"long"})}
/* Tages-Objekte immer vollständig machen (alte/unvollständige Backups dürfen die App nicht leer lassen) */
function fixDay(d){if(!d||typeof d!=="object")d={};if(!Array.isArray(d.items))d.items=[];d.items=d.items.filter(function(x){return x&&typeof x==="object"});if(!Array.isArray(d.acts))d.acts=[];["supps","habits","train"].forEach(function(k){if(!d[k]||typeof d[k]!=="object"||Array.isArray(d[k]))d[k]={}});["water","steps","mood"].forEach(function(k){d[k]=parseFloat(d[k])||0});if(typeof d.note!=="string")d.note="";return d}
function day(k){return S.days[k]?fixDay(S.days[k]):{items:[],water:0,steps:0,supps:{},habits:{},mood:0,note:"",train:{},acts:[]}}
function wr(k){var d=S.days[k]=fixDay(S.days[k]);return d}

S.suppDoses=S.suppDoses||{"Kreatin":{v:5,u:"g"},"Vitamin D":{v:20,u:"µg"}};
S.suppMap=S.suppMap||{"Kreatin":{k:"creatine",f:1},"Vitamin D":{k:"vitd",f:1}};
S.suppComp=S.suppComp||{};
var SUPP_UNITS=["g","mg","µg","IE"];
var SUPP_PRESETS=[
 {n:"Kreatin",c:[["creatine",5,"g"]]},
 {n:"Vitamin D3",c:[["vitd",20,"µg"]]},
 {n:"Vitamin C",c:[["vitc",500,"mg"]]},
 {n:"Vitamin C + Zink",c:[["vitc",500,"mg"],["zn",10,"mg"]]},
 {n:"B-Komplex",c:[["vitb1",1.1,"mg"],["vitb2",1.4,"mg"],["vitb3",16,"mg"],["vitb5",6,"mg"],["vitb6",1.4,"mg"],["vitb7",50,"µg"],["vitb9",200,"µg"],["vitb12",2.5,"µg"],["vitc",80,"mg"]],note:1},
 {n:"Omega-3",c:[["om3",1,"g"]]},
 {n:"Magnesium",c:[["mg",300,"mg"]]},
 {n:"Zink",c:[["zn",10,"mg"]]},
 {n:"Eisen",c:[["fe",14,"mg"]]}
];
function scMk(a){return{k:a[0],v:a[1],u:a[2]}}
function guessSuppRule(name){
  var s=String(name||"").toLowerCase();
  if(s.indexOf("kreatin")>=0||s.indexOf("creatin")>=0)return{k:"creatine",u:"g",v:5};
  if(s.indexOf("omega")>=0||s.indexOf("fischöl")>=0)return{k:"om3",u:"g",v:1};
  if(s.indexOf("vitamin d")>=0||s.indexOf("vit d")>=0||s==="d3"||s.indexOf("d3")>=0)return{k:"vitd",u:"µg",v:20};
  if(s.indexOf("vitamin c")>=0||s.indexOf("vit c")>=0)return{k:"vitc",u:"mg",v:500};
  if(s.indexOf("vitamin e")>=0)return{k:"vite",u:"mg",v:12};
  if(s.indexOf("vitamin k")>=0)return{k:"vitk",u:"µg",v:75};
  if(s.indexOf("vitamin a")>=0)return{k:"vita",u:"µg",v:800};
  if(s.indexOf("b12")>=0)return{k:"vitb12",u:"µg",v:10};
  if(s.indexOf("b6")>=0)return{k:"vitb6",u:"mg",v:1.4};
  if(s.indexOf("folsäure")>=0||s.indexOf("folat")>=0)return{k:"vitb9",u:"µg",v:400};
  if(s.indexOf("biotin")>=0)return{k:"vitb7",u:"µg",v:50};
  if(s.indexOf("eisen")>=0||s==="fe")return{k:"fe",u:"mg",v:14};
  if(s.indexOf("magnesium")>=0||s==="mg")return{k:"mg",u:"mg",v:300};
  if(s.indexOf("kalzium")>=0||s.indexOf("calcium")>=0)return{k:"ca",u:"mg",v:500};
  if(s.indexOf("zink")>=0||s==="zn")return{k:"zn",u:"mg",v:10};
  if(s.indexOf("kalium")>=0)return{k:"k",u:"mg",v:400};
  if(s.indexOf("jod")>=0)return{k:"iod",u:"µg",v:150};
  if(s.indexOf("selen")>=0)return{k:"se",u:"µg",v:55};
  return{k:"",u:"g",v:0};
}
function guessSuppComps(name){
  var s=String(name||"").toLowerCase();
  if(/b[\s-]?komplex|b[\s-]?complex/.test(s))return SUPP_PRESETS[4].c.map(scMk);
  var out=[],seen={};
  s.split(/\s*(?:\+|&|,| und )\s*/).forEach(function(p){var r=guessSuppRule(p);if(r.k&&!seen[r.k]){seen[r.k]=1;out.push({k:r.k,v:r.v,u:r.u})}});
  return out;
}
/* Inhaltsstoffe eines Supplements: neues Modell (suppComp) mit Rückfall auf alte Einzel-Zuordnung */
function suppComps(name){
  var c=S.suppComp&&S.suppComp[name];
  if(Array.isArray(c))return c;
  var dose=(S.suppDoses&&S.suppDoses[name])||{},map=(S.suppMap&&S.suppMap[name])||guessSuppRule(name),v=parseFloat(dose.v)||0;
  return(v>0&&map&&map.k)?[{k:map.k,v:v,u:dose.u||"g"}]:[];
}
function suppEnsure(name){
  S.suppComp=S.suppComp||{};
  if(!Array.isArray(S.suppComp[name]))S.suppComp[name]=suppComps(name).map(function(c){return{k:c.k,v:c.v,u:c.u}});
  return S.suppComp[name];
}
function suppLabel(n){
  var c=suppComps(n).filter(function(x){return +x.v>0});if(!c.length)return"";
  var t=c.length===1?fmtN(c[0].v,2)+" "+(c[0].u||"g"):c.length+" Inhaltsstoffe";
  return' <small class="mu" style="display:block">'+esc(t)+'</small>';
}
function suppOpts(sel){
  var h='<option value=""'+(!sel?" selected":"")+'>– wählen –</option>';
  NUT_GROUPS.forEach(function(gr){
    var l=NUT.filter(function(x){return x[5]===gr[0]});if(gr[0]==="s")l=[nutOf("creatine")].concat(l);
    h+='<optgroup label="'+esc(gr[1])+'">'+l.map(function(x){return'<option value="'+x[0]+'"'+(sel===x[0]?" selected":"")+'>'+esc(x[1])+' ('+x[2]+')</option>'}).join("")+'</optgroup>';
  });
  return h;
}
function suppUnitFactor(fromU,key){
  var std=nutUnit(key),L={"g":1e6,"mg":1e3,"µg":1};
  if(!key)return 0;
  if(fromU===std)return 1;
  if(L[fromU]&&L[std])return L[fromU]/L[std];
  if(fromU==="IE"){if(key==="vitd")return 0.025;if(key==="vite")return 0.67;if(key==="vita")return 0.3;return 0}
  return 1;
}
function hasCreatineSupp(){
  return (S.supps||[]).some(function(n){
    return suppComps(n).some(function(c){return c.k==="creatine"&&+c.v>0})||/kreatin|creatin/i.test(n);
  });
}
function getMicroMetaList(){
  var list=NUT.map(function(x){return[x[0],x[1],x[2],x[3],x[4]]});
  if(hasCreatineSupp())list.unshift(["creatine","Kreatin","g",S.goals.creatine||5,1]);
  return list;
}
var KS=["kcal","p","c","f","fi","su","sa","creatine"].concat(MICRO_KEYS);
function fmtM(n,dec){var v=+n||0;return dec?v.toLocaleString("de-DE",{minimumFractionDigits:1,maximumFractionDigits:1}):fmt(v)}
function sum(k){
  var dObj=day(k),res={};
  KS.forEach(function(x){res[x]=0});
  dObj.items.forEach(function(e){KS.forEach(function(x){res[x]+=+e[x]||0})});
  var spChecked=dObj.supps||{};
  (S.supps||[]).forEach(function(name){
    if(!spChecked[name])return;
    suppComps(name).forEach(function(c){
      var val=parseFloat(c.v)||0;
      if(val>0&&c.k&&res.hasOwnProperty(c.k))res[c.k]+=val*suppUnitFactor(c.u||"g",c.k);
    });
  });
  return res;
}
function nutDetails(t,g){
  var cnt=0,tot=0,body="",list=NUT.slice();
  if(hasCreatineSupp())list.push(nutOf("creatine"));
  NUT_GROUPS.forEach(function(gr){
    var rows=list.filter(function(x){return x[5]===gr[0]});if(!rows.length)return;
    body+='<div class="ngt">'+esc(gr[1])+'</div><div class="ngl">'+rows.map(function(x){
      var k=x[0],v=+t[k]||0,goal=g[k]!=null?+g[k]:x[3],mx=x[6]==="max";tot++;if(v>0)cnt++;
      var pct=goal>0?Math.min(100,v/goal*100):0,over=mx&&v>goal;
      return'<div class="nrow'+(v>0?"":" z")+'"><div class="nt"><span class="nl">'+esc(x[1])+(mx?' <em>max</em>':'')+'</span><span class="nv">'+fmtN(v,x[4])+(goal>0?' / '+fmtN(goal,x[4]):'')+' '+x[2]+'</span></div>'+(goal>0?'<div class="mb"><i class="'+(over?"o":"")+'" style="width:'+pct+'%'+(mx?'':';background:var(--accent)')+'"></i></div>':'')+'</div>';
    }).join("")+'</div>';
  });
  return'<details class="mi"><summary>Genauere Nährwerte <span class="rmpill" style="margin-left:6px">'+cnt+'/'+tot+'</span></summary>'+mb("Zucker (max)",t.su,g.su,"g")+mb("Salz (max)",t.sa,g.sa,"g")+body+'</details>';
}
function mb(l,v,g,u,dec,okCol){var over=!okCol&&v>g;var pct=Math.min(100,g?v/g*100:0);return'<div class="ml"><span>'+l+'</span><span>'+fmtM(v,dec)+" / "+fmtM(g,dec)+" "+u+'</span></div><div class="mb"><i class="'+(over?"o":"")+'" style="width:'+pct+'%;'+(okCol?'background:'+okCol:'')+'"></i></div>'}
function lastW(){var k=Object.keys(S.body).filter(function(k){return S.body[k].w}).sort();return k.length?S.body[k[k.length-1]].w:0}
function ruleOf(){var g=S.goals;if(g.mode==="Reverse")g.mode="Erhaltung";return g.rule||(g.mode==="Aufbau"?"over":g.mode==="Erhaltung"?"range":"under")}
function reach(kc){var g=S.goals,r=ruleOf(),q=kc/g.kcal,t=(g.tol||10)/100;return r==="over"?q>=1:r==="range"?Math.abs(q-1)<=t:q<=1}
function st(k){if(k>today||!day(k).items.length)return"no";if(reach(sum(k).kcal))return"ok";return k===today&&ruleOf()!=="under"?"no":"miss"}

function weekStart(k){var d=pd(k),w=(d.getDay()+6)%7;return shift(k,-w)}
function hasNewWeekly(){if((S.cfg.mods||{}).weekly===false)return false;var d=new Date(),isSun=d.getDay()===0,ws=weekStart(today);return isSun&&S.ui.lastWeekSeen!==ws}

function top(nc){
  var T=S.cfg.tabs||{},M=S.cfg.mods||{};
  var dayBtn=(M.dayLook!==false)?'<button class="ic" data-a="day" aria-label="Heute im Blick" title="Heute im Blick" style="font-size:16px">⚡</button>':'';
  var gradeBtn=T.n?'<button class="ic" data-a="gon" aria-label="Noten" title="Noten" style="font-size:16px;font-weight:800;color:var(--ok)">Ø</button>':'';
  var wkBtn=(M.weekly===false)?'':'<button class="ic" data-a="week" aria-label="Wochenrückblick" title="Wochenrückblick">'+IWK+(hasNewWeekly()?'<span class="badge-dot"></span>':'')+'</button>';
  var openShopN=(S.shop||[]).filter(function(x){return !x.d}).length;
  var cartBtn=(M.shop&&T.l)?'<button class="ic" data-a="gol" aria-label="Einkaufsliste" title="Einkaufsliste"><svg viewBox="0 0 24 24"><path d="M3 4h2.2l2.1 10.2a1 1 0 0 0 1 .8h8.4a1 1 0 0 0 1-.8L19 8H6.2"/><circle cx="9.5" cy="19" r="1.3"/><circle cx="16.5" cy="19" r="1.3"/></svg>'+(openShopN?'<span class="cnt">'+(openShopN>99?"99+":openShopN)+'</span>':'')+'</button>':'';
  var calBtn='<button class="ic" data-a="cal" aria-label="Kalender" title="Kalender">'+ICAL+'</button>';
  return'<header class="top"><div class="dn"><div><b>'+lab(cur)+'</b><small>'+dstr(cur)+'</small></div><button data-a="pd" aria-label="Vorheriger Tag">‹</button><button data-a="nd" aria-label="Nächster Tag" '+(cur>=maxD?"disabled":"")+'>›</button></div>'+(nc?"":'<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">'+dayBtn+gradeBtn+cartBtn+wkBtn+calBtn+'</div>')+'</header>';
}

function ring(left,t,g){var r=ruleOf(),c=2*Math.PI*84,q=Math.min(1,g?t/g:0),bad=left<0&&r==="under",okc=t>0&&reach(t);var subTxt=left<0?(r==="over"?"über Ziel ✓":"über Ziel"):(r==="over"?"fehlen noch":"übrig");return'<svg viewBox="0 0 200 200" width="230" height="230" role="img" aria-label="Kalorien"><circle cx="100" cy="100" r="84" fill="none" stroke="var(--line)" stroke-width="14"/><circle cx="100" cy="100" r="84" fill="none" stroke="'+(bad?"var(--bad)":okc?"var(--ok)":"var(--accent)")+'" stroke-width="14" stroke-linecap="round" stroke-dasharray="'+c+'" stroke-dashoffset="'+c*(1-q)+'" transform="rotate(-90 100 100)"/><text x="100" y="104" text-anchor="middle" font-size="48" font-weight="800" fill="'+(bad?"var(--bad)":okc?"var(--ok)":"currentColor")+'">'+(left<0?"+":"")+fmt(Math.abs(left))+'</text><text x="100" y="128" text-anchor="middle" font-size="16" fill="var(--mu)">'+subTxt+'</text><text x="100" y="150" text-anchor="middle" font-size="13" fill="var(--mu)">'+fmt(t)+' / '+fmt(g)+' kcal</text></svg>'}
var PEN='<svg viewBox="0 0 24 24"><path d="M4 20l4-1L19 8l-3-3L5 16z"/></svg>',IC;
var MEAL_SVG={
  f:'<svg viewBox="0 0 24 24"><path d="M17 18a5 5 0 0 0-10 0M12 3v6M8.5 6.5L12 3l3.5 3.5M4.2 10.2l1.4 1.4M18.4 11.6l1.4-1.4M2 18h2M20 18h2M3 21.5h18"/></svg>',
  m:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.2M12 19.8V22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2 12h2.2M19.8 12H22M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>',
  a:'<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/><path d="M17 3.5v3M15.5 5h3M20.5 8.5v2M19.5 9.5h2"/></svg>',
  s:'<svg viewBox="0 0 24 24"><rect x="2.5" y="8" width="19" height="8" rx="2.5" transform="rotate(-20 12 12)"/><path d="M7.2 8.9l2.7 7.6M14.1 6.4l2.7 7.6M10.6 11.2l3.3-1.2M11.4 13.4l2.2-.8"/></svg>'
};
IC=MEAL_SVG;

function streakFor(hid){
  var c=0,k=today;
  if(!(day(k).habits||{})[hid])k=shift(today,-1);
  while((day(k).habits||{})[hid]){c++;k=shift(k,-1);if(c>365)break}
  return c;
}

function vT(){
  var d=day(cur),t=sum(cur),g=S.goals,left=g.kcal-t.kcal,M=S.cfg.mods;
  var h=top()+entBanner(cur);
  if(M.weekly!==false&&new Date().getDay()===0&&cur===today){
    h+='<div class="card" style="border-color:var(--accent);display:flex;align-items:center;justify-content:space-between;padding:12px 14px"><div><b>📊 Neuer Wochenrückblick</b><small class="mu" style="display:block">Deine Sonntag-Auswertung ist bereit</small></div><button class="sec" data-a="week" style="border-color:var(--accent)">Ansehen</button></div>';
  }
  var T=S.cfg.tabs||{};
  var showGrades=!!T.n;
  var showShop=!!(M.shop&&T.l);
  var openShop=S.shop.filter(function(x){return !x.d});
  var avGrades=S.grades.subjects.map(function(x){return savg(x,S.grades.level==="ober"?(S.grades.hj||1):0)}).filter(function(x){return x!=null});
  var gAvg=avGrades.length?(avGrades.reduce(function(a,b){return a+b},0)/avGrades.length):null;
  var quickBtns='';
  var rNow=ruleOf(),tolNow=g.tol||10;
  var ruleBadge=rNow==="under"?"≤ "+fmt(g.kcal)+" kcal":rNow==="over"?"≥ "+fmt(g.kcal)+" kcal":fmt(Math.round(g.kcal*(1-tolNow/100)))+"–"+fmt(Math.round(g.kcal*(1+tolNow/100)))+" kcal";
  var pillBg=g.mode==="Diät"?"var(--o)":g.mode==="Aufbau"?"var(--ok)":g.mode==="Erhaltung"?"#5B5B63":"var(--pr)";
  h+='<div class="sh" style="margin-bottom:10px"><button class="pill" style="margin:0;background:'+pillBg+'" data-a="goz" aria-label="Modus ändern">'+esc(g.mode)+' · '+ruleBadge+'</button>'+(quickBtns?'<div style="display:flex;gap:6px">'+quickBtns+'</div>':'')+'</div>';
  if(needsBackupReminder()){
    h+='<div class="card" style="padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px"><small class="mu">💾 Deine nächste Sicherung ist fällig.</small><div style="display:flex;gap:6px"><button class="sec" data-a="baknow" style="min-height:40px;padding:0 12px;font-size:13px;border-color:rgba(242,107,58,.45);color:var(--o)">Jetzt sichern</button><button class="sec" data-a="bakack" style="min-height:40px;padding:0 12px;font-size:13px">Später</button></div></div>';
  }var w7=periodMacroStats(7),wBar=(M.weekStats!==false)?'<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)"><div class="ml" style="margin-top:0"><span>Wochenüberblick (7d)</span><span>'+(w7.cnt?(fmt(w7.kcal)+' kcal · P '+fmt(w7.p)+'g · '+w7.trCount+'× Sport'):'Noch keine Daten')+'</span></div><div class="mb"><i style="width:'+Math.min(100,g.kcal?w7.kcal/g.kcal*100:0)+'%;background:var(--accent)"></i></div></div>':'';h+='<section class="card hc"><button class="edit" data-a="goz" aria-label="Ziele bearbeiten">'+PEN+'</button><div class="rg">'+ring(left,t.kcal,g.kcal)+'</div><div class="mc">'+[["KH",t.c,g.c,"var(--kh)"],["Protein",t.p,g.p,"var(--pr)"],["Fett",t.f,g.f,"var(--fa)"],["Ballast",t.fi,g.fi,"var(--fi)"]].map(function(x){return'<div>'+x[0]+'<div class="bar"><i style="width:'+Math.min(100,x[2]?x[1]/x[2]*100:0)+'%;background:'+x[3]+'"></i></div><b>'+fmt(x[1])+"/"+fmt(x[2])+'g</b></div>'}).join("")+'</div>'+wBar+nutDetails(t,g)+'</section>';

  /* Wasser */
  h+='<div class="wt"><i style="width:'+Math.min(100,g.w?d.water/g.w*100:0)+'%"></i><span>💧 '+fmt(d.water)+' / '+fmt(g.w)+' ml</span><span style="display:flex;gap:6px"><button data-a="wa" data-v="-250" aria-label="250 ml weniger">−</button><button data-a="wa" data-v="250" aria-label="250 ml mehr">+</button></span></div><div class="g" style="margin:-4px 0 12px"><input id="wc" type="number" inputmode="numeric" placeholder="Eigene Menge in ml" aria-label="Wassermenge in ml"><span style="display:flex;gap:8px"><button class="sec" data-a="wc" data-v="-1" style="flex:1">Entfernen</button><button class="sec" data-a="wc" data-v="1" style="flex:1;border-color:var(--pr)">Hinzufügen</button></span></div>';
  h+='<div class="wq" role="group" aria-label="Wasser schnell hinzufügen"><button type="button" data-a="wq" data-v="250"><b>+250 ml</b><small>Glas</small></button><button type="button" data-a="wq" data-v="500"><b>+500 ml</b><small>Flasche</small></button>'+(window._lastWq&&window._lastWq.d===cur?'<button type="button" data-a="wqundo" class="undo" aria-label="Letzte Wasser-Eingabe rückgängig"><b>↺</b><small>'+fmt(window._lastWq.v)+' ml</small></button>':'')+'</div>';

  /* Optional: Schritte */
  if(M.steps){
    var stp=d.steps||0,stg=g.steps||10000;
    h+='<section class="card"><div class="sh"><b>👟 Schritte <span class="mu">'+fmt(stp)+' / '+fmt(stg)+'</span></b><span style="display:flex;gap:6px"><button class="sec" data-a="stp" data-v="-1000" style="min-height:36px;padding:0 10px">−1k</button><button class="sec" data-a="stp" data-v="1000" style="min-height:36px;padding:0 10px;border-color:var(--ok)">+1k</button></span></div><div class="mb" style="margin-top:10px"><i style="width:'+Math.min(100,stg?stp/stg*100:0)+'%;background:var(--ok)"></i></div><div class="g" style="margin-top:8px"><input id="stpin" type="number" inputmode="numeric" placeholder="Schritte setzen"><button class="sec" data-a="stpset">Übernehmen</button></div></section>';
  }

  /* Supplemente */
  if(M.supps!==false){
    var n=S.supps.filter(function(x){return d.supps[x]}).length;
    h+='<section class="card"><div class="sh"><b>💊 Supplemente <span class="rmpill" style="margin-left:4px">'+n+'/'+S.supps.length+'</span></b><button class="edit" style="position:static" data-a="goz" aria-label="Supplemente bearbeiten">'+PEN+'</button></div>';
    if(!S.supps.length)h+='<p class="mu">Füge Supplemente unter „Einstellungen“ hinzu.</p>';
    h+='<div class="sc">'+S.supps.map(function(x,i){var on=d.supps[x];var dTxt=suppLabel(x);return'<button class="chk '+(on?"d":"")+'" data-a="sp" data-v="'+i+'" style="'+(on?'border-color:var(--o);background:rgba(242,107,58,.12)':'')+'"><span>'+esc(x)+dTxt+'</span><i style="'+(on?'background:var(--o);border-color:var(--o)':'border-color:var(--o)')+'">'+(on?"✓":"")+'</i></button>'}).join("")+'</div></section>';
  }

  /* Optional: Gewohnheiten (Streaks) */
  if(M.habits){
    h+='<section class="card"><div class="sh"><b style="color:var(--o)">🔥 Gewohnheiten</b><button class="sec" data-a="gol" style="min-height:34px;padding:0 10px;font-size:13px">Verwalten</button></div>';
    if(!S.habits.length)h+='<p class="mu" style="margin-bottom:0">Lege Gewohnheiten unter „Life“ an (z. B. Lernen, 10 Min dehnen).</p>';
    else h+='<div class="sc">'+S.habits.map(function(hb){var on=(d.habits||{})[hb.id],sr=streakFor(hb.id);return'<button class="chk '+(on?"d":"")+'" data-a="hb" data-v="'+hb.id+'" style="'+(on?'border-color:var(--o);background:rgba(242,107,58,.12)':'')+'"><span>'+esc(hb.n)+'<span class="rmpill" style="margin-top:4px;display:inline-block">🔥 '+sr+'d</span></span><i style="'+(on?'background:var(--o);border-color:var(--o)':'border-color:var(--o)')+'">'+(on?"✓":"")+'</i></button>'}).join("")+'</div>';
    h+='</section>';
  }

  /* Optional: Offene Aufgaben für heute */
  if(M.tasks){
    var due=S.tasks.filter(function(tk){return !tk.done&&(!tk.due||tk.due<=cur)});
    if(due.length){
      h+='<section class="card" style="overflow:hidden"><div class="sh" style="margin-bottom:8px"><b style="color:var(--o)">✅ Fällige Aufgaben ('+due.length+')</b><button class="sec" data-a="gol" style="min-height:34px;padding:0 10px;font-size:13px">Alle</button></div>';
      due.slice(0,4).forEach(function(tk){
        h+='<div class="tlist-card"><button type="button" class="tlist-chk" data-a="tkd" data-v="'+tk.id+'" aria-label="Erledigen"></button><div class="tlist-body"><span class="tlist-title">'+esc(tk.t)+'</span>'+(tk.due?'<small class="mu">Fällig: '+dstr(tk.due)+'</small>':'')+'</div></div>';
      });
      h+='</section>';
    }
  }

  /* Optional: Stimmung & Kurz-Tagebuch */
  if(M.mood){
    var MO=[[1,"😫"],[2,"😕"],[3,"😐"],[4,"🙂"],[5,"🤩"]];
    h+='<section class="card"><b>🧠 Stimmung &amp; Tagesnotiz</b><div class="moods">'+MO.map(function(x){return'<button data-a="mood" data-v="'+x[0]+'" class="'+(d.mood===x[0]?"on":"")+'">'+x[1]+'</button>'}).join("")+'</div><div class="g"><input id="dnote" value="'+esc(d.note||"")+'" placeholder="Kurzer Eintrag zum Tag …"><button class="sec" data-a="savenote">Speichern</button></div></section>';
  }

  /* Mahlzeiten */
  MN.forEach(function(m){var it=d.items.filter(function(e){return e.m===m[0]});var sm=it.reduce(function(a,e){return a+e.kcal},0);
  var prevMealItems=day(shift(cur,-1)).items.filter(function(e){return e.m===m[0]});
  var mo=(S.ui.mo=S.ui.mo||{}),isOpen=!!(mo[m[0]]&&it.length);
  var mt=it.reduce(function(a,e){a.p+=+e.p||0;a.c+=+e.c||0;a.f+=+e.f||0;return a},{p:0,c:0,f:0});
  var subL=it.length?'<small class="msum">'+fmt(sm)+' kcal · P '+fmt(mt.p)+' · KH '+fmt(mt.c)+' · F '+fmt(mt.f)+'</small>':'<small class="msum">Noch nichts eingetragen</small>';
  h+='<section class="mcard"><div class="mh"><button type="button" class="mtog" data-a="mtog" data-v="'+m[0]+'" aria-expanded="'+isOpen+'" aria-label="'+m[1]+(it.length?(isOpen?' einklappen':' aufklappen'):'')+'"><span class="ico">'+IC[m[0]]+'</span><div><b style="font-size:18px">'+m[1]+'</b>'+subL+'</div>'+(it.length?'<span class="chev'+(isOpen?' up':'')+'" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></span>':'')+'</button>'+(prevMealItems.length?'<button class="sec" data-a="cpmeal" data-v="'+m[0]+'" style="min-height:34px;padding:0 10px;font-size:12px" title="Mahlzeit von anderem Datum übernehmen" aria-label="Mahlzeit von anderem Datum übernehmen">↺</button>':'')+'<button class="add" data-a="open" data-v="'+m[0]+'" aria-label="Zu '+m[1]+' hinzufügen">+</button></div>';
  if(isOpen)h+='<div class="mlist">'+it.map(function(e){var hasVit=MICRO_KEYS.some(function(k){return (+e[k]||0)>0});return'<div class="mit"><span class="mn">'+esc(e.n)+(e.aiMicros?' <span class="vit-badge" title="Vitamine & Mikros per KI ergänzt">🧬 KI</span>':(hasVit?' <span class="vit-badge" title="Vitamine & Mikros erfasst">🧬</span>':''))+'<small>'+fmt(e.a)+' '+(e.u||"g")+' · '+fmt(e.kcal)+' kcal · P '+fmt(e.p)+' · KH '+fmt(e.c)+' · F '+fmt(e.f)+'</small></span><button type="button" class="mpen" data-a="edititem" data-v="'+e.id+'" aria-label="'+esc(e.n)+' bearbeiten">'+PEN+'</button><button type="button" class="mx" data-a="del" data-v="'+e.id+'" aria-label="'+esc(e.n)+' löschen">×</button></div>'}).join("")+'</div>';
  h+='</section>'});
  return h+'<div class="sb"><button data-a="open">Essen suchen …</button><button class="ic" data-a="scan" aria-label="Barcode scannen"><svg viewBox="0 0 24 24"><path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2M8 8v8M12 8v8M16 8v8"/></svg></button></div>';
}

/* Training */
var EP=null;
function prog(){var m={};Object.keys(S.days).sort().forEach(function(k){(S.days[k].acts||[]).forEach(function(a){(a.ex||[]).forEach(function(x){if(x.n)(m[x.n]=m[x.n]||[]).push({d:k,s:x.s,r:x.r,w:x.w,u:x.u})})})});return m}
function iconsOf(k){var u=[];(day(k).acts||[]).forEach(function(a){if(u.indexOf(a.ic)<0)u.push(a.ic)});return u.slice(0,3).join("")}
function planCards(){var h='';
h+='<h2 style="font-size:18px;margin:22px 0 10px">Meine Trainingstage (Vorlagen)</h2>';
S.plans.forEach(function(q,i){
if(EP!==q.id){h+='<section class="card"><div class="sh"><b style="font-size:17px">'+esc(q.n)+'</b><button class="edit" style="position:static" data-a="ep" data-v="'+i+'" aria-label="Trainingstag bearbeiten">'+PEN+'</button></div>'+(q.ex.length?q.ex.map(function(x){return'<div class="row" style="margin:8px 0 0"><span>'+esc(x.n||"Übung")+'</span><b>'+x.s+' × '+x.r+(x.u?' je Seite':'')+' · '+x.w+' kg</b></div>'}).join(""):'<p class="mu">Noch keine Übungen. Tippe auf den Stift, um welche hinzuzufügen.</p>')+'</section>';return}
h+='<section class="card" style="border-color:var(--accent)"><input data-pn="'+i+'" value="'+esc(q.n)+'" aria-label="Name des Trainingstags" style="font-weight:700;margin-bottom:10px">';
q.ex.forEach(function(x,j){var a='data-p="'+i+'" data-e="'+j+'"';h+='<div class="ex"><input class="n" '+a+' data-f="n" value="'+esc(x.n)+'" placeholder="Übung" aria-label="Übung"><button data-a="de" data-p="'+i+'" data-v="'+j+'" aria-label="Übung löschen">×</button><div><label>Sätze</label><input '+a+' data-f="s" type="number" inputmode="numeric" value="'+x.s+'"></div><div><label>Wdh.</label><input '+a+' data-f="r" type="number" inputmode="numeric" value="'+x.r+'"></div><div><label>kg</label><input '+a+' data-f="w" type="number" inputmode="decimal" value="'+x.w+'"></div><label class="chk" style="grid-column:1/5;min-height:36px"><input type="checkbox" '+a+' data-f="u"'+(x.u?" checked":"")+'> Einseitig (je Seite)</label></div>'});
h+='<div class="g" style="margin-top:8px"><select id="lib_plan_'+i+'"><option value="">Übung aus Bibliothek wählen …</option>'+(S.exercises||[]).map(function(x,j){return'<option value="'+j+'">'+esc(x.n)+'</option>'}).join('')+'</select><button class="sec" data-a="addlibplan" data-v="'+i+'">Hinzufügen</button></div><button class="sec" data-a="ae" data-v="'+i+'" style="width:100%">+ Eigene Übung</button><div class="two"><button class="sec" data-a="dp" data-v="'+i+'">Tag löschen</button><button class="pri" data-a="sv2" data-v="'+i+'" style="min-height:46px">Tag speichern</button></div></section>'});
return h}
function vW(){var acts=day(cur).acts||[],kc=acts.reduce(function(a,x){return a+(x.kcal||0)},0),mi=acts.reduce(function(a,x){return a+(x.dur||0)},0);
var h=top(1)+'<h1 class="ttl" style="margin:2px 0 12px">Training</h1><section class="card hc"><div class="rg" style="margin:6px 0 10px"><div style="text-align:center"><div style="font-size:52px;font-weight:800;line-height:1">🔥 '+fmt(kc)+'</div><div class="rmacros" style="justify-content:center;margin-top:10px"><span class="rmpill">⏱️ '+fmt(mi)+' min</span><span class="rmpill p">🏋️ '+acts.length+' Einheiten</span></div></div></div></section>';
h+='<section class="mcard"><div class="mh"><span class="ico">🏋️</span><div><b style="font-size:18px">Trainingseinheiten</b><small>'+(acts.length?acts.length+" eingetragen":"Noch nichts eingetragen")+'</small></div><button class="add" data-a="aopen" aria-label="Trainingseinheit hinzufügen">+</button></div>';
acts.forEach(function(x){h+='<div class="row"><span>'+x.ic+' '+esc(x.n)+(x.pl?" · "+esc(x.pl):"")+'<small>'+fmt(x.dur)+' min'+(x.km?" · "+x.km+" km":"")+(x.ex&&x.ex.length?" · "+x.ex.length+" Übungen":"")+'</small></span><span style="display:flex;align-items:center"><b>'+fmt(x.kcal)+' kcal</b><button data-a="editact" data-v="'+x.id+'" aria-label="Bearbeiten" style="font-size:16px">✎</button><button data-a="adel" data-v="'+x.id+'" aria-label="Löschen">×</button></span></div>'});
h+='</section><button class="pri" data-a="aopen" style="background:var(--o);margin-bottom:8px">Trainingseinheit hinzufügen</button>';
var pg=prog(),names=Object.keys(pg).sort(function(a,b){return pg[b][pg[b].length-1].d.localeCompare(pg[a][pg[a].length-1].d)});
h+='<h2 style="font-size:18px;margin:22px 0 10px">Übungen &amp; Progression</h2>';
if(!names.length)h+='<p class="mu">Sobald du Krafttraining einträgst, siehst du hier alle Übungen mit Gewicht, Sätzen und Wiederholungen.</p>';
names.forEach(function(n){var l=pg[n],z=l[l.length-1],best=Math.max.apply(0,l.map(function(x){return x.w})),dw=Math.round((z.w-l[0].w)*10)/10;
h+='<details class="card" style="padding:12px 14px;margin-bottom:8px"><summary style="color:var(--ink);margin:0"><b>'+esc(n)+'</b> · '+z.s+' × '+z.r+(z.u?' je Seite':'')+' · '+z.w+' kg<br><span class="mu">Bestwert '+best+' kg'+(l.length>1?" · "+(dw>=0?"+":"")+dw+" kg seit Start":"")+'</span></summary>'+l.slice(-10).reverse().map(function(x){return'<div class="row" style="margin:6px 0 0"><span>'+dstr(x.d)+'</span><b>'+x.s+' × '+x.r+(x.u?' je Seite':'')+' · '+x.w+' kg</b></div>'}).join("")+'<button class="sec" data-a="improve" data-v="'+encodeURIComponent(n)+'" style="margin-top:8px;width:100%">↗ Verbesserung speichern</button></details>'});
return h+'<div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px"><small class="mu">Trainingstage (Vorlagen) und Routinen verwaltest du in den Einstellungen. Hier fügst du mit „+“ einen Trainingstag nur für diesen Tag hinzu und kannst ihn für heute anpassen.</small><button class="sec" data-a="goz" style="min-height:34px;padding:0 10px;font-size:12px;flex-shrink:0">Einstellungen</button></div>'}

/* Fortschritt (Screenshot 3: Woche/Monat/Alle, Aktuell, Veränderung, Ø/Tag, Achsen) */
var BF=[["w","Gewicht (kg)"],["waist","Taille (cm)"],["belly","Bauch (cm)"],["butt","Po (cm)"],["hip","Hüfte (cm)"],["chest","Brust (cm)"],["arm","Oberarm (cm)"],["thigh","Oberschenkel (cm)"]];
var MC={w:["Gewicht","#F26B3A","kg"],waist:["Taille","#FFB394","cm"],belly:["Bauch","#38BDF8","cm"],butt:["Po","#F472B6","cm"],hip:["Hüfte","#4CAF50","cm"],chest:["Brust","#2196F3","cm"],arm:["Oberarm","#FFC107","cm"],thigh:["Oberschenkel","#EC407A","cm"]};
function chart2(){
  var rng=S.ui.range||"all",cut=rng==="week"?shift(today,-7):rng==="month"?shift(today,-30):"0000-00-00";
  var ks=Object.keys(S.body).filter(function(d){return d>=cut}).sort(),m=S.ui.m||{},keys=Object.keys(MC);
  var h='<div class="seg">'+[["week","Woche"],["month","Monat"],["all","Alle"]].map(function(x){return'<button data-a="rng" data-v="'+x[0]+'" class="'+(rng===x[0]?"on":"")+'">'+x[1]+'</button>'}).join("")+'</div>';
  h+='<div class="chips">'+keys.map(function(k){var q=m[k]||0;return'<button data-a="mt" data-v="'+k+'" class="'+(q?"on":"")+'" style="'+(q?"background:"+MC[k][1]+";border-color:"+MC[k][1]+";color:#fff;":"")+(q===2?"font-weight:800;box-shadow:0 0 0 2px var(--ink) inset":"")+'">'+MC[k][0]+(q===2?" ★":"")+'</button>'}).join("")+'</div>';
  var ser=keys.filter(function(k){return m[k]&&ks.some(function(d){return S.body[d][k]})}),hi=ser.some(function(k){return m[k]===2}),all=[];
  ser.forEach(function(k){ks.forEach(function(d){if(S.body[d][k])all.push(d)})});
  if(!all.length)return h+'<p class="mu">Keine Messungen im gewählten Zeitraum. Wähle ein Merkmal oder trage unten Werte ein.</p>';
  all.sort();
  var pk=ser.filter(function(k){return m[k]===2})[0]||ser[0];
  var ppts=ks.filter(function(d){return S.body[d][pk]}).map(function(d){return[d,S.body[d][pk]]});
  var curV=ppts[ppts.length-1][1],diffV=ppts.length>1?curV-ppts[0][1]:0;
  var daySpan=ppts.length>1?Math.max(1,Math.round((pd(ppts[ppts.length-1][0])-pd(ppts[0][0]))/86400000)):0;
  var perDay=daySpan?diffV/daySpan:0;
  var col=diffV>0?"var(--ok)":diffV<0?"var(--bad)":"var(--ink)";
  h+='<div class="kpis"><div><small>Aktuell ('+MC[pk][0]+')</small><b>'+curV.toFixed(1)+' '+MC[pk][2]+'</b></div><div><small>Veränderung</small><b style="color:'+col+'">'+(diffV>0?"+":"")+diffV.toFixed(1)+' '+MC[pk][2]+'</b></div><div><small>Ø / Tag</small><b style="color:'+col+'">'+(perDay>0?"+":"")+perDay.toFixed(2)+' '+MC[pk][2]+'</b></div></div>';

  var t0=pd(all[0]).getTime(),span=Math.max(1,pd(all[all.length-1]).getTime()-t0);
  var pvs=ppts.map(function(x){return x[1]}),ymin=Math.floor(Math.min.apply(0,pvs)-1),ymax=Math.ceil(Math.max.apply(0,pvs)+1),yrg=Math.max(1,ymax-ymin);
  var svg='<svg viewBox="0 0 340 185" width="100%" role="img" aria-label="Verlauf">';
  for(var gi=0;gi<=4;gi++){
    var gy=15+gi*33,yv=(ymax-(gi/4)*yrg).toFixed(0);
    svg+='<line x1="36" y1="'+gy+'" x2="326" y2="'+gy+'" stroke="var(--line)" stroke-dasharray="3,3"/><text x="30" y="'+(gy+4)+'" text-anchor="end" font-size="10" fill="var(--mu)">'+yv+'</text>';
  }
  var xticks=[];
  if(all.length===1)xticks=[all[0]];
  else{var step=Math.max(1,Math.floor((all.length-1)/4));for(var xi=0;xi<all.length;xi+=step)xticks.push(all[xi]);if(xticks[xticks.length-1]!==all[all.length-1])xticks.push(all[all.length-1]);}
  xticks.forEach(function(xd){
    var xx=all.length===1?180:36+(pd(xd).getTime()-t0)/span*290;
    var lbl=pd(xd).getDate()+"."+(pd(xd).getMonth()+1)+".";
    svg+='<text x="'+xx.toFixed(1)+'" y="172" text-anchor="middle" font-size="10" fill="var(--mu)">'+lbl+'</text>';
  });

  var leg="";
  ser.forEach(function(k){
    var pts=ks.filter(function(d){return S.body[d][k]}).map(function(d){return[d,S.body[d][k]]}),vs=pts.map(function(x){return x[1]});
    var mn=k===pk?ymin:Math.min.apply(0,vs),mx=k===pk?ymax:Math.max.apply(0,vs),rg=(mx-mn)||1;
    var xy=pts.map(function(x){
      var xx=all.length===1?180:36+(pd(x[0]).getTime()-t0)/span*290;
      var yy=mx===mn?80:147-(x[1]-mn)/rg*132;
      return[xx.toFixed(1),yy.toFixed(1)];
    }),w=m[k]===2?3.5:2.5,op=hi&&m[k]!==2?.3:1;
    svg+='<polyline points="'+xy.map(function(q){return q.join(",")}).join(" ")+'" fill="none" stroke="'+MC[k][1]+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" opacity="'+op+'"/>'+xy.map(function(q){return'<circle cx="'+q[0]+'" cy="'+q[1]+'" r="3.5" fill="'+MC[k][1]+'" opacity="'+op+'"/>'}).join("");
    var dl=Math.round((vs[vs.length-1]-vs[0])*10)/10;
    leg+='<div class="row" style="opacity:'+op+'"><span><i style="display:inline-block;width:12px;height:12px;border-radius:4px;background:'+MC[k][1]+';margin-right:8px"></i>'+MC[k][0]+'</span><b>'+vs[0]+' → '+vs[vs.length-1]+' '+MC[k][2]+(vs.length>1?" ("+(dl>0?"+":"")+dl+")":"")+'</b></div>';
  });
  return h+svg+'</svg>'+leg;
}
function periodMacroStats(daysBack){
  var kSum=0,pSum=0,cSum=0,fSum=0,wSum=0,trCount=0,cnt=0;
  for(var i=0;i<daysBack;i++){
    var k=shift(today,-i),s=sum(k),dy=day(k);
    wSum+=(dy.water||0);
    trCount+=(dy.acts||[]).length;
    if(dy.items.length){cnt++;kSum+=s.kcal;pSum+=s.p;cSum+=s.c;fSum+=s.f}
  }
  return{cnt:cnt,kcal:cnt?kSum/cnt:0,p:cnt?pSum/cnt:0,c:cnt?cSum/cnt:0,f:cnt?fSum/cnt:0,waterAvg:wSum/daysBack,trCount:trCount};
}
function openImproveDialog(name,last){
 var old=document.getElementById("exerciseImproveDialog");if(old)old.remove();
 var dlg=document.createElement("dialog");dlg.id="exerciseImproveDialog";
 dlg.style.cssText="border:0;border-radius:20px;padding:0;background:var(--card);color:var(--ink);max-width:360px;width:calc(100% - 32px);box-shadow:0 20px 70px #0008";
 dlg.innerHTML='<form method="dialog" class="card" style="margin:0;padding:18px;border:1px solid var(--line)"><div class="top"><b>↗ Verbesserung · '+esc(name)+'</b><button class="ic" value="cancel" aria-label="Schließen">×</button></div><p class="mu" style="margin:0 0 12px">Aktuell: '+last.w+' kg · '+last.r+' Wiederholungen</p><div class="g"><div><label for="improve_w">Neues Gewicht (kg)</label><input id="improve_w" type="number" step="0.5" min="0" value="'+last.w+'"></div><div><label for="improve_r">Neue Wiederholungen</label><input id="improve_r" type="number" min="1" value="'+last.r+'"></div></div><div class="two" style="margin-top:14px"><button class="sec" value="cancel">Abbrechen</button><button class="pri" id="improve_save" value="default">Grundwert speichern</button></div></form>';
 document.body.appendChild(dlg);
 dlg.querySelector("form").addEventListener("submit",function(e){if(!e.submitter||e.submitter.id!=="improve_save")return;e.preventDefault();var nw=Math.max(0,+dlg.querySelector("#improve_w").value||0),nr=Math.max(1,+dlg.querySelector("#improve_r").value||1),found=(S.exercises||[]).filter(function(x){return x.n.toLowerCase()===name.toLowerCase()})[0];if(!found){found={id:"ex"+Date.now(),n:name,s:last.s,r:last.r,w:last.w};S.exercises.push(found)}found.w=nw;found.r=nr;found.s=last.s;S.plans.forEach(function(pl){pl.ex.forEach(function(ex){if(ex.n.toLowerCase()===name.toLowerCase()){ex.w=nw;ex.r=nr}})});save();dlg.close();showToast("Neuer Grundwert für "+name+" gespeichert.");render()});
 dlg.addEventListener("click",function(e){if(e.target===dlg)dlg.close()});dlg.showModal();
}
function trainingWeightChart(){
 var pg=prog(),names=Object.keys(pg).sort();
 if(!names.length)return'<p class="mu">Noch keine Trainingsgewichte vorhanden. Trage Krafttraining mit Übungen und Gewichten ein.</p>';
 var chosen=window._trainProgName&&pg[window._trainProgName]?window._trainProgName:names[0],arr=pg[chosen].slice(-20),vals=arr.map(function(x){return +x.w||0});
 var min=Math.min.apply(0,vals),max=Math.max.apply(0,vals);if(max===min){max+=1;min=Math.max(0,min-1)}
 var pts=vals.map(function(v,i){return(12+i*(296/Math.max(1,vals.length-1))).toFixed(1)+','+(116-(v-min)/(max-min)*94).toFixed(1)}).join(' ');
 var circles=vals.map(function(v,i){var x=12+i*(296/Math.max(1,vals.length-1)),y=116-(v-min)/(max-min)*94;return'<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="3.5" fill="var(--accent)"/>'}).join('');
 return'<label class="mu" for="train_prog_pick">Übung auswählen</label><select id="train_prog_pick" style="margin:6px 0 8px">'+names.map(function(n){return'<option value="'+esc(n)+'"'+(n===chosen?' selected':'')+'>'+esc(n)+'</option>'}).join('')+'</select><div class="mu" style="display:flex;justify-content:space-between"><span>'+min.toLocaleString("de-DE")+' kg</span><b>'+max.toLocaleString("de-DE")+' kg</b></div><svg viewBox="0 0 320 132" width="100%" role="img" aria-label="Verlauf der Trainingsgewichte"><path d="M10 22H310M10 69H310M10 116H310" stroke="var(--line)" stroke-width="1" fill="none"/><polyline points="'+pts+'" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'+circles+'</svg><div class="mu" style="display:flex;justify-content:space-between;font-size:11px"><span>'+dstr(arr[0].d)+'</span><span>'+dstr(arr[arr.length-1].d)+'</span></div>'+arr.slice().reverse().map(function(x){return'<div class="row" style="margin-top:5px"><span>'+dstr(x.d)+'<small>'+x.s+' Sätze × '+x.r+' Wdh.</small></span><b>'+x.w+' kg</b></div>'}).join('');
}
function vV(){
  var M=S.cfg.mods||{};
  var w7=periodMacroStats(7),m30=periodMacroStats(30);
  var dk=w7.kcal-m30.kcal,dp=w7.p-m30.p;
  var h='<h1 class="ttl">Fortschritt &amp; Statistik</h1>';
  if(M.weekStats!==false){
    h+='<section class="card"><div class="sh"><b>📊 Wochen- &amp; Monatsvergleich</b><span class="rmpill">Ø / Tag</span></div>';
    h+='<div class="cmp-grid">';
    h+='<div class="rcard" style="margin-bottom:0"><div class="sh"><span class="rtitle">Letzte 7 Tage (Woche)</span><span class="rmpill">🔥 '+fmt(w7.kcal)+' kcal</span></div><small class="mu" style="display:block;margin-top:3px">'+w7.cnt+' von 7 Tagen aktiv · '+w7.trCount+'× Sport</small><div class="rmacros"><span class="rmpill p">P '+fmt(w7.p)+' g</span><span class="rmpill c">KH '+fmt(w7.c)+' g</span><span class="rmpill f">F '+fmt(w7.f)+' g</span><span class="rmpill" style="background:rgba(33,150,243,.14);color:#7CC4FA;border-color:rgba(33,150,243,.32)">💧 '+fmt(w7.waterAvg)+' ml</span></div></div>';
    h+='<div class="rcard" style="margin-bottom:0"><div class="sh"><span class="rtitle">Letzte 30 Tage (Monat)</span><span class="rmpill">🔥 '+fmt(m30.kcal)+' kcal</span></div><small class="mu" style="display:block;margin-top:3px">'+m30.cnt+' von 30 Tagen aktiv · '+m30.trCount+'× Sport</small><div class="rmacros"><span class="rmpill p">P '+fmt(m30.p)+' g</span><span class="rmpill c">KH '+fmt(m30.c)+' g</span><span class="rmpill f">F '+fmt(m30.f)+' g</span><span class="rmpill" style="background:rgba(33,150,243,.14);color:#7CC4FA;border-color:rgba(33,150,243,.32)">💧 '+fmt(m30.waterAvg)+' ml</span></div></div>';
    h+='</div>';
    if(w7.cnt&&m30.cnt){
      h+='<div class="rmacros" style="margin-top:10px"><span class="rmpill">Trend 7d vs. 30d: '+(dk>=0?"+":"")+fmt(dk)+' kcal</span><span class="rmpill p">'+(dp>=0?"+":"")+fmt(dp)+' g Protein</span></div>';
    }
    h+='</section>';
  }
  var pt=S.ui.progressTab||"body";
  h+='<section class="card"><div class="sh"><b>📈 Verlauf</b><span class="vit-badge">Verlauf</span></div><div class="seg"><button data-a="ptab" data-v="training" class="'+(pt==="training"?"on":"")+'">Trainingsgewichte</button><button data-a="ptab" data-v="body" class="'+(pt==="body"?"on":"")+'">Körpermaße</button></div>'+(pt==="training"?trainingWeightChart():chart2())+'</section>';
  if(M.bodyMeasures!==false){
    h+='<section class="card"><div class="sh"><b>📏 Einzelne Maße eintragen</b><span class="rmpill">cm / kg</span></div><div class="g" style="margin-top:10px"><div><label for="b_d">Datum</label><input id="b_d" type="date" value="'+today+'" max="'+today+'"></div>';
    BF.forEach(function(f){h+='<div><label for="b_'+f[0]+'">'+f[1]+'</label><input id="b_'+f[0]+'" type="number" step="0.1" inputmode="decimal"></div>'});
    h+='</div><p class="err" id="bm"></p><button class="pri" data-a="sb" style="margin-top:8px">Speichern</button></section><section class="card"><b>Letzte Messungen</b>';
    var ks=Object.keys(S.body).sort().reverse().slice(0,8);if(!ks.length)h+='<p class="mu">Noch keine Messungen.</p>';
    ks.forEach(function(k){var b=S.body[k];h+='<div class="row"><span>'+dstr(k)+'<small>'+BF.filter(function(f){return b[f[0]]}).map(function(f){return f[1].split(" ")[0]+" "+b[f[0]]}).join(" · ")+'</small></span><button data-a="db" data-v="'+k+'" aria-label="Löschen">×</button></div>'});
    h+='</section>';
  }

  if(M.photos!==false){
    var phList=S.progressPhotos||[];
    var pType=window._pphotoType||"Zwischenstand";
    var pView=window._pphotoView||"all";
    var filteredPh=phList.filter(function(x){return pView==="all"||x.type===pView});

    h+='<section class="card"><div class="sh"><b>📸 Fortschrittsfotos</b><span class="rmpill">'+phList.length+'</span></div>';
    h+='<p class="mu" style="margin:6px 0 10px">Wähle Ansicht (Vorn / Seite / Hinten) und Stand, nimm direkt über HTTPS ein Foto auf oder füge ein Bild ein. Deine Fotos bleiben lokal im Browser-Speicher (IndexedDB) und sind im JSON-Export enthalten.</p>';
h+='<div class="g" style="margin-bottom:8px">';
h+='<div><label for="pp_date">Datum</label><input id="pp_date" type="date" value="'+esc(window._pphotoDate||today)+'" max="'+today+'"></div>';
h+='<div><label for="pp_type">Stand</label><select id="pp_type"><option value="Vorher"'+(pType==="Vorher"?" selected":"")+'>Vorher</option><option value="Zwischenstand"'+(pType==="Zwischenstand"?" selected":"")+'>Zwischenstand</option><option value="Nachher"'+(pType==="Nachher"?" selected":"")+'>Nachher</option></select></div>';
h+='</div>';
h+='<div class="chips" style="margin-bottom:10px">';
[["front","Vorn"],["side","Seite"],["back","Hinten"]].forEach(function(ang){
  var on=(window._pphotoAngle||"front")===ang[0];
  h+='<button type="button" data-a="ppangle" data-v="'+ang[0]+'" class="'+(on?"on":"")+'">'+ang[1]+'</button>';
});
h+='</div>';
h+='<input id="pp_note" placeholder="Kurze Notiz (optional, z. B. Morgen nach dem Aufstehen)" value="'+esc(window._pphotoNote||"")+'" style="margin-bottom:8px">';
h+='<div class="two">';
h+='<button type="button" class="sec" data-a="ppcam">📷 Foto aufnehmen</button>';
h+='<button type="button" class="sec" data-a="ppfile">🖼️ Bild einfügen</button>';
h+='</div>';
h+='<input id="pp_file_inp" type="file" accept="image/*" hidden>';
h+='<div id="pp_cam_box" hidden style="margin-top:10px;background:var(--bg);border:1px solid var(--line);border-radius:14px;padding:10px">';
h+='<video id="pp_vid" playsinline muted style="width:100%;border-radius:10px;background:#000"></video>';
h+='<canvas id="pp_cv" hidden></canvas>';
h+='<div class="two" style="margin-top:8px"><button type="button" class="pri" data-a="ppsnap" style="min-height:42px">📸 Auslösen &amp; speichern</button><button type="button" class="sec" data-a="ppcamstop" style="min-height:42px">Abbrechen</button></div>';
h+='</div>';
h+='<p class="err" id="pp_msg" role="status"></p>';

if(phList.length){
  h+='<div class="chips" style="margin:10px 0">';
  [["all","Alle"],["Vorher","Vorher"],["Zwischenstand","Zwischenstand"],["Nachher","Nachher"]].forEach(function(flt){
    h+='<button type="button" data-a="ppfilter" data-v="'+flt[0]+'" class="'+(pView===flt[0]?"on":"")+'">'+flt[1]+'</button>';
  });
  h+='</div>';
  if(!filteredPh.length){
    h+='<p class="mu">Keine Fotos in dieser Kategorie.</p>';
  }else{
    h+='<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(135px,1fr));gap:10px;margin-top:8px">';
    var angLab={front:"Vorn",side:"Seite",back:"Hinten"};
    filteredPh.slice().reverse().forEach(function(item){
      h+='<div style="background:var(--bg);border:1px solid var(--line);border-radius:14px;padding:8px;display:flex;flex-direction:column;gap:6px">';
      h+='<img data-phid="'+esc(item.id)+'" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" alt="'+esc(item.type+" "+angLab[item.angle])+'" style="width:100%;height:140px;object-fit:cover;border-radius:10px;display:block;background:var(--line)">';
      h+='<div style="font-size:12px"><b>'+esc(item.type)+' · '+esc(angLab[item.angle]||item.angle)+'</b><div class="mu">'+esc(dstr(item.d))+'</div>'+(item.note?'<div class="mu" style="margin-top:2px">'+esc(item.note)+'</div>':'')+'</div>';
      h+='<button type="button" class="sec" data-a="ppdel" data-v="'+esc(item.id)+'" style="min-height:32px;font-size:12px;color:#FCA5A5;border-color:var(--line)">Löschen</button>';
      h+='</div>';
    });
    h+='</div>';
  }
  }else{
    h+='<p class="mu" style="margin:8px 0 0">Noch keine Fortschrittsfotos gespeichert.</p>';
  }
  h+='</section>';
  }
  return h;}

/* Rezepte */

function recMode(){var m=(S.goals&&S.goals.mode)||"Individuell";return m==="Reverse"?"Erhaltung":m}
/* Zielgröße einer Mahlzeit je nach Modus & offenen kcal */
function recTarget(openKcal){
  var mode=recMode(),o=Math.max(0,openKcal),lo,hi,t;
  if(mode==="Diät"){lo=300;hi=600;t=Math.min(hi,Math.max(lo,o*0.5))}
  else if(mode==="Aufbau"){lo=900;hi=Math.max(1600,Math.round(o*0.5));t=Math.min(hi,Math.max(lo,o*0.4))}
  else{lo=450;hi=900;t=Math.min(hi,Math.max(lo,o*0.4))}
  var capped=false;
  if(o<t){t=Math.max(150,o);capped=true}
  return{t:Math.round(t/10)*10,lo:lo,hi:hi,open:o,capped:capped,mode:mode};
}
function recRangeLabel(){var m=recMode();return m==="Diät"?"300–600 kcal":m==="Aufbau"?"ab 900 kcal":"450–900 kcal"}
function fmtQty(q,u){
  if(u==="g"||u==="ml"){var r=q<30?Math.round(q):Math.round(q/5)*5;return Math.max(1,r)+" "+u}
  var v=Math.round(q*2)/2;if(v<0.5)v=0.5;
  if(u==="Stk"&&v>=2)v=Math.round(v);
  var s=(v===0.5?"½":(v%1?Math.floor(v)+"½":String(v)));
  if(u==="Stk")return s+" ×";
  if(u==="Scheibe")return s+(v>1?" Scheiben":" Scheibe");
  return s+" "+u;
}
function scaleIng(ing,factor){return ing.map(function(x){if(typeof x==="string")return x;return x[0]==null?x[2]:fmtQty(x[0]*factor,x[1])+" "+x[2]})}
function scaledRecipe(r,openKcal,variation){
  var T=recTarget(openKcal),kc=T.t*(variation||1);
  if(!T.capped)kc=Math.min(T.hi,Math.max(T.lo,kc));if(T.open>0)kc=Math.min(kc,Math.max(150,T.open));
  kc=Math.max(150,Math.round(kc/10)*10);
  var factor=kc/Math.max(1,r.baseKcal);
  return{id:r.id,n:r.n,cat:r.cat,factor:factor,kcal:kc,p:Math.round(r.p*factor),c:Math.round(r.c*factor),f:Math.round(r.f*factor),ing:scaleIng(r.ing,factor),steps:r.steps,src:"base"};
}
function dailyRecipesForUser(openKcal){
  var T=recTarget(openKcal);
  /* Rezepte bevorzugen, deren Grundportion nahe am Ziel liegt (wenig Skalierung = realistische Mengen) */
  var ranked=BASE_RECIPES.map(function(r){return{r:r,d:Math.abs(Math.log(T.t/r.baseKcal))}}).sort(function(a,b){return a.d-b.d});
  var pool=ranked.filter(function(x){return x.d<0.55}).map(function(x){return x.r});
  if(pool.length<6)pool=ranked.slice(0,Math.max(6,pool.length)).map(function(x){return x.r});
  var daySeed=Math.floor(pd(cur).getTime()/86400000)+(window._recShuffle||0);
  var start=Math.abs(daySeed)%pool.length,out=[],VAR=[1,0.92,1.08,0.96,1.04];
  for(var i=0;i<Math.min(5,pool.length);i++)out.push(scaledRecipe(pool[(start+i)%pool.length],openKcal,VAR[i]));
  return out;
}
/* Gespeicherte Rezepte */
function savedRecs(){S.savedRecipes=S.savedRecipes||[];return S.savedRecipes}
function isRecSaved(id){return savedRecs().some(function(x){return x.id===id})}
function toggleRecSave(obj){
  var L=savedRecs(),i=-1;L.forEach(function(x,j){if(x.id===obj.id)i=j});
  if(i>=0){L.splice(i,1);save();showToast("Rezept aus Favoriten entfernt.");return false}
  L.unshift({id:obj.id,n:obj.n,cat:obj.cat||"",kcal:Math.round(+obj.kcal||0),p:Math.round(+obj.p||0),c:Math.round(+obj.c||0),f:Math.round(+obj.f||0),ing:(obj.ing||[]).slice(),steps:(obj.steps||[]).slice(),src:obj.src||"base",ts:Date.now()});
  save();showToast("⭐ Rezept gespeichert – auch im Essen-Menü unter „Rezepte“.");return true;
}
function curMealByTime(){var h=new Date().getHours();return h<10?"f":h<15?"m":h<21?"a":"s"}
function addRecipeToDay(rec,meal){
  meal=meal||curMealByTime();
  wr(cur).items.push({id:Date.now()+Math.random(),n:rec.n,m:meal,a:1,u:"Portion",kcal:Math.round(+rec.kcal||0),p:+rec.p||0,c:+rec.c||0,f:+rec.f||0,fi:0,su:0,sa:0,recipe:1});
  save();var mn=MN.filter(function(x){return x[0]===meal})[0];showToast("🍽️ "+rec.n+" bei "+(mn?mn[1]:"Mahlzeit")+" eingetragen.");
}
function recIdFromTitle(t){var h=0;for(var i=0;i<t.length;i++){h=(h*31+t.charCodeAt(i))|0}return"ki_"+Math.abs(h).toString(36)}
function parseAiRecipes(raw){
  if(!raw||raw.indexOf("TITEL:")<0)return[];
  return raw.split(/===REZEPT===/i).map(function(b){return b.trim()}).filter(function(b){return/TITEL:/i.test(b)}).map(function(blk){
    var getVal=function(key){var m=blk.match(new RegExp("^"+key+":\\s*(.+)$","im"));return m?m[1].trim():""};
    var num=function(s){var m=String(s).replace(",",".").match(/[\d.]+/);return m?Math.round(parseFloat(m[0])):0};
    var title=getVal("TITEL")||"Rezeptvorschlag";
    var zMatch=blk.match(/ZUTATEN:\s*([\s\S]*?)(?=ZUBEREITUNG:|$)/i);
    var sMatch=blk.match(/ZUBEREITUNG:\s*([\s\S]*)$/i);
    return{id:recIdFromTitle(title),n:title,cat:"KI-Rezept",src:"ki",kcal:num(getVal("KCAL")),p:num(getVal("PROTEIN")),c:num(getVal("KH")),f:num(getVal("FETT")),
      ing:zMatch?zMatch[1].split("\n").map(function(x){return x.replace(/^[-•*]\s*/,"").trim()}).filter(Boolean):[],
      steps:sMatch?sMatch[1].split("\n").map(function(x){return x.replace(/^\d+[.)]\s*/,"").trim()}).filter(Boolean):[]};
  });
}
var STAR_SVG='<svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>';
function recActions(obj,kind,key){
  var saved=isRecSaved(obj.id);
  if(obj.src==="own")return'<div class="ract"><button type="button" class="rbtn" data-a="rbedit" data-v="'+esc(key)+'">✎ Bearbeiten</button><button type="button" class="rbtn" data-a="rbdelrec" data-v="'+esc(key)+'">Löschen</button><button type="button" class="rbtn pri2" data-a="recadd" data-k="'+kind+'" data-v="'+esc(key)+'">+ Eintragen</button></div>';
  return'<div class="ract"><button type="button" class="rbtn'+(saved?' on':'')+'" data-a="recfav" data-k="'+kind+'" data-v="'+esc(key)+'">'+STAR_SVG+(saved?'Gespeichert':'Speichern')+'</button><button type="button" class="rbtn pri2" data-a="recadd" data-k="'+kind+'" data-v="'+esc(key)+'">+ Eintragen</button></div>';
}
function recBody(o){
  return(o.ing.length?'<b style="font-size:14px;color:var(--o)">Zutaten</b><ul style="margin:6px 0 12px;padding-left:18px">'+o.ing.map(function(x){return'<li style="margin-bottom:4px">'+esc(x)+'</li>'}).join("")+'</ul>':'')+(o.steps.length?'<b style="font-size:14px;color:var(--o)">Zubereitung</b><ol style="margin:6px 0 0;padding-left:18px">'+o.steps.map(function(x){return'<li style="margin-bottom:4px">'+esc(x)+'</li>'}).join("")+'</ol>':'');
}
function recPills(o){return'<div class="rmacros"><span class="rmpill">🔥 '+fmt(o.kcal)+' kcal</span><span class="rmpill p">P '+o.p+'g</span><span class="rmpill c">KH '+o.c+'g</span><span class="rmpill f">F '+o.f+'g</span></div>'}
function renderAiRecipeCards(raw){
  if(!raw)return'<p class="mu" style="margin:0">Hier erscheinen deine individuellen KI-Rezeptvorschläge.</p>';
  var L=parseAiRecipes(raw);L.forEach(function(o){sanitizeDeep(o)});
  if(!L.length)return'<pre style="white-space:pre-wrap">'+esc(raw)+'</pre>';
  return L.map(function(o,i){
    return'<div class="rcard"><div class="sh"><span class="rtitle">'+esc(o.n)+'</span></div>'+recPills(o)+'<div style="margin-top:10px">'+recBody(o)+'</div>'+recActions(o,"ai",i)+'</div>';
  }).join("");
}

/* Eigene Rezepte mit automatischer Nährwertberechnung */
var RB_K=["kcal","p","c","f","fi","su","sa"];
function rbCand(q){
  var out=[];if(!q||q.trim().length<2)return out;
  Object.keys(S.products||{}).forEach(function(k){var p=S.products[k];if(p&&p.n){var sc=foodMatch(p.n,q);if(sc)out.push({k:k,n:p.n,sc:sc+1,p:p})}});
  FOOD_DB.forEach(function(d){var sc=foodMatch(d.n,q);if(sc)out.push({k:"db:"+d.id,n:d.n,sc:sc,p:d})});
  return out.sort(function(a,b){return b.sc-a.sc||a.n.length-b.n.length}).slice(0,7);
}
function rbCalc(R){var t={};RB_K.forEach(function(k){t[k]=0});(R.items||[]).forEach(function(it){var p=prodOf(it.k)||it.nut||{};var fct=(parseFloat(it.g)||0)/100;RB_K.forEach(function(k){t[k]+=(parseFloat(p[k])||0)*fct})});var por=Math.max(1,parseInt(R.por,10)||1),pp={};RB_K.forEach(function(k){pp[k]=t[k]/por});return{tot:t,pp:pp,por:por}}
function rbSumHtml(R){var c=rbCalc(R),pp=c.pp;return'<div class="rbsum"><div><small class="mu">Gesamt</small><b>'+fmt(Math.round(c.tot.kcal))+' kcal</b></div><div><small class="mu">Pro Portion ('+c.por+')</small><b style="color:var(--o)">'+fmt(Math.round(pp.kcal))+' kcal</b></div></div><div class="rmacros"><span class="rmpill p">P '+fmt(Math.round(pp.p))+'g</span><span class="rmpill c">KH '+fmt(Math.round(pp.c))+'g</span><span class="rmpill f">F '+fmt(Math.round(pp.f))+'g</span><span class="rmpill">Ballast '+fmt(Math.round(pp.fi))+'g</span></div>'}
function rbResHtml(q){var L=rbCand(q);if(!q||q.trim().length<2)return'';if(!L.length)return'<p class="mu" style="margin:6px 0">Nichts gefunden. Lege das Produkt zuerst im Essen-Menü an (z. B. per Barcode), dann ist es hier auffindbar.</p>';return L.map(function(x){var u=x.p.u==="ml"?"ml":"g";return'<button type="button" class="rbres" data-a="rbadd" data-v="'+esc(x.k)+'"><span><b>'+esc(x.n)+'</b><small class="mu">'+fmt(Math.round(+x.p.kcal||0))+' kcal / 100 '+u+'</small></span><span class="plus" aria-hidden="true">+</span></button>'}).join("")}
function rbCard(){
  var R=window._rb;
  if(!R)return'<section class="card"><div class="sh"><b style="font-size:16px">📖 Eigene Rezepte</b><button type="button" class="pri" data-a="rbnew" style="min-height:40px;padding:0 14px;background:var(--o);width:auto">+ Neues Rezept</button></div><p class="mu" style="margin:6px 0 0">Stell dein Rezept aus der Lebensmittel-Datenbank und deinen gespeicherten Produkten zusammen. Kalorien und Makros pro Portion werden automatisch berechnet.</p></section>';
  var h='<section class="card rbcard"><div class="sh"><b style="font-size:16px;color:var(--o)">📖 '+(R.id?'Rezept bearbeiten':'Neues Rezept')+'</b><button type="button" class="ic" data-a="rbx" aria-label="Rezept-Editor schließen" style="width:40px;height:40px">×</button></div>';
  h+='<label class="rbl" for="rb_n">Name</label><input id="rb_n" maxlength="80" value="'+esc(R.n||"")+'" placeholder="z. B. Overnight Oats mit Beeren">';
  h+='<label class="rbl" for="rb_por">Portionen</label><div class="rbpor"><button type="button" data-a="rbpor" data-v="-1" aria-label="Eine Portion weniger">−</button><input id="rb_por" type="number" inputmode="numeric" min="1" max="50" value="'+esc(R.por||1)+'" aria-label="Anzahl Portionen"><button type="button" data-a="rbpor" data-v="1" aria-label="Eine Portion mehr">+</button></div>';
  h+='<label class="rbl" for="rb_q">Zutat hinzufügen</label><input id="rb_q" type="search" placeholder="Suchen, z. B. Haferflocken" autocomplete="off" value="'+esc(window._rbq||"")+'"><div id="rb_res">'+rbResHtml(window._rbq||"")+'</div>';
  h+='<div id="rb_items">';
  if(!R.items.length)h+='<p class="mu" style="margin:8px 0">Noch keine Zutaten.</p>';
  R.items.forEach(function(it,i){var p=prodOf(it.k)||{},u=p.u==="ml"?"ml":"g";h+='<div class="rbit"><span class="rbn">'+esc(it.n)+'<small class="mu">'+fmt(Math.round((+p.kcal||0)*(parseFloat(it.g)||0)/100))+' kcal</small></span><input type="number" inputmode="decimal" min="0" data-rbg="'+i+'" value="'+esc(it.g)+'" aria-label="Menge '+esc(it.n)+' in '+u+'"><span class="mu rbu">'+u+'</span><button type="button" class="tlist-del" data-a="rbdel" data-v="'+i+'" aria-label="'+esc(it.n)+' entfernen">×</button></div>'});
  h+='</div><div id="rb_sum">'+rbSumHtml(R)+'</div>';
  h+='<label class="rbl" for="rb_steps">Zubereitung (optional, ein Schritt pro Zeile)</label><textarea id="rb_steps" rows="4" maxlength="3000" placeholder="1. Haferflocken mit Milch mischen …">'+esc(R.steps||"")+'</textarea>';
  h+='<div class="two" style="margin-top:12px"><button type="button" class="sec" data-a="rbx">Abbrechen</button><button type="button" class="pri" data-a="rbsave" style="background:var(--o)">Rezept speichern</button></div></section>';
  return h;
}
function rbSave(){
  var R=window._rb;if(!R)return;R.n=($("rb_n").value||"").trim();R.steps=$("rb_steps").value||"";R.por=Math.max(1,parseInt($("rb_por").value,10)||1);
  if(!R.n){showToast("Gib dem Rezept einen Namen.",true);$("rb_n").focus();return}
  if(!R.items.length){showToast("Füge mindestens eine Zutat hinzu.",true);$("rb_q").focus();return}
  var c=rbCalc(R),pp=c.pp,id=R.id||("own_"+Date.now());
  var rec={id:id,n:R.n.slice(0,80),cat:"Eigenes Rezept · "+c.por+" "+(c.por===1?"Portion":"Portionen"),src:"own",kcal:Math.round(pp.kcal),p:Math.round(pp.p),c:Math.round(pp.c),f:Math.round(pp.f),fi:Math.round(pp.fi*10)/10,su:Math.round(pp.su*10)/10,sa:Math.round(pp.sa*100)/100,
    ing:R.items.map(function(it){var p=prodOf(it.k)||{};return fmt(parseFloat(it.g)||0)+" "+(p.u==="ml"?"ml":"g")+" "+it.n}),
    steps:R.steps.split("\n").map(function(x){return x.replace(/^\d+[.)]\s*/,"").trim()}).filter(Boolean),
    own:{por:c.por,items:R.items.map(function(it){return{k:it.k,n:it.n,g:parseFloat(it.g)||0}})},ts:Date.now()};
  var L=savedRecs(),ix=-1;L.forEach(function(x,j){if(x.id===id)ix=j});if(ix>=0)L[ix]=rec;else L.unshift(rec);
  window._rb=null;window._rbq="";window._selSavedRec=id;save();showToast("📖 „"+rec.n+"“ gespeichert – "+rec.kcal+" kcal pro Portion.");
}
function vR(){
  var t=sum(cur),g=S.goals;
  var remK=Math.max(0,Math.round(g.kcal-t.kcal));
  var remP=Math.max(0,Math.round(g.p-t.p)),remC=Math.max(0,Math.round(g.c-t.c)),remF=Math.max(0,Math.round(g.f-t.f));
  var T=recTarget(remK),selId=window._selBaseRec||"",selObj=null;
  var todaysList=dailyRecipesForUser(remK);window._todayRecs=todaysList;
  var listHtml=todaysList.map(function(sc){
    var active=sc.id===selId;if(active)selObj=sc;
    return'<button type="button" class="rlist-btn'+(active?' on':'')+'" data-a="pickrec" data-v="'+sc.id+'"><div style="min-width:0;flex:1"><div class="rtitle" style="font-size:16px">'+(isRecSaved(sc.id)?'<span style="color:#FFC107">★</span> ':'')+esc(sc.n)+'</div><small class="mu" style="display:block;margin-top:2px">'+esc(sc.cat)+'</small>'+recPills(sc)+'</div><span style="color:var(--o);font-weight:800;font-size:18px">'+(active?'▲':'›')+'</span></button>'+(active?'<div class="rcard" style="margin-top:-2px">'+'<div class="mu" style="margin:0 0 10px">Mengen skaliert auf '+fmt(sc.kcal)+' kcal (Ziel „'+esc(g.mode)+'“, offen '+fmt(remK)+' kcal)</div>'+recBody(sc)+recActions(sc,"base",sc.id)+'</div>':'');
  }).join("");
  var hint=T.capped?'Du hast nur noch <b style="color:var(--o)">'+fmt(remK)+' kcal</b> offen – die Vorschläge sind entsprechend klein.':'Passend zu „'+esc(g.mode)+'“ ('+recRangeLabel()+' pro Mahlzeit) und deinen offenen <b style="color:var(--o)">'+fmt(remK)+' kcal</b> · P '+remP+'g · K '+remC+'g · F '+remF+'g.';
  var SV=savedRecs(),selSv=window._selSavedRec||"";
  var savedHtml='<section class="card"><div class="sh"><b style="font-size:16px">⭐ Gespeicherte Rezepte</b><span class="chip" style="margin:0;border-color:rgba(242,107,58,.4);color:var(--o);min-height:28px;display:inline-flex;align-items:center">'+SV.length+'</span></div>'+(SV.length?SV.map(function(o){var on=o.id===selSv;return'<button type="button" class="rlist-btn'+(on?' on':'')+'" data-a="picksv" data-v="'+esc(o.id)+'"><div style="min-width:0;flex:1"><div class="rtitle" style="font-size:16px">'+esc(o.n)+'</div><small class="mu" style="display:block;margin-top:2px">'+(o.src==="ki"?"✨ KI-Rezept":o.src==="own"?"📖 "+esc(o.cat):esc(o.cat))+'</small>'+recPills(o)+'</div><span style="color:var(--o);font-weight:800;font-size:18px">'+(on?'▲':'›')+'</span></button>'+(on?'<div class="rcard" style="margin-top:-2px">'+recBody(o)+recActions(o,"saved",o.id)+'</div>':'')}).join(""):'<p class="mu" style="margin:6px 0 0">Noch keine Rezepte gespeichert. Tippe bei einem Rezept auf „Speichern“.</p>')+'</section>';
  return'<h1 class="ttl" style="color:var(--o)">Rezepte</h1><section class="card"><div class="sh"><b style="font-size:16px">Tages-Vorschläge</b><div style="display:flex;gap:6px;align-items:center"><span class="chip" style="margin:0;border-color:rgba(242,107,58,.4);color:var(--o);min-height:34px;display:inline-flex;align-items:center">'+esc(g.mode)+'</span><button type="button" class="sec" data-a="shufrec" style="min-height:34px;padding:0 10px;font-size:12px" title="Andere Vorschläge mischen">↻ Neu</button></div></div><p class="mu" style="margin:6px 0 10px">'+hint+'</p>'+listHtml+'</section>'+savedHtml+rbCard()+'<section class="card"><div class="sh"><b style="font-size:16px;color:var(--o)">✨ Individuell mit KI &amp; Wünschen</b><span class="vit-badge">'+(smp?'KI aktiv':'API-Key nötig')+'</span></div><p class="mu" style="margin:6px 0 0">Erstellt frische Rezepte per KI mit ca. <b>'+fmt(T.t)+' kcal</b> pro Portion – abgestimmt auf deinen Modus (<b>'+esc(g.mode)+'</b>) und deine offenen Werte ('+fmt(remK)+' kcal, P '+remP+' g, K '+remC+' g, F '+remF+' g).</p><textarea id="rw" rows="3" placeholder="Wünsche, z. B. schnell, vegetarisch, wenig Zutaten" style="margin-top:8px">'+esc(window._rw||"")+'</textarea><button class="pri" data-a="rec" style="margin-top:10px;background:var(--o)">KI-Rezepte generieren</button></section><section class="card" id="ro">'+renderAiRecipeCards(recOut)+'</section>';
}
function recByKind(kind,key){
  if(kind==="base")return(window._todayRecs||[]).filter(function(x){return x.id===key})[0];
  if(kind==="ai")return parseAiRecipes(recOut)[+key];
  return savedRecs().filter(function(x){return x.id===key})[0];
}

/* Noten (Screenshot 2: Notan Look + Klausur-Countdown + Abi-Rechner) */
function savg(sj,hj){var G=S.grades,it=sj.items.filter(function(x){return x.lv===G.level&&(G.level!=="ober"||!hj||x.h===hj)});if(!it.length)return null;
var K=it.filter(function(x){return x.t==="K"}),O=it.filter(function(x){return x.t!=="K"}),m=function(a){return a.reduce(function(s,x){return s+x.v},0)/a.length},wk=(G.wk==null?50:G.wk)/100;
return K.length&&O.length?wk*m(K)+(1-wk)*m(O):m(it)}
function f1(n){return n.toLocaleString("de-DE",{minimumFractionDigits:1,maximumFractionDigits:1})}
function gradeCol(v,ob){
  if(v==null)return"#3F3F46";
  if(ob)return v>=11?"#65A30D":v>=7?"#CA8A04":v>=5?"#EA580C":"#DC2626";
  return v<=2.4?"#65A30D":v<=3.4?"#CA8A04":v<=4.4?"#EA580C":"#DC2626";
}
function subIcon(n){
  var s=n.toLowerCase();
  if(s.indexOf("musik")>=0)return"🎵";
  if(s.indexOf("sport")>=0)return"🏋️";
  if(s.indexOf("wirt")>=0||s.indexOf("pw")>=0||s.indexOf("soz")>=0)return"💲";
  if(s.indexOf("mathe")>=0)return"📐";
  if(s.indexOf("bio")>=0)return"🧬";
  if(s.indexOf("chem")>=0)return"🧪";
  if(s.indexOf("phys")>=0)return"⚛️";
  if(s.indexOf("info")>=0)return"💻";
  if(s.indexOf("gesch")>=0)return"🏛️";
  if(s.indexOf("kunst")>=0)return"🎨";
  if(s.indexOf("deutsch")>=0||s.indexOf("engl")>=0||s.indexOf("span")>=0||s.indexOf("franz")>=0||s.indexOf("lat")>=0)return"💬";
  return"📘";
}
function upcomingExams(){
  var list=[];
  Object.keys(S.entries).forEach(function(k){
    if(k>=today)(S.entries[k]||[]).forEach(function(e){
      if(/klausur|arbeit|test|prüfung|abi/i.test(e.t)){
        var diff=Math.round((pd(k)-pd(today))/86400000);
        list.push({d:k,t:e.t,inDays:diff});
      }
    });
  });
  return list.sort(function(a,b){return a.d.localeCompare(b.d)});
}
function gSort(arr,ob,key){return arr.slice().sort(function(a,b){var x=key(a),y=key(b);if(x==null&&y==null)return 0;if(x==null)return 1;if(y==null)return -1;return ob?y-x:x-y})}
function gBack(lbl,act){return'<button type="button" class="gback" data-a="'+act+'" aria-label="Zurück"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>'+lbl+'</button>'}
function vNsub(sj){
  var G=S.grades,ob=G.level==="ober",TN={K:"Klausur",M:"Mündlich",S:"Sonstiges"},gt=window._gT||"M";
  var all=sj.items.filter(function(y){return y.lv===G.level});
  var a=savg(sj,0);
  var h='<div class="sh" style="margin:6px 0 10px">'+gBack("Noten","gback")+'<b style="font-size:20px;flex:1;text-align:center;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(sj.n)+'</b><span style="width:70px"></span></div>';
  h+='<div style="text-align:center;margin:0 0 12px"><div class="notan-ring" style="background:'+gradeCol(a,ob)+'">'+(a==null?"–":f1(a))+'</div><span class="mu">'+all.length+' '+(all.length===1?"Note":"Noten")+(ob?" · Punkte":"")+'</span></div>';
  h+='<section class="card"><b>Note eintragen</b><div class="gtype" role="radiogroup" aria-label="Art der Note">'+[["M","Mündlich"],["K","Klausur"],["S","Sonstiges"]].map(function(o){return'<button type="button" role="radio" aria-checked="'+(gt===o[0])+'" class="'+(gt===o[0]?"on":"")+'" data-a="gtype" data-v="'+o[0]+'">'+o[1]+'</button>'}).join("")+'</div><div class="g" style="margin-top:10px"><input id="gv" type="number" step="any" inputmode="decimal" placeholder="'+(ob?"Punkte 0–15":"Note 1–6")+'" aria-label="Wert">'+(ob?'<select id="gh" aria-label="Halbjahr">'+[1,2,3,4].map(function(x){return'<option value="'+x+'"'+(x===(G.hj>=1&&G.hj<=4?G.hj:1)?" selected":"")+'>'+x+'. Halbjahr</option>'}).join("")+'</select>':'<button class="pri" data-a="gag" style="min-height:46px">Speichern</button>')+'</div>'+(ob?'<button class="pri" data-a="gag" style="margin-top:8px;width:100%">Speichern</button>':'')+'<p class="err" id="ge"></p></section>';
  h+='<section class="card"><b>Alle Noten</b><p class="mu" style="margin:2px 0 8px">Beste zuerst.</p>';
  if(!all.length)h+='<p class="mu">Noch keine Noten in diesem Fach.</p>';
  gSort(all,ob,function(y){return +y.v}).forEach(function(y){
    h+='<div class="mit"><span class="nbadge '+(y.t==="K"?"k":"")+'" style="font-size:15px;padding:3px 9px">'+y.v+'</span><span class="mn" style="margin-left:8px">'+TN[y.t]+'<small>'+(y.d?dstr(y.d):"")+(ob&&y.h?" · "+y.h+". Halbjahr":"")+'</small></span><button type="button" class="mx" data-a="gdg" data-s="'+sj.id+'" data-v="'+y.id+'" aria-label="Note '+y.v+' löschen">×</button></div>';
  });
  return h+'</section>';
}
function vNman(){
  var G=S.grades,h='<div class="sh" style="margin:6px 0 10px">'+gBack("Noten","gback")+'<b style="font-size:20px">Fächerliste</b><span style="width:70px"></span></div>';
  h+='<section class="card"><b>Fach hinzufügen</b><div class="g" style="margin-top:10px"><input id="gs" placeholder="Fach, z. B. Mathe" enterkeyhint="done"><button class="sec" data-a="gas">Hinzufügen</button></div></section>';
  h+='<section class="card"><b>Deine Fächer ('+G.subjects.length+')</b>';
  if(!G.subjects.length)h+='<p class="mu" style="margin:6px 0 0">Noch keine Fächer. Lege oben dein erstes Fach an.</p>';
  G.subjects.forEach(function(x){var n=x.items.length;h+='<div class="mit"><div class="notan-ic" style="width:34px;height:34px;margin-right:8px">'+subIcon(x.n)+'</div><span class="mn">'+esc(x.n)+'<small>'+n+' '+(n===1?"Note":"Noten")+'</small></span><button type="button" class="mx" data-a="gds" data-v="'+x.id+'" aria-label="Fach '+esc(x.n)+' löschen">×</button></div>'});
  h+='</section><section class="card"><label class="mu" for="gwk" style="display:block">Klausuranteil in %</label><input id="gwk" type="number" inputmode="numeric" value="'+(G.wk==null?50:G.wk)+'"><p class="mu" style="margin:6px 0 0">Wie stark Klausuren im Fachschnitt zählen (Rest = mündlich &amp; sonstiges).</p></section>';
  return h;
}
function vN(){
  var G=S.grades,ob=G.level==="ober",hj=ob?(G.hj==null?1:G.hj):0;
  if(window._gMan)return vNman();
  if(window._gSub){var sjo=G.subjects.filter(function(x){return String(x.id)===String(window._gSub)})[0];if(sjo)return vNsub(sjo);window._gSub=null}
  var h='<div class="sh" style="margin:6px 0 10px"><div style="display:flex;align-items:center;gap:8px"><span style="color:var(--accent);font-size:24px;font-weight:800">Ø</span><b style="font-size:24px">Noten</b></div><div class="chips" style="margin:0"><button data-a="gl" data-v="unter" class="'+(ob?"":"on")+'" style="min-height:34px;padding:0 10px;font-size:12px">1–6</button><button data-a="gl" data-v="ober" class="'+(ob?"on":"")+'" style="min-height:34px;padding:0 10px;font-size:12px">0–15</button></div></div>';

  /* Klausur-Countdown aus dem Kalender */
  var exs=upcomingExams();
  if(exs.length){
    h+='<section class="card" style="padding:12px 14px"><b style="font-size:14px">⏳ Klausur-Countdown (aus Kalender)</b>';
    exs.slice(0,3).forEach(function(x){
      h+='<div class="row" style="margin:6px 0 0;background:var(--bg)"><span>'+esc(x.t)+'<small>'+dstr(x.d)+'</small></span><b style="color:var(--ok)">'+(x.inDays===0?"Heute!":x.inDays===1?"Morgen":"in "+x.inDays+" Tagen")+'</b></div>';
    });
    h+='</section>';
  }

  /* Abi-Rechner Ansicht (hj === 5) */
  if(ob&&hj===5){
    var A=G.abi||{};
    var selOpt=function(val){return'<option value="">– Fach wählen –</option>'+G.subjects.map(function(s){return'<option value="'+s.id+'"'+(String(s.id)===String(val)?" selected":"")+'>'+esc(s.n)+'</option>'}).join("")};
    var getSubAvg=function(id){var s=G.subjects.filter(function(x){return String(x.id)===String(id)})[0];return s?savg(s,0):null};
    var p1=getSubAvg(A.lk1),p2=getSubAvg(A.lk2),p3=getSubAvg(A.p3),p4=getSubAvg(A.p4),p5=getSubAvg(A.p5);
    var allAvgs=G.subjects.map(function(s){return savg(s,0)}).filter(function(v){return v!=null});
    var meanAll=allAvgs.length?allAvgs.reduce(function(a,b){return a+b},0)/allAvgs.length:0;
    var block1=Math.round(meanAll*40);
    var pList=[p1,p2,p3,p4,p5].filter(function(v){return v!=null});
    var block2=pList.length?Math.round((pList.reduce(function(a,b){return a+b},0)/pList.length)*20):0;
    var abiPts=block1+block2;
    var abiGrade=abiPts>=300?Math.max(1.0,Math.min(4.0,17/3 - abiPts/180)):null;

    h+='<section class="card" style="text-align:center"><div class="notan-ring" style="background:'+(abiPts>=300?"#65A30D":"#3F3F46")+'">'+(abiGrade?f1(abiGrade):"–")+'</div><b>Voraussichtlicher Abischnitt</b><p class="mu" style="margin:4px 0 0">Geschätzt: '+abiPts+' / 900 Punkte (Block I: ~'+block1+' · Block II: ~'+block2+')</p></section>';
    h+='<section class="card"><b>Prüfungsfächer festlegen</b><p class="mu" style="margin:4px 0 10px">Berechnet aus deinen bisherigen Halbjahres-Schnitten.</p>';
    [["lk1","1. Leistungskurs (LK1)"],["lk2","2. Leistungskurs (LK2)"],["p3","3. Prüfungsfach (schriftl.)"],["p4","4. Prüfungsfach (mündl.)"],["p5","5. Prüfungskomponente"]].forEach(function(x){
      h+='<label class="mu" style="display:block;margin-top:6px">'+x[1]+'</label><select data-abi="'+x[0]+'">'+selOpt(A[x[0]])+'</select>';
    });
    h+='</section>';
  } else {
    var av=G.subjects.map(function(x){return savg(x,hj)}).filter(function(x){return x!=null}),tot=av.length?av.reduce(function(a,b){return a+b},0)/av.length:null;
    h+='<div style="text-align:center;margin:6px 0 16px"><div class="notan-ring" style="background:'+gradeCol(tot,ob)+'">'+(tot==null?"–":f1(tot))+'</div><b style="font-size:20px">'+(ob?(hj?hj+". Halbjahr":"Alle Halbjahre"):"Gesamtschnitt")+'</b>'+(ob&&tot!=null?'<div class="mu">Punkte · ≈ Note '+f1(Math.max(1,(17-tot)/3))+'</div>':'')+'</div>';

    /* Fächer: beste oben, schlechteste unten */
    gSort(G.subjects,ob,function(x){return savg(x,hj)}).forEach(function(x){
      var a=savg(x,hj),it=gSort(x.items.filter(function(y){return y.lv===G.level&&(!ob||!hj||y.h===hj)}),ob,function(y){return +y.v});
      h+='<button type="button" class="notan-row" data-a="gopen" data-v="'+x.id+'" aria-label="'+esc(x.n)+' öffnen"><div class="notan-ic">'+subIcon(x.n)+'</div><div class="notan-mid"><b style="font-size:17px;display:block">'+esc(x.n)+'</b><div class="notan-badges">'+(it.length?it.map(function(y){return'<span class="nbadge '+(y.t==="K"?"k":"")+'">'+y.v+'</span>'}).join(""):'<span class="mu" style="font-size:12px">Keine Noten – tippen zum Eintragen</span>')+'</div></div><div class="notan-avg" style="background:'+gradeCol(a,ob)+'">'+(a==null?"–":f1(a))+'</div></button>';
    });
    if(!G.subjects.length)h+='<section class="card"><p class="mu" style="margin:0">Noch keine Fächer. Öffne unten die Fächerliste und lege deine Fächer an.</p></section>';
    h+='<button type="button" class="gman" data-a="gmanopen"><svg viewBox="0 0 24 24"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg><span>Fächerliste</span><i>'+G.subjects.length+'</i></button>';
  }

  if(ob){
    h+='<div class="notan-bar">'+[[1,"1. HJ"],[2,"2. HJ"],[3,"3. HJ"],[4,"4. HJ"],[5,"Abi"]].map(function(x){
      return'<button data-a="ghj" data-v="'+x[0]+'" class="'+(hj===x[0]?"on":"")+'"><span class="notan-dot"></span>'+x[1]+'</button>';
    }).join("")+'</div>';
  }
  return h;
}

/* Neuer Tab: Life (Gewohnheiten, Aufgaben & Einkaufsliste) */

/* To-do: Unterlisten & Wiederholungen */
function tdLists(){S.todoLists=Array.isArray(S.todoLists)&&S.todoLists.length?S.todoLists:["Allgemein"];if(S.todoLists.indexOf("Allgemein")<0)S.todoLists.unshift("Allgemein");return S.todoLists}
function tdCur(){var L=tdLists(),c=S.ui.tdList||"Allgemein";return L.indexOf(c)>=0?c:"Allgemein"}
function weekStart(k){var dd=pd(k);return shift(k,-((dd.getDay()+6)%7))}
function tdIsDone(x){if(!x.done)return false;if(x.rep==="d")return x.doneOn===today;if(x.rep==="w")return !!x.doneOn&&weekStart(x.doneOn)===weekStart(today);return true}
function vL(){
  var M=S.cfg.mods,h='<h1 class="ttl">Life &amp; Alltag</h1>';
  if(M.habits){
    h+='<section class="card"><div class="sh"><b style="font-size:17px;color:var(--o)">🔥 Gewohnheiten &amp; Streaks</b><span class="rmpill">'+S.habits.length+'</span></div><p class="mu" style="margin:6px 0 10px">Tägliche Routinen, die du auf dem Homescreen abhakst.</p>';
    S.habits.forEach(function(hb){
      var sr=streakFor(hb.id);
      h+='<div class="row" style="background:var(--bg)"><span>'+esc(hb.n)+'<small>Streak: <span class="rmpill" style="padding:1px 7px">🔥 '+sr+' Tage</span></small></span><button data-a="hdel" data-v="'+hb.id+'" aria-label="Löschen">×</button></div>';
    });
    h+='<div class="g" style="margin-top:8px"><input id="nhb" placeholder="z. B. 30 Min Lernen"><button class="sec" data-a="hadd" style="border-color:rgba(242,107,58,.45);color:var(--o)">Hinzufügen</button></div></section>';
  }
  if(M.todo!==false){
    var LS=tdLists(),act=tdCur(),TDall=S.todos.filter(function(x){return (x.list||"Allgemein")===act});
    var tdOpen=TDall.filter(function(x){return !tdIsDone(x)}).sort(function(a,b){return(b.prio?1:0)-(a.prio?1:0)}),tdDone=TDall.filter(function(x){return tdIsDone(x)});
    h+='<section class="card" style="overflow:hidden"><div class="sh"><b style="font-size:17px;color:var(--o)">📝 To-do-Liste</b><span class="chip" style="margin:0;border-color:rgba(242,107,58,.4);color:var(--o);min-height:30px;display:inline-flex;align-items:center">'+tdOpen.length+' offen</span></div>';
    h+='<div class="tdlists" role="tablist" aria-label="To-do-Listen">'+LS.map(function(l){var cnt=S.todos.filter(function(x){return (x.list||"Allgemein")===l&&!tdIsDone(x)}).length;return'<button type="button" role="tab" aria-selected="'+(l===act)+'" class="'+(l===act?"on":"")+'" data-a="tdlist" data-v="'+esc(l)+'">'+esc(l)+(cnt?' <span>'+cnt+'</span>':'')+'</button>'}).join("")+'<button type="button" class="addl" data-a="tdnl" aria-label="Neue Liste anlegen">+ Liste</button></div>';
    if(window._tdNewList)h+='<div class="g" style="margin:0 0 10px"><input id="ntdl" placeholder="Name der Liste, z. B. Schule" maxlength="30" enterkeyhint="done"><button class="sec" data-a="tdnlsave" style="border-color:rgba(242,107,58,.45);color:var(--o)">Anlegen</button></div>';
    var rp=S.ui.tdRep||"";
    h+='<div class="tdadd"><input id="ntodo" maxlength="200" value="'+esc(window._tdDraft||"")+'" placeholder="Neues To-do in „'+esc(act)+'“ …" enterkeyhint="done" aria-label="Neues To-do"><div class="tdrep" role="radiogroup" aria-label="Wiederholung">'+[["","Einmal"],["d","Täglich"],["w","Wöchentlich"]].map(function(o){return'<button type="button" role="radio" aria-checked="'+(rp===o[0])+'" class="'+(rp===o[0]?"on":"")+'" data-a="tdrep" data-v="'+o[0]+'">'+(o[0]?"↻ ":"")+o[1]+'</button>'}).join("")+'</div><button class="pri" data-a="tdadd" style="min-height:46px;background:var(--o);width:100%">Hinzufügen</button></div>';
    if(!tdOpen.length)h+='<p class="mu" style="margin:4px 0">Alles erledigt 🎉</p>';
    var repLbl=function(x){return x.rep==="d"?'<span class="rmpill" style="margin-top:4px">↻ täglich</span>':x.rep==="w"?'<span class="rmpill" style="margin-top:4px">↻ wöchentlich</span>':''};
    tdOpen.forEach(function(x){
      h+='<div class="tlist-card"><button type="button" class="tlist-chk" data-a="tdchk" data-v="'+esc(x.id)+'" aria-label="'+esc(x.t)+' erledigen"></button><div class="tlist-body"><span class="tlist-title">'+esc(x.t)+'</span>'+repLbl(x)+'</div><button type="button" class="tlist-del tdprio'+(x.prio?' on':'')+'" data-a="tdprio" data-v="'+esc(x.id)+'" aria-pressed="'+!!x.prio+'" aria-label="Als wichtig markieren">★</button><button type="button" class="tlist-del" data-a="tddel" data-v="'+esc(x.id)+'" aria-label="'+esc(x.t)+' löschen">×</button></div>';
    });
    if(tdDone.length){
      h+='<details style="margin-top:8px"><summary style="margin:0;font-size:13px;color:var(--o)">Erledigt ('+tdDone.length+')</summary><div style="margin-top:8px">';
      tdDone.slice().reverse().forEach(function(x){h+='<div class="tlist-card done"><button type="button" class="tlist-chk" data-a="tdchk" data-v="'+esc(x.id)+'" aria-label="'+esc(x.t)+' wieder öffnen">✓</button><div class="tlist-body"><span class="tlist-title">'+esc(x.t)+'</span>'+(x.rep?'<small class="mu">kommt '+(x.rep==="d"?"morgen":"nächste Woche")+' wieder</small>':'')+'</div><button type="button" class="tlist-del" data-a="tddel" data-v="'+esc(x.id)+'" aria-label="'+esc(x.t)+' löschen">×</button></div>'});
      h+=(tdDone.some(function(x){return !x.rep})?'<button class="sec" data-a="tdclr" style="width:100%;margin-top:4px">Erledigte entfernen</button>':'')+'</div></details>';
    }
    if(act!=="Allgemein")h+='<button class="sec" data-a="tdldel" data-v="'+esc(act)+'" style="width:100%;margin-top:10px;min-height:40px;font-size:13px;color:var(--mu)">Liste „'+esc(act)+'“ löschen</button>';
    h+='</section>';
  }
  if(M.tasks){
    var openT=S.tasks.filter(function(t){return !t.done}).sort(function(a,b){return(a.due||"9999").localeCompare(b.due||"9999")});
    var doneT=S.tasks.filter(function(t){return t.done});
    h+='<section class="card" style="overflow:hidden"><div class="sh"><b style="font-size:17px;color:var(--o)">✅ Aufgaben &amp; Hausaufgaben</b><span class="chip" style="margin:0;border-color:rgba(242,107,58,.4);color:var(--o)">'+openT.length+' offen</span></div>';
    h+='<p class="mu" style="margin:6px 0 10px">Gespeicherte Aufgaben erscheinen hier in deiner Liste sowie automatisch im Kalender und auf dem Homescreen.</p>';
    h+='<div style="margin-bottom:12px;background:var(--bg);border:1px solid var(--line);border-radius:14px;padding:10px"><input id="ntk" placeholder="Neue Aufgabe / Hausaufgabe …" style="margin-bottom:8px;max-width:100%"><div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px"><input id="ntkd" type="date" value="'+shift(today,1)+'" style="min-width:0;max-width:100%"><button class="pri" data-a="tkadd" style="min-height:46px;background:var(--o);padding:0 10px">Speichern</button></div></div>';
    if(!openT.length){
      h+='<p class="mu" style="margin:4px 0">Keine offenen Aufgaben 🎉</p>';
    }else{
      h+='<div style="margin-top:4px">';
      openT.forEach(function(tk){
        var isOverdue=tk.due&&tk.due<today;
        var isToday=tk.due===today;
        h+='<div class="tlist-card"><button type="button" class="tlist-chk" data-a="tkd" data-v="'+tk.id+'" aria-label="Erledigen"></button><div class="tlist-body"><span class="tlist-title">'+esc(tk.t)+'</span>'+(tk.due?'<div class="rmacros" style="margin-top:5px"><span class="rmpill'+(isOverdue?'':isToday?' c':' p')+'">📅 '+(isToday?'Heute fällig':isOverdue?'Überfällig: '+dstr(tk.due):'Fällig: '+dstr(tk.due))+'</span></div>':'')+'</div><button type="button" class="tlist-del" data-a="tkdel" data-v="'+tk.id+'" aria-label="Löschen">×</button></div>';
      });
      h+='</div>';
    }
    if(doneT.length){
      h+='<details style="margin-top:8px"><summary style="margin:0;font-size:13px;color:var(--o)">Erledigte Aufgaben ('+doneT.length+')</summary><div style="margin-top:8px">';
      doneT.slice().reverse().slice(0,10).forEach(function(tk){
        h+='<div class="tlist-card done"><button type="button" class="tlist-chk" data-a="tkd" data-v="'+tk.id+'" aria-label="Wieder öffnen">✓</button><div class="tlist-body"><span class="tlist-title">'+esc(tk.t)+'</span>'+(tk.due?'<small class="mu">War fällig: '+dstr(tk.due)+'</small>':'')+'</div><button type="button" class="tlist-del" data-a="tkdel" data-v="'+tk.id+'" aria-label="Löschen">×</button></div>';
      });
      h+='</div></details>';
    }
    h+='</section>';
  }
  if(M.shop){
    var openShopCnt=S.shop.filter(function(x){return !x.d}).length;
    h+='<section class="card"><div class="sh"><b style="font-size:17px;color:var(--o)">🛒 Einkaufsliste</b><div style="display:flex;gap:6px;align-items:center"><span class="rmpill">'+openShopCnt+' offen</span><button class="sec" data-a="shmeal" style="min-height:34px;padding:0 10px;font-size:12px">+ Tag</button><button class="sec" data-a="shfav" style="min-height:34px;padding:0 10px;font-size:12px">+ Fav</button></div></div>';
    if(!S.shop.length)h+='<p class="mu" style="margin:6px 0">Deine Einkaufsliste ist leer.</p>';
    S.shop.forEach(function(it){
      h+='<div class="tlist-card'+(it.d?' done':'')+'" style="padding:8px 10px;margin-bottom:6px"><button type="button" class="tlist-chk" data-a="shchk" data-v="'+it.id+'" aria-label="Abhaken">'+(it.d?"✓":"")+'</button><div class="tlist-body"><span class="tlist-title" style="font-size:14px">'+esc(it.n)+'</span></div><button type="button" class="tlist-del" data-a="shdel" data-v="'+it.id+'" aria-label="Löschen">×</button></div>';
    });
    h+='<div class="g" style="margin-top:8px"><input id="nsh" placeholder="Artikel hinzufügen …"><button class="sec" data-a="shadd" style="border-color:rgba(242,107,58,.45);color:var(--o)">Hinzufügen</button></div>'+(S.shop.some(function(x){return x.d})?'<button class="sec" data-a="shclr" style="width:100%;margin-top:8px">Abgehakte entfernen</button>':"")+'</section>';
  }
  if(!M.habits&&!M.tasks&&!M.shop&&!M.todo){
    h+='<section class="card"><p class="mu">Alle Life-Module sind aktuell in den Einstellungen deaktiviert.</p></section>';
  }
  return h;
}

/* Neuer Tab: Budget */
function vB(){
  var cmPrefix=today.slice(0,7);
  var monthItems=S.budget.filter(function(x){return(x.d||today).slice(0,7)===cmPrefix});
  var total=monthItems.reduce(function(a,x){return a+(x.v||0)},0);
  var byCat={};monthItems.forEach(function(x){byCat[x.c]=(byCat[x.c]||0)+x.v});
  var h='<h1 class="ttl">Budget</h1><section class="card hc"><div class="sh"><span class="mu">Ausgaben diesen Monat</span><span class="rmpill">'+monthItems.length+' Buchungen</span></div><div style="font-size:40px;font-weight:800;margin:6px 0">'+total.toLocaleString("de-DE",{minimumFractionDigits:2,maximumFractionDigits:2})+' €</div><div class="rmacros" style="margin-top:8px">'+Object.keys(byCat).map(function(c){return'<span class="rmpill p">'+esc(c)+': '+byCat[c].toFixed(2)+' €</span>'}).join("")+'</div></section>';
  h+='<section class="card"><div class="sh"><b>💳 Ausgabe eintragen</b><span class="vit-badge">Monat</span></div><div class="g" style="margin-top:10px"><input id="bg_n" placeholder="Wofür? z. B. Lidl Einkauf"><input id="bg_v" type="number" step="0.01" inputmode="decimal" placeholder="Betrag (€)"><select id="bg_c"><option>Essen &amp; Einkauf</option><option>Sport &amp; Supps</option><option>Freizeit</option><option>Schule / Uni</option><option>Sonstiges</option></select><input id="bg_d" type="date" value="'+today+'"></div><button class="pri" data-a="bgadd" style="margin-top:10px">Ausgabe speichern</button></section>';
  h+='<section class="card"><div class="sh"><b>Letzte Ausgaben</b><span class="rmpill">'+total.toFixed(2)+' €</span></div>';
  if(!S.budget.length)h+='<p class="mu" style="margin:6px 0">Noch keine Ausgaben eingetragen.</p>';
  S.budget.slice().reverse().slice(0,15).forEach(function(x){
    h+='<div class="row" style="margin-top:8px"><span>'+esc(x.n)+'<small>'+esc(x.c)+' · '+dstr(x.d)+'</small></span><span style="display:flex;align-items:center"><b>'+x.v.toFixed(2)+' €</b><button data-a="editbg" data-v="'+x.id+'" aria-label="Bearbeiten" style="font-size:16px">✎</button><button data-a="bgdel" data-v="'+x.id+'">×</button></span></div>';
  });
  return h+'</section>';
}

/* Einstellungen (inkl. Screenshot 4 Modi-Karte, Module, Tabs & Backup) */
function vZ(){
  var g=S.goals;
  var curMode=(g.mode==="Reverse")?"Erhaltung":g.mode;
  var modeMeta={
    "Aufbau":{t:"Aufbauen",d:"Zunehmen und Muskeln aufbauen (+10 %)",ic:"📈",bg:"rgba(76,175,80,.18)"},
    "Diät":{t:"Diät",d:"Körperfett reduzieren (-15 %)",ic:"📉",bg:"rgba(242,107,58,.18)"},
    "Erhaltung":{t:"Erhaltung",d:"Kalorien und Makros stabil halten (±10 %)",ic:"⚖️",bg:"rgba(255,255,255,.08)"},
    "Individuell":{t:"Eigener Plan",d:"Individuelle Kalorien- und Makroziele",ic:"📝",bg:"rgba(33,150,243,.18)"}
  };
  var curM=modeMeta[curMode]||modeMeta["Individuell"];

  var h='<h1 class="ttl">Einstellungen</h1><details class="acc"'+(zOpen?" open":"")+'><summary>🎯 Ziele, Modus &amp; Supplemente</summary>';
  h+='<section class="card"><div class="sh"><span class="mu" style="letter-spacing:.06em;font-weight:700">AKTUELLER MODUS</span><span class="vit-badge">'+esc(curMode)+'</span></div><div class="mhero"><div class="mico" style="background:'+curM.bg+'">'+curM.ic+'</div><div><b style="font-size:20px">'+curM.t+'</b><div class="mu">'+curM.d+'</div></div></div>';
  h+='<div class="mgrid">'+[["Aufbau","📈 Aufbauen"],["Diät","📉 Diät"],["Erhaltung","⚖️ Erhaltung"],["Individuell","📝 Eigener Plan"]].map(function(x){
    return'<button class="mbtn '+(curMode===x[0]?"on":"")+'" data-a="mode" data-v="'+x[0]+'">'+x[1]+'</button>';
  }).join("")+'</div>';
  h+='<label class="mu" for="maint" style="display:block;margin-top:12px">Erhaltungskalorien (kcal)</label><input id="maint" type="number" value="'+g.maint+'" inputmode="numeric">';
  if(curMode==="Erhaltung")h+='<button class="sec" data-a="rstep" style="width:100%;margin-top:8px">Erhaltungsziel: +100 kcal erhöhen</button>';
  h+=ruleUI()+'</section>';

  h+='<section class="card"><b>Tagesziele</b><div class="g" style="margin-top:8px">';
  [["kcal","Kalorien"],["p","Protein g"],["c","Kohlenhydrate g"],["f","Fett g"],["fi","Ballaststoffe g"],["su","Zucker max g"],["sa","Salz max g"],["w","Wasser ml"],["steps","Schrittziel"]].forEach(function(f){
    h+='<div><label for="g_'+f[0]+'">'+f[1]+'</label><input id="g_'+f[0]+'" type="number" inputmode="decimal" value="'+(g[f[0]]||0)+'"></div>';
  });
  h+='</div><details style="margin-top:12px"><summary style="margin:0;font-size:14px;color:var(--o)">Ziele für Vitamine, Mineralstoffe &amp; Fette</summary>'+NUT_GROUPS.map(function(gr){var l=NUT.filter(function(x){return x[5]===gr[0]});if(gr[0]==="s")l=[nutOf("creatine")].concat(l);return'<div class="ngt">'+esc(gr[1])+'</div><div class="g">'+l.map(function(x){return'<div><label for="g_'+x[0]+'">'+esc(x[1])+' ('+x[2]+(x[6]==="max"?", max":"")+')</label><input id="g_'+x[0]+'" type="number" step="any" inputmode="decimal" value="'+(g[x[0]]!=null?g[x[0]]:x[3])+'"></div>'}).join("")+'</div>'}).join("")+'</details><button class="pri" data-a="sg" style="margin-top:12px">Ziele speichern</button></section>';

  h+='<section class="card"><b>Supplements &amp; Inhaltsstoffe</b><p class="mu" style="margin:4px 0 10px">Ein Supplement kann mehrere Inhaltsstoffe haben (z. B. B-Komplex oder Vitamin C + Zink). Beim Abhaken auf dem Homescreen werden alle Mengen eingerechnet.</p>';
  S.supps.forEach(function(s,i){
    var comps=suppComps(s),sn=esc(s);
    h+='<div class="scard"><div class="sh" style="margin-bottom:6px"><b>'+sn+'</b><button data-a="ds" data-v="'+i+'" aria-label="'+sn+' entfernen" style="width:34px;height:34px;border:0;background:none;font-size:20px;color:var(--mu)">×</button></div>';
    if(!comps.length)h+='<p class="mu" style="margin:0 0 8px">Kein Inhaltsstoff hinterlegt – wird nur abgehakt.</p>';
    comps.forEach(function(c,ci){
      var us=SUPP_UNITS.indexOf(c.u)>=0?SUPP_UNITS:SUPP_UNITS.concat([c.u||"g"]),at='data-sc="'+sn+'" data-i="'+ci+'"';
      h+='<div class="scomp"><select '+at+' data-f="k" aria-label="Inhaltsstoff">'+suppOpts(c.k)+'</select><button type="button" data-a="scdel" data-v="'+sn+'" data-i="'+ci+'" aria-label="Inhaltsstoff entfernen">×</button><div class="scamt"><input type="number" step="any" inputmode="decimal" '+at+' data-f="v" value="'+(c.v||"")+'" placeholder="Menge" aria-label="Menge"><select '+at+' data-f="u" aria-label="Einheit">'+us.map(function(u){return'<option value="'+esc(u)+'"'+((c.u||"g")===u?" selected":"")+'>'+esc(u)+'</option>'}).join("")+'</select></div></div>';
    });
    h+='<button type="button" class="sec scaddb" data-a="scadd" data-v="'+sn+'">+ Inhaltsstoff</button></div>';
  });
  var pre=SUPP_PRESETS.map(function(p,i){return S.supps.indexOf(p.n)<0?'<button type="button" data-a="spreset" data-v="'+i+'">+ '+esc(p.n)+'</button>':''}).join("");
  if(pre)h+='<div class="mu" style="margin:10px 0 6px">Schnell hinzufügen (Mengen sind Richtwerte – gleiche sie mit deiner Packung ab):</div><div class="chips scpre">'+pre+'</div>';
  h+='<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)"><div class="mu" style="margin-bottom:6px">Eigenes Supplement anlegen</div>';
  h+='<div class="g"><input id="ns" placeholder="Name, z. B. Magnesium, Multivitamin …" aria-label="Supplement" enterkeyhint="done"><button class="sec" data-a="as">Hinzufügen</button></div></div></section></details>';

  h+='<details class="card" style="margin-bottom:10px"><summary style="margin:0;color:var(--ink);font-weight:700">📚 Übungsbibliothek · '+(S.exercises||[]).length+' Übungen</summary><p class="mu" style="margin:8px 0">Lege jede Übung einmal mit deinem aktuellen Grundgewicht, Sätzen und Wiederholungen an. Diese Werte kannst du in Trainingstagen wiederverwenden.</p>';
  (S.exercises||[]).forEach(function(x,i){h+='<details style="margin:8px 0;padding:10px 12px;border:1px solid var(--line);border-radius:14px;background:var(--bg)"><summary style="margin:0;color:var(--ink);font-weight:700">'+esc(x.n)+' · '+(x.s||3)+' × '+(x.r||10)+' · '+(x.w||0)+' kg</summary><div class="ex" style="margin:10px 0 0"><input class="n" data-lib="'+i+'" data-lf="n" value="'+esc(x.n)+'" aria-label="Übungsname"><button data-a="libdel" data-v="'+i+'" aria-label="Übung löschen">×</button><div><label>Sätze</label><input data-lib="'+i+'" data-lf="s" type="number" value="'+(x.s||3)+'"></div><div><label>Wdh.</label><input data-lib="'+i+'" data-lf="r" type="number" value="'+(x.r||10)+'"></div><div><label>kg</label><input data-lib="'+i+'" data-lf="w" type="number" step="0.5" value="'+(x.w||0)+'"></div></div></details>'});
  h+='<div class="ex" style="margin-top:10px"><input class="n" id="lib_n" placeholder="Neue Übung, z. B. Bankdrücken"><button data-a="libadd">＋</button><div><label>Sätze</label><input id="lib_s" type="number" value="3"></div><div><label>Wdh.</label><input id="lib_r" type="number" value="10"></div><div><label>kg</label><input id="lib_w" type="number" step="0.5" value="0"></div></div></details>';
  h+='<section class="card"><div class="sh"><b>🏋️ Neuer Trainingstag</b><span class="rmpill">'+S.plans.length+' Pläne</span></div><p class="mu" style="margin:6px 0 8px">Lege fest, welche Übungen z. B. zu Pull, Push oder Torso gehören. Gespeicherte Tage bearbeitest du im Training-Tab über den Stift.</p><div class="g"><input id="npn" placeholder="Name, z. B. Push oder Pull" aria-label="Name"><button class="pri" data-a="np">Trainingstag erstellen</button></div></section>';
  h+=planCards();

  h+='<section class="card"><div class="sh"><b>🗓️ Trainings-Routinen (Wochentage)</b><span class="vit-badge">'+S.routines.length+' aktiv</span></div><p class="mu" style="margin:6px 0 8px">Wenn du an einem Wochentag fest trainierst (z. B. Donnerstag Fußball), trägt die App das automatisch ein – du kannst es jederzeit löschen.</p>';
  if(!S.routines.length)h+='<p class="mu">Keine festen Wochentags-Routinen aktiv.</p>';
  S.routines.forEach(function(rt){
    var plObj=S.plans.filter(function(p){return String(p.id)===String(rt.planId)})[0];
    var spObj=allSp().filter(function(s){return s.id===rt.spId})[0]||SP[0];
    h+='<div class="row" style="background:var(--bg)"><span>'+spObj.ic+' '+WD[rt.wd]+' · '+esc(rt.n||spObj.n)+(plObj?' ('+esc(plObj.n)+')':'')+'<small>'+(rt.dur||60)+' min · automatisch</small></span><button data-a="rtdel" data-v="'+rt.id+'" aria-label="Löschen">×</button></div>';
  });
  h+='<div class="g" style="margin-top:8px"><select id="rt_wd" aria-label="Wochentag">'+WD.map(function(w,idx){return'<option value="'+idx+'">'+w+'</option>'}).join("")+'</select><select id="rt_sp" aria-label="Sportart">'+allSp().map(function(s){return'<option value="'+s.id+'">'+s.ic+' '+esc(s.n)+'</option>'}).join("")+'</select><input id="rt_n" placeholder="Bezeichnung (optional, z. B. Fußball)"><select id="rt_pl" aria-label="Trainingstag (optional)"><option value="">Kein fester Plan</option>'+S.plans.map(function(p){return'<option value="'+p.id+'">'+esc(p.n)+'</option>'}).join("")+'</select></div><div class="g" style="margin-top:8px"><input id="rt_dur" type="number" inputmode="numeric" value="60" placeholder="Dauer (min)"><button class="sec" data-a="rtadd">+ Routine anlegen</button></div></section>';

  h+=tabsCard()+modsCard()+calCard()+autoBakCard()+backupCard()+aiCard();
  return h;
}

/* Wochenrückblick Modal (Sonntag / Icon neben Kalender) */

function applyRoutinesForDate(k){
  if(!S.routines||!S.routines.length||k>today)return;
  var wd=(pd(k).getDay()+6)%7;
  var dObj=wr(k);
  dObj.routineApplied=dObj.routineApplied||{};
  S.routines.forEach(function(rt){
    if(rt.wd===wd&&!dObj.routineApplied[rt.id]){
      dObj.routineApplied[rt.id]=true;
      var spObj=allSp().filter(function(s){return s.id===rt.spId})[0]||SP[0];
      var plObj=S.plans.filter(function(p){return String(p.id)===String(rt.planId)})[0];
      var dur=rt.dur||60,w=lastW()||75,ef=(EFF_MAP[rt.eff||"med"]||EFF_MAP.med).m,kc=Math.round(spObj.met*w*dur/60*ef);
      dObj.acts.push({id:Date.now()+Math.random(),t:spObj.id,n:rt.n||spObj.n,ic:spObj.ic,dur:dur,km:0,kcal:kc,pl:plObj?plObj.n:"",ex:plObj?plObj.ex.map(function(x){return{n:x.n,s:x.s,r:x.r,w:x.w,u:x.u}}):[],fromRoutine:true});
    }
  });
}

function needsBackupReminder(){
  var lastExp=S.ui.lastExportAt||"",lastAck=S.ui.lastBackupPrompt||"";
  var ref=lastExp>lastAck?lastExp:lastAck;
  if(!bakFreqDays())return false;
  if(bakDir&&bakPerm==="granted")return false;
  if(!ref){
    var totalItems=Object.keys(S.days).reduce(function(a,k){return a+(S.days[k].items||[]).length+(S.days[k].acts||[]).length},0);
    return totalItems>=10;
  }
  var fd=bakFreqDays();if(!fd)return false;
  return Math.round((pd(today)-pd(ref))/86400000)>=fd;
}

function suggestedPlanForToday(){
  var wd=(pd(today).getDay()+6)%7;
  var rt=(S.routines||[]).filter(function(r){return r.wd===wd})[0];
  if(rt&&rt.planId){
    var p=S.plans.filter(function(x){return String(x.id)===String(rt.planId)})[0];
    if(p)return p.n+" (Routine)";
  }
  if(S.plans.length){
    var idx=Math.abs(Math.round((pd(today)-pd("2025-01-01"))/86400000))%S.plans.length;
    return S.plans[idx].n+" (Vorschlag)";
  }
  return "Freies Training";
}

function renderDayModal(){
  applyRoutinesForDate(today);
  var d=day(today),t=sum(today),g=S.goals;
  var dueTasks=S.cfg.mods.tasks?S.tasks.filter(function(tk){return !tk.done&&(!tk.due||tk.due<=today)}):[];
  var todayCal=(S.entries[today]||[]);
  var h='<div class="card"><div class="top" style="margin:0 0 12px"><div><b style="font-size:20px">⚡ Heute im Blick</b><small class="mu" style="display:block">'+lab(today)+', '+dstr(today)+'</small></div><button class="ic" data-dm="x" aria-label="Schließen">×</button></div>';
  h+='<div class="row"><span>🍽️ Kalorien &amp; Protein</span><b>'+fmt(t.kcal)+' / '+fmt(g.kcal)+' kcal · P '+fmt(t.p)+'g</b></div>';
  h+='<div class="row"><span>💧 Wasser &amp; Sport</span><b>'+fmt(d.water||0)+' / '+fmt(g.w)+' ml · '+(d.acts||[]).length+'x Training</b></div>';
  h+='<div class="row"><span>🏋️ Trainingstag-Vorschlag</span><b>'+esc(suggestedPlanForToday())+'</b></div>';
  if(todayCal.length){
    h+='<div style="margin-top:10px"><div class="mu" style="margin-bottom:6px">Heute im Kalender</div>';
    todayCal.forEach(function(e){h+='<div class="row"><span>📌 '+esc(e.t)+'</span></div>'});
    h+='</div>';
  }
  if(dueTasks.length){
    h+='<div style="margin-top:10px"><div class="mu" style="margin-bottom:6px">Fällige Aufgaben ('+dueTasks.length+')</div>';
    dueTasks.slice(0,5).forEach(function(tk){h+='<div class="row"><span>⬜ '+esc(tk.t)+'</span>'+(tk.due?'<small class="mu">'+dstr(tk.due)+'</small>':'')+'</div>'});
    h+='</div>';
  }
  h+='<div class="two" style="margin-top:12px"><button class="sec" data-dm="food">+ Essen</button><button class="sec" data-dm="act">+ Training</button></div></div>';
  $("daym").innerHTML=h;
}
$("daym").addEventListener("click",function(e){
  var b=e.target.closest("[data-dm]");
  if(!b){if(e.target===$("daym"))$("daym").hidden=true;return}
  var act=b.dataset.dm;
  $("daym").hidden=true;
  if(act==="food"){cur=today;render();openSheet()}
  else if(act==="act"){cur=today;render();openAct()}
});

function openEditItem(id){
  var dObj=wr(cur),it=dObj.items.filter(function(x){return String(x.id)===String(id)})[0];
  if(!it)return;
  var inp=function(i,l,v,st){var vv=(v==null||v===""||v===0&&i.indexOf("ei_m_")===0)?"":v;return'<div><label for="'+i+'">'+l+'</label><input id="'+i+'" type="number" step="'+(st||"0.1")+'" inputmode="decimal" data-o="'+vv+'" value="'+vv+'"></div>'};
  var mic=NUT_GROUPS.map(function(gr){return'<p class="ngt" style="grid-column:1/-1">'+esc(gr[1])+'</p>'+NUT.filter(function(x){return x[5]===gr[0]}).map(function(x){return inp("ei_m_"+x[0],esc(x[1])+" ("+x[2]+")",it[x[0]]>0?it[x[0]]:"","any")}).join("")}).join("");
  $("editm").hidden=false;
  $("editm").innerHTML='<div class="card"><div class="top" style="margin:0 0 12px"><b style="font-size:18px">Eintrag bearbeiten</b><button class="ic" data-em="x" aria-label="Schließen">×</button></div><div class="g"><div style="grid-column:1/-1"><label for="ei_n">Name</label><input id="ei_n" value="'+esc(it.n)+'"></div><div><label for="ei_a">Menge ('+esc(it.u||"g")+')</label><input id="ei_a" type="number" step="any" inputmode="decimal" data-orig="'+it.a+'" value="'+it.a+'"></div>'+inp("ei_kcal","Kalorien (kcal)",it.kcal,"1")+inp("ei_p","Protein (g)",it.p)+inp("ei_c","Kohlenhydrate (g)",it.c)+inp("ei_f","Fett (g)",it.f)+inp("ei_fi","Ballaststoffe (g)",it.fi)+inp("ei_su","Zucker (g)",it.su)+inp("ei_sa","Salz (g)",it.sa)+'</div><p class="mu" style="margin:8px 0 0;font-size:12px">Ändert du die Menge, rechnen sich alle Werte automatisch mit. Einzelne Werte kannst du danach von Hand überschreiben.</p><details style="margin-top:10px"><summary style="margin:0;font-size:13px;color:var(--o)">Vitamine, Mineralstoffe &amp; Fette (für diese Portion)</summary><div class="g" style="margin-top:8px">'+mic+'</div></details><button class="pri" data-em="saveitem" data-id="'+it.id+'" style="margin-top:12px">Änderungen speichern</button></div>';
}
$("editm").addEventListener("input",function(e){
  var t=e.target;if(!t||!t.id)return;
  if(t.id==="ei_a"){
    var o=parseFloat(t.dataset.orig),n=parseFloat(t.value);if(!(o>0)||!(n>0))return;
    var r=n/o;
    $("editm").querySelectorAll("input[data-o]").forEach(function(el){if(el.dataset.dirty)return;var ov=parseFloat(el.dataset.o);if(!(ov>0))return;var dec=el.id==="ei_kcal"?0:el.id.indexOf("ei_m_")===0?2:1,m=Math.pow(10,dec);el.value=Math.round(ov*r*m)/m});
  }else if(t.dataset&&t.dataset.o!=null)t.dataset.dirty="1";
});
function openEditAct(id){
  var dObj=wr(cur),ac=(dObj.acts||[]).filter(function(x){return String(x.id)===String(id)})[0];
  if(!ac)return;
  var exh="";
  if(ac.ex&&ac.ex.length){exh='<h3 style="font-size:14px;margin:14px 0 6px">Übungen (nur für diesen Tag)</h3>'+ac.ex.map(function(x,j){return'<div class="ex"><div style="grid-column:1/-1"><label for="ea_x'+j+'n">Übung</label><input id="ea_x'+j+'n" value="'+esc(x.n||"")+'"></div><div><label for="ea_x'+j+'s">Sätze</label><input id="ea_x'+j+'s" type="number" inputmode="numeric" value="'+(x.s||0)+'"></div><div><label for="ea_x'+j+'r">Wdh.</label><input id="ea_x'+j+'r" type="number" inputmode="numeric" value="'+(x.r||0)+'"></div><div><label for="ea_x'+j+'w">Gewicht (kg)</label><input id="ea_x'+j+'w" type="number" step="any" inputmode="decimal" value="'+(x.w||0)+'"></div></div>'}).join("")}
  $("editm").hidden=false;
  $("editm").innerHTML='<div class="card"><div class="top" style="margin:0 0 12px"><b style="font-size:18px">Training bearbeiten</b><button class="ic" data-em="x" aria-label="Schließen">×</button></div><div class="g"><div style="grid-column:1/-1"><label for="ea_n">Bezeichnung</label><input id="ea_n" value="'+esc(ac.n)+'"></div><div><label for="ea_d">Dauer (min)</label><input id="ea_d" type="number" inputmode="numeric" value="'+ac.dur+'"></div><div><label for="ea_k">Strecke (km)</label><input id="ea_k" type="number" step="0.1" inputmode="decimal" value="'+(ac.km||0)+'"></div><div><label for="ea_c">Kalorien (kcal)</label><input id="ea_c" type="number" inputmode="numeric" value="'+ac.kcal+'"></div></div>'+exh+'<button class="pri" data-em="saveact" data-id="'+ac.id+'" style="margin-top:12px">Änderungen speichern</button></div>';
}
function openEditBg(id){
  var bg=S.budget.filter(function(x){return String(x.id)===String(id)})[0];
  if(!bg)return;
  $("editm").hidden=false;
  $("editm").innerHTML='<div class="card"><div class="top" style="margin:0 0 12px"><b style="font-size:18px">Ausgabe bearbeiten</b><button class="ic" data-em="x" aria-label="Schließen">×</button></div><div class="g"><input id="eb_n" value="'+esc(bg.n)+'" placeholder="Wofür?"><input id="eb_v" type="number" step="0.01" inputmode="decimal" value="'+bg.v+'" placeholder="Betrag (€)"><input id="eb_c" value="'+esc(bg.c)+'" placeholder="Kategorie"><input id="eb_d" type="date" value="'+(bg.d||today)+'"></div><button class="pri" data-em="savebg" data-id="'+bg.id+'" style="margin-top:12px">Änderungen speichern</button></div>';
}
$("editm").addEventListener("click",function(e){
  var b=e.target.closest("[data-em]");
  if(!b){if(e.target===$("editm"))$("editm").hidden=true;return}
  var act=b.dataset.em,id=b.dataset.id;
  if(act==="x"){$("editm").hidden=true;return}
  if(act==="saveitem"){
    var it=wr(cur).items.filter(function(x){return String(x.id)===String(id)})[0];
    if(it){it.n=$("ei_n").value.trim()||it.n;it.a=Math.max(1,parseFloat($("ei_a").value)||it.a);if(it.wml){var dw2=wr(cur),nw=Math.round(it.a);dw2.water=Math.max(0,(dw2.water||0)+nw-it.wml);it.wml=nw}it.kcal=Math.max(0,Math.round(parseFloat($("ei_kcal").value)||0));it.p=Math.max(0,parseFloat($("ei_p").value)||0);it.c=Math.max(0,parseFloat($("ei_c").value)||0);it.f=Math.max(0,parseFloat($("ei_f").value)||0);["fi","su","sa"].forEach(function(k){var el=$("ei_"+k);if(el)it[k]=Math.max(0,parseFloat(el.value)||0)});MICRO_KEYS.forEach(function(k){var el=$("ei_m_"+k);if(el){var mv=parseFloat(el.value);if(mv>0)it[k]=Math.round(mv*100)/100;else delete it[k]}});save();showToast("Eintrag aktualisiert.");}
  } else if(act==="saveact"){
    var ac=(wr(cur).acts||[]).filter(function(x){return String(x.id)===String(id)})[0];
    if(ac){ac.n=$("ea_n").value.trim()||ac.n;ac.dur=Math.max(1,parseInt($("ea_d").value,10)||ac.dur);ac.km=Math.max(0,parseFloat($("ea_k").value)||0);ac.kcal=Math.max(0,Math.round(parseFloat($("ea_c").value)||0));(ac.ex||[]).forEach(function(x,j){var en=$("ea_x"+j+"n");if(!en)return;x.n=en.value.trim()||x.n;x.s=Math.max(0,parseInt($("ea_x"+j+"s").value,10)||0);x.r=Math.max(0,parseInt($("ea_x"+j+"r").value,10)||0);x.w=Math.max(0,parseFloat($("ea_x"+j+"w").value)||0)});save();showToast("Training aktualisiert.");}
  } else if(act==="savebg"){
    var bg=S.budget.filter(function(x){return String(x.id)===String(id)})[0];
    if(bg){bg.n=$("eb_n").value.trim()||bg.n;bg.v=Math.max(0.01,parseFloat($("eb_v").value)||bg.v);bg.c=$("eb_c").value.trim()||bg.c;bg.d=$("eb_d").value||bg.d;save();showToast("Ausgabe aktualisiert.");}
  }
  $("editm").hidden=true;render();
});
function renderWeek(){
  S.ui.lastWeekSeen=weekStart(today);save();
  var ws=weekStart(cur),days=[];for(var i=0;i<7;i++)days.push(shift(ws,i));
  var kSum=0,kDays=0,pSum=0,wSum=0,acts=0,kcalOut=0,okDays=0;
  days.forEach(function(k){
    var d=day(k),s=sum(k);
    wSum+=d.water||0;
    acts+=(d.acts||[]).length;
    kcalOut+=(d.acts||[]).reduce(function(a,x){return a+(x.kcal||0)},0);
    if(d.items.length){kDays++;kSum+=s.kcal;pSum+=s.p;if(reach(s.kcal))okDays++}
  });
  var wStart=null,wEnd=null;
  days.forEach(function(k){if(S.body[k]&&S.body[k].w){if(wStart==null)wStart=S.body[k].w;wEnd=S.body[k].w}});
  var wDiff=(wStart!=null&&wEnd!=null)?(wEnd-wStart):null;

  var h='<div class="card"><div class="top" style="margin:0 0 12px"><div><b style="font-size:20px">📊 Wochenrückblick</b><small class="mu" style="display:block">'+dstr(ws)+' – '+dstr(days[6])+'</small></div><button class="ic" data-w="x" aria-label="Schließen">×</button></div>';
  h+='<div class="row"><span>Getrackte Tage</span><b>'+kDays+' / 7 Tage</b></div>';
  h+='<div class="row"><span>Kalorienziel erreicht</span><b>'+okDays+' Tage</b></div>';
  h+='<div class="row"><span>Ø Kalorien / Tag</span><b>'+(kDays?fmt(kSum/kDays)+' kcal':'–')+'</b></div>';
  h+='<div class="row"><span>Ø Protein / Tag</span><b>'+(kDays?fmt(pSum/kDays)+' g':'–')+'</b></div>';
  h+='<div class="row"><span>Trainingseinheiten</span><b>'+acts+' ('+fmt(kcalOut)+' kcal)</b></div>';
  h+='<div class="row"><span>Ø Wasser / Tag</span><b>'+fmt(wSum/7)+' ml</b></div>';
  h+='<div class="row"><span>Gewicht in dieser Woche</span><b>'+(wDiff!=null?(wEnd+' kg ('+(wDiff>0?'+':'')+wDiff.toFixed(1)+' kg)'):'Keine Einträge')+'</b></div>';
  h+='<p class="mu" style="margin:10px 0 0">Tipp: Jeden Sonntag erscheint hier automatisch deine neue Wochenauswertung.</p></div>';
  $("weekm").innerHTML=h;
}
$("weekm").addEventListener("click",function(e){if(e.target===$("weekm")||e.target.closest("[data-w='x']"))$("weekm").hidden=true});

/* Kalender Modal (verknüpft mit Aufgaben & Klausuren) */
function renderCal(){calSel=calSel||cur;var C=S.cfg,a=cm.split("-"),y=+a[0],m=+a[1]-1,off=(new Date(y,m,1).getDay()+6)%7,n=new Date(y,m+1,0).getDate();
var h='<div class="card"><div class="top" style="margin:0 0 12px"><div class="dn"><b style="min-width:150px">'+new Date(y,m,1).toLocaleDateString("de-DE",{month:"long",year:"numeric"})+'</b><button data-c="pm" aria-label="Vorheriger Monat">‹</button><button data-c="nm" aria-label="Nächster Monat">›</button></div><button class="ic" data-c="x" aria-label="Schließen">×</button></div><div class="cal">';
WD.forEach(function(x){h+="<span>"+x+"</span>"});for(var i=0;i<off;i++)h+="<i></i>";
for(var d=1;d<=n;d++){
  var k=cm+"-"+String(d).padStart(2,"0"),ic2=iconsOf(k);
  var hasTasks=C.mods.tasks&&S.tasks.some(function(t){return t.due===k});
  var hasEnt=(S.entries[k]||[]).length||hasTasks;
  h+='<button data-c="sel" data-v="'+k+'" class="'+(C.calKcal?st(k):"no")+(k===today?" t":"")+(k===calSel?" sel":"")+'" aria-label="'+dstr(k)+'">'+d+'<small>'+(C.calIcons?ic2:"")+((C.calEntries&&hasEnt)?'<b style="color:var(--accent)">•</b>':"")+'</small></button>';
}
h+='</div><div class="lg">'+(C.calKcal?'<span><i style="background:var(--ok)"></i>Ziel erreicht</span><span><i style="background:var(--bad)"></i>Ziel verfehlt</span><span><i style="background:var(--line)"></i>Offen</span>':"")+(C.calIcons?'<span>Symbole: Sport</span>':"")+(C.calEntries?'<span><b style="color:var(--accent)">•</b> Termin / Aufgabe</span>':"")+'</div></div>'+calDetail();
$("calm").innerHTML=h}

$("calm").addEventListener("click",function(e){var b=e.target.closest("[data-c]");if(!b){if(e.target===$("calm"))$("calm").hidden=true;return}var a=b.dataset.c,v=b.dataset.v;
if(a==="x"){$("calm").hidden=true;return}
if(a==="pm")cm=shift(cm+"-01",-1).slice(0,7);
else if(a==="nm")cm=shift(cm+"-28",5).slice(0,7);
else if(a==="sel")calSel=v;
else if(a==="ae"){var tx=$("ce").value.trim();if(tx){(S.entries[calSel]=S.entries[calSel]||[]).push({id:Date.now(),t:tx});save()}}
else if(a==="de3"){S.entries[calSel]=(S.entries[calSel]||[]).filter(function(x){return String(x.id)!==v});save()}
else if(a==="go"){cur=v;$("calm").hidden=true;if(view!=="w")view="t";render();return}
renderCal()});

function calDetail(){var C=S.cfg,d=day(calSel),acts=d.acts||[],en=S.entries[calSel]||[],stt=st(calSel);
var dTasks=C.mods.tasks?S.tasks.filter(function(t){return t.due===calSel}):[];
var h='<div class="card"><div class="sh"><b>'+lab(calSel)+', '+dstr(calSel)+'</b>'+(calSel<=maxD?'<button class="sec" data-c="go" data-v="'+calSel+'">Tag öffnen</button>':"")+'</div>';
if(C.calKcal)h+='<p class="mu" style="margin:8px 0 0">'+(d.items.length?fmt(sum(calSel).kcal)+" von "+fmt(S.goals.kcal)+" kcal · "+(stt==="ok"?"Ziel erreicht":stt==="miss"?"Ziel verfehlt":"noch offen"):"Nichts getrackt.")+'</p>';
if(C.calIcons)h+=acts.map(function(x){return'<div class="row" style="margin-top:8px"><span>'+x.ic+' '+esc(x.n)+'</span><b>'+fmt(x.kcal)+' kcal</b></div>'}).join("");
if(dTasks.length)h+=dTasks.map(function(t){return'<div class="row" style="margin-top:8px"><span>'+(t.done?"✅":"⬜")+' '+esc(t.t)+'</span><small class="mu">Aufgabe</small></div>'}).join("");
if(C.calEntries)h+=en.map(function(x){return'<div class="row" style="margin-top:8px"><span>📌 '+esc(x.t)+'</span><button data-c="de3" data-v="'+x.id+'" aria-label="Löschen">×</button></div>'}).join("")+'<div class="g" style="margin-top:10px"><input id="ce" placeholder="Termin / Klausur eintragen …" aria-label="Eintrag"><button class="sec" data-c="ae">Hinzufügen</button></div>';
return h+'</div>'}

function entBanner(k){if(!S.cfg.calEntries)return"";var e=S.entries[k]||[];return e.length?'<div class="chips">'+e.map(function(x){return'<span class="chip">📌 '+esc(x.t)+'</span>'}).join("")+'</div>':""}
function ruleUI(){
  var g=S.goals,r=ruleOf(),kc=fmt(g.kcal),tol=g.tol||10;
  var minK=fmt(Math.round(g.kcal*(1-tol/100))),maxK=fmt(Math.round(g.kcal*(1+tol/100)));
  if(g.mode!=="Individuell"){
    var autoTxt=r==="under"
      ?"≤ "+kc+" kcal gegessen werden (automatisch durch Modus „Diät“: −15 % von "+fmt(g.maint)+" kcal)"
      :r==="over"
      ?"≥ "+kc+" kcal erreicht oder überschritten werden (automatisch durch Modus „Aufbau“: +10 % von "+fmt(g.maint)+" kcal)"
      :minK+" – "+maxK+" kcal getroffen werden (±"+tol+" %, automatisch durch „Erhaltung“)";
    var html='<div style="margin-top:12px;padding:10px 12px;background:var(--bg);border:1px solid var(--line);border-radius:12px"><div style="font-size:13px;font-weight:700;color:var(--ok)">✓ Ziel erreicht, wenn …</div><div class="mu" style="margin-top:3px">'+autoTxt+'</div>';
    if(r==="range")html+='<label class="mu" for="tol" style="display:block;margin-top:8px">Erlaubte Abweichung in %</label><input id="tol" type="number" inputmode="numeric" value="'+tol+'">';
    return html+'</div>';
  }
  var descTxt=r==="under"
    ?"Ziel gilt als erreicht, wenn du unter oder genau bei "+kc+" kcal bleibst."
    :r==="over"
    ?"Ziel gilt als erreicht, wenn du "+kc+" kcal erreichst oder darüber liegst."
    :"Ziel gilt als erreicht, wenn du zwischen "+minK+" und "+maxK+" kcal (±"+tol+" %) liegst.";
  return'<p style="margin:14px 0 6px"><b>Ziel erreicht, wenn … <span class="mu">(für „Eigener Plan“)</span></b></p><div class="chips">'+[
    ["under","≤ "+kc+" kcal (drunter)"],
    ["over","≥ "+kc+" kcal (erreicht/drüber)"],
    ["range",minK+"–"+maxK+" kcal (±"+tol+" %)"]
  ].map(function(x){return'<button data-a="rule" data-v="'+x[0]+'" class="'+(r===x[0]?"on":"")+'">'+x[1]+'</button>'}).join("")+'</div><div class="mu" style="margin-top:4px">'+descTxt+'</div>'+(r==="range"?'<label class="mu" for="tol" style="display:block;margin-top:8px">Erlaubte Abweichung in %</label><input id="tol" type="number" inputmode="numeric" value="'+tol+'">':"");
}
function sw(t,k,l,on){return'<button class="chk '+(on?"d":"")+'" data-a="sw" data-t="'+t+'" data-v="'+k+'"><span style="flex:1">'+l+'</span><i>'+(on?"✓":"")+'</i></button>'}
function syncLifeTabAuto(){
  var M=S.cfg.mods||{};
  if(!M.habits&&!M.tasks&&!M.shop&&!M.todo){
    S.cfg.tabs.l=false;
  }
}
function tabsCard(){var T=S.cfg.tabs;return'<section class="card"><div class="sh"><b>🧭 Navigation (Tabs unten)</b><span class="vit-badge">Tabs</span></div><p class="mu" style="margin:6px 0 8px">Home und Einstellungen sind immer sichtbar. Sind alle Life-Bereiche aus, blendet sich Life automatisch aus.</p>'+[["w","🏋️ Training"],["v","📈 Fortschritt"],["r","🍳 Rezepte"],["n","📊 Noten"],["l","🌿 Life (Gewohnheiten, Aufgaben, Einkauf)"],["b","💳 Budget & Ausgaben"]].map(function(x){return sw("tab",x[0],x[1],T[x[0]])}).join("")+'</section>'}
function modsCard(){var M=S.cfg.mods;return'<section class="card"><div class="sh"><b>🧩 Bereiche &amp; Module</b><span class="rmpill">An / Aus</span></div><p class="mu" style="margin:6px 0 8px">Schalte einzelne Bereiche für Home, Fortschritt und Life gezielt ein oder aus.</p>'+[
  ["supps","💊 Supplemente im Home"],
  ["weekly","📊 Wochenrückblick (Sonntag-Auswertung, Symbol oben)"],
  ["weekStats","📈 Vergleich & Wochenüberblick (Home & Fortschritt)"],
  ["dayLook","⚡ Heute im Blick bei Home"],
  ["photos","📸 Fortschrittsfotos bei Fortschritt"],
  ["bodyMeasures","📏 Einzelne Maße bei Fortschritt"],
  ["steps","👟 Schritte-Tracker im Home"],
  ["habits","🔥 Gewohnheiten & Streaks (Life)"],
  ["todo","📝 To-do-Liste (Life)"],
  ["tasks","✅ Aufgaben & Hausaufgaben (Life & Kalender)"],
  ["mood","🧠 Stimmung & Kurz-Tagebuch (Home)"],
  ["shop","🛒 Einkaufsliste (Life)"]
].map(function(x){return sw("mod",x[0],x[1],M[x[0]]!==false)}).join("")+sw("cfg","autoMicros","🧬 Fehlende Vitamine & Mikros per KI ergänzen",S.cfg.autoMicros!==false)+'</section>'}
function calCard(){var c=S.cfg;return'<section class="card"><div class="sh"><b>📅 Kalender-Anzeige</b><span class="vit-badge">Kalender</span></div>'+[["calKcal","Kalorienziel pro Tag (grün/rot)"],["calIcons","Sport-Symbole"],["calEntries","Termine, Klausuren & Aufgaben"]].map(function(x){return sw("cfg",x[0],x[1],c[x[0]])}).join("")+'</section>'}

/* Automatische Sicherung: Ordner (Chrome/Edge am PC) oder Teilen (Handy -> Drive, iCloud, Dateien) */
var _mdb=null,bakDir=null,bakPerm="",bakTimer=null;
function mdb(){return _mdb||(_mdb=new Promise(function(res,rej){try{var r=indexedDB.open("fit-meta",1);r.onupgradeneeded=function(){r.result.createObjectStore("kv")};r.onsuccess=function(){res(r.result)};r.onerror=function(){rej(r.error)}}catch(e){rej(e)}}))}
function metaGet(k){return mdb().then(function(db){return new Promise(function(res){var q=db.transaction("kv").objectStore("kv").get(k);q.onsuccess=function(){res(q.result)};q.onerror=function(){res(null)}})})}
function metaSet(k,v){return mdb().then(function(db){return new Promise(function(res){var tx=db.transaction("kv","readwrite");if(v==null)tx.objectStore("kv").delete(k);else tx.objectStore("kv").put(v,k);tx.oncomplete=function(){res()};tx.onerror=function(){res()}})})}
function canDir(){return typeof window.showDirectoryPicker==="function"}
async function backupPayload(){var o=slimObj();try{o._photos=await idbAll()}catch(e){o._photos=[]}o._exportedAt=new Date().toISOString();return JSON.stringify(o)}
async function bakCheckPerm(ask){if(!bakDir)return(bakPerm="");try{var o={mode:"readwrite"};var p=await bakDir.queryPermission(o);if(p!=="granted"&&ask)p=await bakDir.requestPermission(o);bakPerm=p}catch(e){bakPerm="denied"}return bakPerm}
async function writeBackupToDir(silent){
  if(!bakDir)return false;if(await bakCheckPerm(!silent)!=="granted"){if(!silent)showToast("Kein Zugriff auf den Sicherungsordner.",true);return false}
  var txt=await backupPayload();
  var put=async function(name){var fh=await bakDir.getFileHandle(name,{create:true});var w=await fh.createWritable();await w.write(txt);await w.close()};
  await put("fitness-backup-aktuell.json");
  if(S.ui.lastDirDaily!==today){await put("fitness-backup-"+today+".json");S.ui.lastDirDaily=today;
    try{var old=[];for await(var ent of bakDir.values()){var m=/^fitness-backup-(\d{4}-\d{2}-\d{2})\.json$/.exec(ent.name);if(m&&m[1]<shift(today,-30))old.push(ent.name)}for(var i=0;i<old.length;i++)await bakDir.removeEntry(old[i])}catch(e){}}
  S.ui.lastAutoBak=new Date().toISOString();S.ui.lastExportAt=today;try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}
  if(!silent)showToast("💾 Sicherung in „"+bakDir.name+"“ gespeichert.");return true;
}
function scheduleDirBackup(){if(!bakDir||bakPerm!=="granted")return;clearTimeout(bakTimer);bakTimer=setTimeout(function(){writeBackupToDir(true).then(function(ok){if(ok&&view==="z")refreshBakStatus()}).catch(function(){})},15000)}
async function shareBackup(){
  var txt=await backupPayload(),name="fitness-backup-"+today+".json";
  var file;try{file=new File([txt],name,{type:"application/json"})}catch(e){file=null}
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})){
    try{await navigator.share({files:[file],title:"VitaLeo Backup",text:"Backup vom "+dstr(today)});S.ui.lastExportAt=today;save();showToast("Backup geteilt.");render();return}catch(e){if(e&&e.name==="AbortError")return}
  }
  exportAll();
}
async function backupNow(){if(bakDir){var ok=await writeBackupToDir(false);if(ok){render();return}}if(navigator.canShare)return shareBackup();exportAll()}
function bakFreqDays(){var f=S.cfg.bakFreq||"w";return f==="off"?0:f==="d"?1:f==="14"?14:7}
function refreshBakStatus(){var el=$("bak_status");if(!el)return;var t=S.ui.lastAutoBak?new Date(S.ui.lastAutoBak):null;
  el.textContent=bakDir?("Ordner: „"+bakDir.name+"“ · "+(bakPerm==="granted"?"aktiv":"Zugriff bestätigen nötig")+(t?" · letzte Sicherung "+t.toLocaleDateString("de-DE")+" "+t.toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"}):"")):(canDir()?"Noch kein Ordner gewählt.":"Dieser Browser kann nicht automatisch in Ordner schreiben – nutze „Backup teilen“.")}
function autoBakCard(){
  var f=S.cfg.bakFreq||"w";
  var h='<section class="card"><div class="sh"><b>☁️ Automatische Sicherung</b><span class="vit-badge">'+(bakDir&&bakPerm==="granted"?"Aktiv":"Cloud")+'</span></div>';
  h+='<p class="mu" style="margin:6px 0 10px">'+(canDir()?'Wähle einen Ordner, der mit deiner Cloud synchronisiert wird (z. B. Google Drive, OneDrive oder iCloud Drive am PC). Die App speichert dort automatisch nach Änderungen „fitness-backup-aktuell.json“ und einmal pro Tag eine Tageskopie (30 Tage).':'Am Handy: „Backup teilen“ öffnet das Teilen-Menü – wähle dort Google Drive, iCloud Drive oder Dateien. Die App erinnert dich automatisch, wenn die nächste Sicherung fällig ist.')+'</p>';
  h+='<p class="mu" id="bak_status" style="margin:0 0 10px;font-size:13px"></p><div class="two">';
  if(canDir())h+=(bakDir?(bakPerm!=="granted"?'<button class="pri" data-a="bakperm" style="background:var(--o)">Zugriff bestätigen</button>':'<button class="pri" data-a="baknow" style="background:var(--o)">Jetzt sichern</button>')+'<button class="sec" data-a="bakdirx">Ordner trennen</button>':'<button class="pri" data-a="bakdir" style="background:var(--o)">📁 Ordner wählen</button><button class="sec" data-a="bakshare">Backup teilen</button>');
  else h+='<button class="pri" data-a="bakshare" style="background:var(--o)">📤 Backup teilen</button><button class="sec" data-a="exp">⬇️ Herunterladen</button>';
  h+='</div><p class="mu" style="margin:12px 0 6px;font-size:13px">Erinnerung auf dem Homescreen</p><div class="chips" role="radiogroup" aria-label="Backup-Erinnerung" style="margin:0">'+[["off","Aus"],["d","Täglich"],["w","Wöchentlich"],["14","Alle 14 Tage"]].map(function(o){return'<button type="button" role="radio" aria-checked="'+(f===o[0])+'" data-a="bakfreq" data-v="'+o[0]+'" class="'+(f===o[0]?"on":"")+'">'+o[1]+'</button>'}).join("")+'</div></section>';
  return h;
}
metaGet("bakdir").then(function(hd){if(hd){bakDir=hd;return bakCheckPerm(false).then(function(){if(bakPerm==="granted")scheduleDirBackup();if(view==="z")render()})}}).catch(function(){});
function backupCard(){
  var st=loadAutoBackups();
  var snaps=st.daily.slice().reverse().concat(st.weekly.slice().reverse());
  var snapHtml=snaps.length?snaps.slice(0,6).map(function(x){
    var lbl=(x.kind==="weekly"?"Wochen-Snapshot (ab "+x.stamp+")":"Tages-Snapshot ("+x.stamp+")");
    return'<div class="row" style="margin-bottom:6px"><div><b>'+esc(lbl)+'</b><small>'+esc(x.ts.slice(0,16).replace("T"," "))+' Uhr</small></div><button class="sec" style="width:auto;min-height:36px;padding:0 10px;font-size:13px" data-a="abrest" data-abk="'+x.kind+'" data-v="'+esc(x.id)+'">Laden</button></div>';
  }).join(""):'<p class="mu" style="margin:6px 0 0">Noch keine automatischen Snapshots angelegt.</p>';
  var safety="";
  try{var pr=JSON.parse(localStorage.getItem(PRE_KEY));if(pr&&pr.ts)safety='<div class="row" style="margin-bottom:6px"><div><b>Stand vor der letzten Wiederherstellung</b><small>'+esc(pr.ts.slice(0,16).replace("T"," "))+' Uhr</small></div><button class="sec" style="width:auto;min-height:36px;padding:0 10px;font-size:13px" data-a="abrest" data-abk="safety" data-v="safety">Laden</button></div>'}catch(e){}
  return'<section class="card"><b>Backup &amp; Datensicherung</b><p class="mu" style="margin:4px 0 10px">Autospeichern läuft bei jeder Änderung. Zusätzlich legt die App automatisch Tages- (max. 7) und Wochen-Backups (max. 4) an. Die Snapshots liegen im selben Browser-Speicher wie deine Daten: Löschst du die Browserdaten, sind sie auch weg. Nur der JSON-Export (inklusive Fotos, ohne API-Schlüssel) schützt dich wirklich.</p><div class="two"><button class="sec" data-a="exp">⬇️ JSON exportieren</button><button class="sec" data-a="imp">⬆️ JSON importieren</button></div><p class="mu" style="margin:8px 0 0">Import und „Laden“ ersetzen den aktuellen Stand. Vorher wird er automatisch als Sicherheitskopie abgelegt.</p><div style="margin-top:10px"><button class="sec" style="width:100%" data-a="abnow">🔄 Jetzt Auto-Snapshot sichern</button></div><div style="margin-top:12px"><div class="mu" style="margin-bottom:6px">Automatische Snapshots</div>'+safety+snapHtml+'</div><div id="off_status" class="mu" style="margin-top:10px;padding-top:8px;border-top:1px solid var(--line)">Status wird geprüft …</div><div style="margin-top:10px"><button class="sec" style="width:100%;border-color:var(--bad);color:#FCA5A5" data-a="fullreset">⚠️ Alle Daten zurücksetzen</button></div><input id="impf" type="file" accept=".json,application/json" hidden></section>';
}

var TB=[
  ["t","Home",'<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'],
  ["w","Training",'<path d="M3 9v6M6.5 6v12M17.5 6v12M21 9v6M6.5 12h11"/>'],
  ["v","Fortschritt",'<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>'],
  ["r","Rezepte",'<path d="M3 12h18a8 8 0 0 1-8 8h-2a8 8 0 0 1-8-8zM8 8c0-2 2-2 2-4M13 8c0-2 2-2 2-4"/>'],
  ["n","Noten",'<path d="M4 19h16M7 15V9m5 6V5m5 10v-4"/>'],
  ["l","Life",'<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'],
  ["b","Budget",'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>'],
  ["z","Einst.",'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>']
];
function renderTabs(){var T=S.cfg.tabs;$("tabs").innerHTML=TB.filter(function(x){return x[0]==="t"||x[0]==="z"||T[x[0]]}).map(function(x){return'<button data-v="'+x[0]+'" class="'+(view===x[0]?"on":"")+'"><svg viewBox="0 0 24 24">'+x[2]+'</svg>'+x[1]+'</button>'}).join("")}

function refreshOfflineStatus(){
  var el=$("off_status");if(!el)return;
  var usedBytes=0;
  try{Object.keys(localStorage).forEach(function(k){usedBytes+=(k.length+(localStorage.getItem(k)||"").length)*2})}catch(e){}
  var kb=(usedBytes/1024).toFixed(1);
  var swOn=!!(navigator.serviceWorker&&navigator.serviceWorker.controller);
  var netTxt=navigator.onLine?"online":"offline";
  var pers=persistOk===true?"ja":persistOk===false?"nein (Browser entscheidet)":"unbekannt";
  el.textContent="Netz: "+netTxt+" · Offline-Cache: "+(swOn?"aktiv":"nicht aktiv (braucht HTTPS-Hosting mit sw.js neben der Datei)")+" · Speicher geschützt: "+pers+" · Daten: ~"+kb+" KB";
}
var _rv=null;
function render(){syncLifeTabAuto();var T=S.cfg.tabs||{};if(view!=="t"&&view!=="z"&&T[view]===false)view="t";applyRoutinesForDate(cur);renderTabs();var fn=({t:vT,v:vV,w:vW,r:vR,z:vZ,n:vN,l:vL,b:vB})[view]||vT;$("app").innerHTML=fn();hydratePhotos();refreshOfflineStatus();try{refreshBakStatus()}catch(e){}if(_rv!==view){window.scrollTo(0,0);_rv=view}}
$("tabs").addEventListener("click",function(e){var b=e.target.closest("button");if(b){view=b.dataset.v;zOpen=false;render()}});
function syncGoalMode(recalcMacros){
  var g=S.goals,m=Math.max(0,parseFloat(g.maint)||0);
  if(g.mode==="Diät"){
    g.rule="under";
    if(m>0){
      g.kcal=Math.round(m*0.85/10)*10;
      if(recalcMacros)setMacros(2);
    }
  }else if(g.mode==="Aufbau"){
    g.rule="over";
    if(m>0){
      g.kcal=Math.round(m*1.10/10)*10;
      if(recalcMacros)setMacros(1.8);
    }
  }else if(g.mode==="Erhaltung"||g.mode==="Reverse"){
    g.mode="Erhaltung";
    g.rule="range";
    if(m>0){g.kcal=Math.round(m/10)*10;if(recalcMacros)setMacros(1.7);}
  }
}
function setMacros(pk){var g=S.goals,w=lastW()||75;if(pk)g.p=Math.round(w*pk);g.f=Math.round(.25*g.kcal/9);g.c=Math.max(0,Math.round((g.kcal-4*g.p-9*g.f)/4))}

/* KI Setup */
var smp=null;try{if(window.claude)window.claude.use("sample").then(function(x){smp=x}).catch(function(){})}catch(e){}
function dm(p){return p==="claude"?"claude-sonnet-4-6":"gemini-3.5-flash-lite"}
function aiKey(){var a=S.ai;return a&&a.k?a.k[a.provider||"gemini"]:""}
function keySmp(){
 var AI_TIMEOUT=45000;
 function aiErr(m){var e=new Error(m);e.api=true;return e}
 function readB64(blob){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(String(r.result).split(",")[1])};r.onerror=function(){rej(aiErr("Das Foto konnte nicht gelesen werden."))};r.readAsDataURL(blob)})}
 /* Handy-Fotos sind oft 5–10 MB groß. Für die KI reichen 1280 px: das lädt in Sekunden statt Minuten und hängt nicht mehr. */
 async function shrink(file){
  try{
   var bmp;
   if(window.createImageBitmap){try{bmp=await createImageBitmap(file,{imageOrientation:"from-image"})}catch(e){bmp=await createImageBitmap(file)}}
   else{bmp=await new Promise(function(res,rej){var im=new Image(),u=URL.createObjectURL(file);im.onload=function(){URL.revokeObjectURL(u);res(im)};im.onerror=function(){URL.revokeObjectURL(u);rej(new Error("img"))};im.src=u})}
   var w=bmp.width||bmp.naturalWidth,h=bmp.height||bmp.naturalHeight,k=Math.min(1,1280/Math.max(w,h)),cw=Math.max(1,Math.round(w*k)),ch=Math.max(1,Math.round(h*k));
   var cv=document.createElement("canvas");cv.width=cw;cv.height=ch;cv.getContext("2d").drawImage(bmp,0,0,cw,ch);
   if(bmp.close){try{bmp.close()}catch(e){}}
   var d=cv.toDataURL("image/jpeg",0.82).split(",")[1];
   if(d&&d.length>100)return{m:"image/jpeg",d:d}
  }catch(e){}
  return{m:file.type||"image/jpeg",d:await readB64(file)}
 }
 async function post(url,headers,body){
  var delays=[0,1200,2800],last;
  for(var attempt=0;attempt<delays.length;attempt++){
   if(delays[attempt])await new Promise(function(resolve){setTimeout(resolve,delays[attempt])});
   var ac=new AbortController(),tm=setTimeout(function(){ac.abort()},AI_TIMEOUT);
   try{
    var response=await fetch(url,{method:"POST",headers:headers,body:body,signal:ac.signal});
    if(response.ok||![429,500,502,503,504].includes(response.status))return response;
    last=response;
    if(attempt===delays.length-1)return response;
   }catch(e){
    if(e&&e.name==="AbortError")throw aiErr("Zeitüberschreitung nach "+Math.round(AI_TIMEOUT/1000)+" s – Verbindung oder KI-Server zu langsam. Bitte nochmal versuchen.");
    throw aiErr("Keine Verbindung zur KI – bitte Internet prüfen.")
   }finally{clearTimeout(tm)}
  }
  return last;
 }
 async function httpErr(r,pv,mdl){
  var txt="";try{txt=await r.text()}catch(e){}
  var m="";try{var j=JSON.parse(txt);m=(j.error&&(j.error.message||j.error.status))||""}catch(e){}
  var s=r.status,pn=pv==="gemini"?"Gemini":"Claude";
  var hint=(s===400||s===401||s===403)?"Schlüssel prüfen (Einstellungen → KI-Zugang) – passt der Anbieter „"+pn+"“ zum Schlüssel?":s===404?"Modell „"+mdl+"“ nicht gefunden – im Feld „Modell“ ein gültiges Modell eintragen.":s===429?"Limit erreicht – kurz warten oder anderes Modell wählen.":s>=500?"KI-Server gerade überlastet – gleich nochmal versuchen.":"";
  return aiErr("KI-Fehler "+s+(hint?": "+hint:"")+(m?" ("+String(m).slice(0,140)+")":""))
 }
 async function call(prompt,o){o=o||{};var imgs=[];
  if(o.images&&o.images.length)imgs=await Promise.all(o.images.map(function(f){return shrink(f)}));
  var ai=S.ai,pv=ai.provider||"gemini",key=aiKey(),mdl=ai.model||dm(pv),r,d,t;
  if(!key)throw aiErr("Kein API-Schlüssel gespeichert (Einstellungen → KI-Zugang).");
  if(pv==="gemini"){
   var parts=[{text:prompt}];imgs.forEach(function(img){parts.push({inline_data:{mime_type:img.m,data:img.d}})});
   var gb={contents:[{parts:parts}]};if(o.json)gb.generationConfig={responseMimeType:"application/json"};
   r=await post("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(mdl)+":generateContent",{"content-type":"application/json","x-goog-api-key":key},JSON.stringify(gb));
   if(!r.ok)throw await httpErr(r,pv,mdl);
   d=await r.json();
   t=((d.candidates&&d.candidates[0]&&d.candidates[0].content&&d.candidates[0].content.parts)||[]).map(function(c){return c.text||""}).join("");
   if(!t){var br=d.promptFeedback&&d.promptFeedback.blockReason;throw aiErr("Die KI hat keine Antwort geliefert"+(br?" ("+br+")":"")+". Bitte anderes Foto oder genauere Beschreibung versuchen.")}
  }else{
   var content=[];imgs.forEach(function(img){content.push({type:"image",source:{type:"base64",media_type:img.m,data:img.d}})});content.push({type:"text",text:prompt});
   r=await post("https://api.anthropic.com/v1/messages",{"content-type":"application/json","x-api-key":key,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},JSON.stringify({model:mdl,max_tokens:1500,messages:[{role:"user",content:content}]}));
   if(!r.ok)throw await httpErr(r,pv,mdl);
   d=await r.json();t=(d.content||[]).map(function(c){return c.text||""}).join("");
   if(!t)throw aiErr("Die KI hat keine Antwort geliefert. Bitte nochmal versuchen.")
  }
  if(o.onText)o.onText({text:t});return{text:t}}
 var f=function(p,o){return call(p,o)};
 f.json=async function(p,o){var r=await call(p,Object.assign({},o,{json:true})),t=r.text||"",a=t.indexOf("{"),b=t.lastIndexOf("}");
  if(a<0||b<a)throw aiErr("Die KI-Antwort war nicht lesbar – bitte nochmal versuchen.");
  try{return JSON.parse(t.slice(a,b+1))}catch(e){throw aiErr("Die KI-Antwort war nicht lesbar – bitte nochmal versuchen.")}};
 f.limits=async function(){return{images:true}};
 return f}
function initKey(){if(!window.claude&&aiKey())smp=keySmp()}
initKey();
function aiCard(){if(window.claude)return"";var pv=(S.ai&&S.ai.provider)||"gemini",k=aiKey(),g=pv==="gemini";
return'<section class="card"><b>KI-Zugang</b><p class="mu">Für Foto-Erkennung &amp; Rezepte kannst du hier einen eigenen API-Schlüssel eintragen. Er bleibt nur in diesem Browser und wird nicht mit exportiert.</p><div class="chips"><button data-a="apv" data-v="gemini" class="'+(g?"on":"")+'">Gemini</button><button data-a="apv" data-v="claude" class="'+(g?"":"on")+'">Claude</button></div>'+
(k?'<p style="color:var(--ok)">✓ Schlüssel gespeichert</p>':"")+'<input id="ak" type="password" autocomplete="off" placeholder="API-Schlüssel" aria-label="API-Schlüssel"><label class="mu" for="am" style="display:block;margin-top:8px">Modell</label><input id="am" value="'+esc((S.ai&&S.ai.model)||dm(pv))+'"><div class="two"><button class="sec" data-a="akd">Entfernen</button><button class="pri" data-a="aks" style="min-height:46px">Speichern</button></div></section>'}

/* Export / Import (ohne API-Schlüssel, mit Fotos) */
async function exportAll(){
  var o=slimObj();
  try{o._photos=await idbAll()}catch(e){o._photos=[]}
  S.ui.lastExportAt=today;save();
  var blob=new Blob([JSON.stringify(o)],{type:"application/json"}),url=URL.createObjectURL(blob),aEl=document.createElement("a");
  aEl.href=url;aEl.download="fitness-tracker-backup-"+today+".json";document.body.appendChild(aEl);aEl.click();aEl.remove();
  setTimeout(function(){URL.revokeObjectURL(url)},4000);
  showToast("JSON-Backup exportiert ("+(o._photos.length)+" Fotos).");
  render();
}
async function importAll(text){
  if(typeof text!=="string"||text.length>60*1024*1024){showToast("Backup-Datei ist zu groß oder ungültig.",true);return}
  var d;try{d=JSON.parse(text)}catch(e){showToast("Die Datei ist kein gültiges JSON-Backup.",true);return}
  if(!isValidBackupData(d)){showToast("Ungültige Backup-Datei oder falsches Format.",true);return}
  var photos=Array.isArray(d._photos)?d._photos:[];delete d._photos;delete d.ai;
  photos=photos.filter(function(p){return p&&typeof p.id==="string"&&/^[\w.-]{1,80}$/.test(p.id)&&typeof p.img==="string"&&/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(p.img)});
  savePreRestore();
  replaceState(d);
  for(var i=0;i<photos.length;i++){var p=photos[i];if(p&&p.id&&p.img){try{await idbPut(p.id,p.img)}catch(e){}}}
  await migratePhotos();
  showToast("Backup importiert. Der vorherige Stand liegt als Sicherheitskopie bereit.");
  render();
}

/* App Event Listener */
$("app").addEventListener("change",function(e){var t=e.target;
if(t.id==="train_prog_pick"){window._trainProgName=t.value;render();return}
if(t.dataset.sc!=null){var scA=suppEnsure(t.dataset.sc),scC=scA[+t.dataset.i],scF=t.dataset.f;if(scC){if(scF==="v")scC.v=Math.max(0,parseFloat(t.value)||0);else if(scF==="u")scC.u=t.value;else if(scF==="k"){scC.k=t.value;scC.u=nutUnit(t.value)}}save();if(scF==="k"){zOpen=true;render()}return}
if(t.id==="tol"){S.goals.tol=parseFloat(t.value)||10;save();return}
if(t.id==="maint"){
  var mv=parseFloat(t.value);
  if(mv>0){
    S.goals.maint=Math.round(mv);
    if(S.goals.mode==="Diät"||S.goals.mode==="Aufbau"){
      syncGoalMode(true);
      save();
      render();
    }else{
      save();
    }
  }
  return;
}
if(t.id==="gwk"){S.grades.wk=Math.min(100,Math.max(0,parseFloat(t.value)||0));save();render();return}
if(t.dataset.abi){S.grades.abi[t.dataset.abi]=t.value;save();render();return}
if(t.id==="impf"){var f=t.files[0];if(!f)return;var r=new FileReader();r.onload=function(){importAll(r.result).catch(function(){showToast("Fehler beim Lesen der Backup-Datei.",true)})};r.readAsText(f);t.value="";return}
if(t.dataset.lib!=null){var lx=S.exercises[+t.dataset.lib],lf=t.dataset.lf;if(lx){lx[lf]=lf==="n"?t.value:(parseFloat(t.value)||0);save()}return}
if(t.dataset.pn!=null){S.plans[+t.dataset.pn].n=t.value;save();return}
if(t.dataset.f){var x=S.plans[+t.dataset.p].ex[+t.dataset.e];x[t.dataset.f]=t.dataset.f==="n"?t.value:t.dataset.f==="u"?t.checked:(parseFloat(t.value)||0);save();return}
if(t.id==="pp_date"){window._pphotoDate=t.value;return}
if(t.id==="pp_type"){window._pphotoType=t.value;return}
if(t.id==="pp_note"){window._pphotoNote=t.value;return}
if(t.id==="pp_file_inp"&&t.files&&t.files[0]){handleProgressPhotoFile(t.files[0]);return}});

$("app").addEventListener("input",function(e){var t=e.target,R=window._rb;if(!R)return;
  if(t.id==="rb_q"){window._rbq=t.value;$("rb_res").innerHTML=rbResHtml(t.value);return}
  if(t.dataset&&t.dataset.rbg!=null){var it=R.items[+t.dataset.rbg];if(it){it.g=Math.max(0,parseFloat(t.value)||0);$("rb_sum").innerHTML=rbSumHtml(R);var sm=t.parentNode.querySelector(".rbn small"),p=prodOf(it.k)||{};if(sm)sm.textContent=fmt(Math.round((+p.kcal||0)*it.g/100))+" kcal"}return}
  if(t.id==="rb_por"){R.por=t.value;$("rb_sum").innerHTML=rbSumHtml(R);return}
  if(t.id==="rb_n")R.n=t.value;if(t.id==="rb_steps")R.steps=t.value;
});
$("app").addEventListener("keydown",function(e){if(e.key==="Enter"&&e.target.id==="rb_q"){e.preventDefault();var fb=document.querySelector("#rb_res [data-a=rbadd]");if(fb)fb.click();return}if(e.key==="Enter"&&(e.target.id==="ntodo"||e.target.id==="ntdl")){e.preventDefault();var bt=document.querySelector(e.target.id==="ntodo"?"[data-a=tdadd]":"[data-a=tdnlsave]");if(bt)bt.click()}});
$("app").addEventListener("click",function(e){var b=e.target.closest("[data-a]");if(!b)return;var a=b.dataset.a,v=b.dataset.v;
if(/^(spreset|scadd|scdel|as|ds|sg|mode|rule|rstep|ep|sv2|ae|de|dp|np)$/.test(a)&&view==="z")zOpen=true;
if(a==="pd"){cur=shift(cur,-1)}else if(a==="nd"){if(cur<maxD)cur=shift(cur,1)}
else if(a==="cal"){cm=cur.slice(0,7);calSel=cur;renderCal();$("calm").hidden=false;return}
else if(a==="day"){renderDayModal();$("daym").hidden=false;return}
else if(a==="bakack"){S.ui.lastBackupPrompt=today;save();showToast("Erinnerung ausgeblendet.");}
else if(a==="week"){renderWeek();$("weekm").hidden=false;render();return}
else if(a==="open"){openSheet(v);return}else if(a==="scan"){openSheet("",1);return}else if(a==="aopen"){openAct();return}
else if(a==="rng"){S.ui.range=v;save()}
else if(a==="apv"){S.ai=S.ai||{};S.ai.provider=v;S.ai.model="";save();if(!window.claude)smp=null;initKey()}
else if(a==="aks"){var kk=$("ak").value.trim();S.ai=S.ai||{};S.ai.k=S.ai.k||{};var pv2=S.ai.provider||"gemini";if(kk)S.ai.k[pv2]=kk;S.ai.provider=pv2;S.ai.model=$("am").value.trim();save();initKey()}
else if(a==="akd"){if(S.ai&&S.ai.k)delete S.ai.k[S.ai.provider||"gemini"];if(!window.claude)smp=null;save()}
else if(a==="mt"){var mm=S.ui.m=S.ui.m||{};mm[v]=((mm[v]||0)+1)%3;save()}
else if(a==="rule"){S.goals.rule=v;save()}
else if(a==="sw"){if(b.dataset.t==="tab"){if(v==="l"&&!S.cfg.tabs.l&&!S.cfg.mods.habits&&!S.cfg.mods.tasks&&!S.cfg.mods.shop&&!S.cfg.mods.todo){S.cfg.mods.todo=true;S.cfg.tabs.l=true;}else{S.cfg.tabs[v]=!S.cfg.tabs[v];}}else if(b.dataset.t==="mod"){S.cfg.mods[v]=(S.cfg.mods[v]===false)?true:!S.cfg.mods[v];syncLifeTabAuto();}else{S.cfg[v]=!S.cfg[v];}save()}
else if(a==="gl"){S.grades.level=v;if(v==="ober"&&!S.grades.hj)S.grades.hj=1;save()}
else if(a==="ghj"){S.grades.hj=+v;save()}
else if(a==="gas"){var gn=$("gs").value.trim();if(!gn){$("gs").focus();return}S.grades.subjects.push({id:Date.now(),n:gn,items:[]});save()}
else if(a==="gopen"){_rv=null;window._gSub=v;window._gMan=false;window._gT="M"}
else if(a==="gmanopen"){_rv=null;window._gMan=true}
else if(a==="gback"){_rv=null;if(window._gMan)window._gMan=false;else window._gSub=null}
else if(a==="gtype"){window._gT=v;var gb=b.parentNode.querySelectorAll("button");for(var gi=0;gi<gb.length;gi++){var on=gb[gi]===b;gb[gi].classList.toggle("on",on);gb[gi].setAttribute("aria-checked",on)}return}
else if(a==="gag"){var G=S.grades,ob2=G.level==="ober",sj2=G.subjects.filter(function(x){return String(x.id)===String(window._gSub)})[0],gv=parseFloat($("gv").value);if(!sj2)return;if(!(ob2?gv>=0&&gv<=15:gv>=1&&gv<=6)){$("ge").textContent=ob2?"Gib Punkte von 0 bis 15 ein.":"Gib eine Note von 1 bis 6 ein.";return}
sj2.items.push({id:Date.now(),v:ob2?Math.round(gv):gv,t:window._gT||"M",h:ob2?+$("gh").value:0,lv:G.level,d:today});G.ls=sj2.id;save()}
else if(a==="gdg"){var sj=S.grades.subjects.filter(function(x){return String(x.id)===b.dataset.s})[0];if(sj)sj.items=sj.items.filter(function(x){return String(x.id)!==v});save()}
else if(a==="gds"){var gsx=S.grades.subjects.filter(function(x){return String(x.id)===v})[0];if(gsx&&gsx.items.length&&!window.confirm("Fach „"+gsx.n+"“ mit "+gsx.items.length+" Noten wirklich löschen?"))return;S.grades.subjects=S.grades.subjects.filter(function(x){return String(x.id)!==v});save()}
else if(a==="ep"){EP=S.plans[+v].id}
else if(a==="sv2"){var q2=S.plans[+v],pc=b.closest("section"),ni=pc.querySelector("[data-pn]");if(ni.value.trim())q2.n=ni.value.trim();pc.querySelectorAll("[data-f]").forEach(function(el){var ex=q2.ex[+el.dataset.e],f=el.dataset.f;if(ex)ex[f]=f==="n"?el.value:f==="u"?el.checked:(parseFloat(el.value)||0)});q2.ex=q2.ex.filter(function(x){return String(x.n).trim()});EP=null;save()}
else if(a==="adel"){wr(cur).acts=(day(cur).acts||[]).filter(function(x){return String(x.id)!==v});save()}
else if(a==="wc"){var xw=parseFloat($("wc").value);if(!(xw>0)){$("wc").focus();return}var dw=wr(cur);dw.water=Math.max(0,dw.water+xw*+v);save()}
else if(a==="gon"){if(S.cfg.tabs.n){view="n";window._gSub=null;window._gMan=false}else showToast("Noten sind in den Einstellungen deaktiviert.",true)}else if(a==="goz"){view="z";zOpen=true}
else if(a==="gol"){if(S.cfg.tabs.l)view="l";else showToast("Life & Einkaufsliste sind in den Einstellungen deaktiviert.",true)}
else if(a==="cpmeal"){openCopyMealDialog(v);return}
else if(a==="mtog"){var mo2=(S.ui.mo=S.ui.mo||{});mo2[v]=!mo2[v];save()}
else if(a==="edititem"){openEditItem(v);return}
else if(a==="editact"){openEditAct(v);return}
else if(a==="editbg"){openEditBg(v);return}
else if(a==="fullreset"){if(window.confirm("Wirklich alle gespeicherten Daten unwiderruflich löschen?")){localStorage.removeItem(K);localStorage.removeItem(BAK_KEY);localStorage.removeItem(PRE_KEY);try{indexedDB.deleteDatabase("fit-photos")}catch(e){}location.reload()}return}
else if(a==="del"){var dd=wr(cur),gone=dd.items.filter(function(x){return String(x.id)===v})[0];if(gone&&gone.wml){dd.water=Math.max(0,(dd.water||0)-gone.wml);showToast("Eintrag gelöscht – "+gone.wml+" ml auch vom Wasser abgezogen.")}dd.items=dd.items.filter(function(x){return String(x.id)!==v});save()}
else if(a==="wq"){var dq=wr(cur),qv=+v;dq.water=Math.max(0,(dq.water||0)+qv);window._lastWq={d:cur,v:qv};save();showToast("💧 +"+qv+" ml Wasser")}
else if(a==="wqundo"){if(window._lastWq&&window._lastWq.d===cur){var du=wr(cur);du.water=Math.max(0,(du.water||0)-window._lastWq.v);window._lastWq=null;save()}}
else if(a==="wa"){var d=wr(cur);d.water=Math.max(0,d.water+ +v);save()}
else if(a==="stp"){var ds=wr(cur);ds.steps=Math.max(0,(ds.steps||0)+ +v);save()}
else if(a==="stpset"){var sv=parseInt($("stpin").value,10);if(sv>=0){wr(cur).steps=sv;save()}}
else if(a==="sp"){var d2=wr(cur),n=S.supps[+v];d2.supps[n]=!d2.supps[n];save()}
else if(a==="hb"){var dh=wr(cur);dh.habits[v]=!dh.habits[v];save()}
else if(a==="mood"){wr(cur).mood=+v;save()}
else if(a==="savenote"){wr(cur).note=$("dnote").value.trim();save()}
else if(a==="hadd"){var hn=$("nhb").value.trim();if(hn){S.habits.push({id:"h"+Date.now(),n:hn});save()}}
else if(a==="hdel"){S.habits=S.habits.filter(function(x){return x.id!==v});save()}
else if(a==="tkadd"){var tn=$("ntk").value.trim();if(!tn){$("ntk").focus();return}S.tasks.push({id:"t"+Date.now(),t:tn,due:$("ntkd").value||"",done:false});save();showToast("Aufgabe in Liste gespeichert.")}
else if(a==="tdadd"){var tdn=$("ntodo").value.trim();if(!tdn){$("ntodo").focus();return}window._tdDraft="";S.todos.push({id:"td"+Date.now(),t:tdn.slice(0,200),done:false,list:tdCur(),rep:S.ui.tdRep||""});save();render();setTimeout(function(){var x=$("ntodo");if(x)x.focus()},0);return}
else if(a==="tdchk"){S.todos.forEach(function(x){if(x.id===v){var was=tdIsDone(x);x.done=!was;x.doneOn=x.done?today:""}});save()}
else if(a==="tdlist"){S.ui.tdList=v;window._tdNewList=false;save()}
else if(a==="tdrep"){window._tdDraft=$("ntodo")?$("ntodo").value:"";S.ui.tdRep=v;save()}
else if(a==="tdnl"){window._tdNewList=!window._tdNewList;render();setTimeout(function(){var x=$("ntdl");if(x)x.focus()},0);return}
else if(a==="tdnlsave"){var ln=($("ntdl").value||"").trim().replace(/[<>"'`]/g,"").slice(0,30);if(!ln){$("ntdl").focus();return}var LL=tdLists();if(LL.indexOf(ln)<0)LL.push(ln);S.ui.tdList=ln;window._tdNewList=false;save();showToast("Liste „"+ln+"“ angelegt.")}
else if(a==="tdldel"){var cntL=S.todos.filter(function(x){return x.list===v}).length;if(!confirm("Liste „"+v+"“"+(cntL?" mit "+cntL+" To-dos":"")+" löschen?"))return;S.todoLists=tdLists().filter(function(l){return l!==v});S.todos=S.todos.filter(function(x){return x.list!==v});S.ui.tdList="Allgemein";save()}
else if(a==="tdprio"){S.todos.forEach(function(x){if(x.id===v)x.prio=!x.prio});save()}
else if(a==="tddel"){S.todos=S.todos.filter(function(x){return x.id!==v});save()}
else if(a==="tdclr"){S.todos=S.todos.filter(function(x){return !(x.done&&!x.rep&&(x.list||"Allgemein")===tdCur())});save()}
else if(a==="tkd"){S.tasks.forEach(function(x){if(x.id===v)x.done=!x.done});save()}
else if(a==="tkdel"){S.tasks=S.tasks.filter(function(x){return x.id!==v});save()}
else if(a==="shadd"){var sn=$("nsh").value.trim();if(sn){S.shop.push({id:"s"+Date.now(),n:sn,d:false});save()}}
else if(a==="shfav"){Object.keys(S.products).forEach(function(k){var p=S.products[k];if(p.fav&&!S.shop.some(function(x){return x.n.toLowerCase()===p.n.toLowerCase()}))S.shop.push({id:"s"+Date.now()+Math.random(),n:p.n,d:false})});save()}
else if(a==="shmeal"){(day(cur).items||[]).forEach(function(it){if(it.n&&!S.shop.some(function(x){return x.n.toLowerCase()===it.n.toLowerCase()}))S.shop.push({id:"s"+Date.now()+Math.random(),n:it.n,d:false})});save()}
else if(a==="shchk"){S.shop.forEach(function(x){if(x.id===v)x.d=!x.d});save()}
else if(a==="shdel"){S.shop=S.shop.filter(function(x){return x.id!==v});save()}
else if(a==="shclr"){S.shop=S.shop.filter(function(x){return !x.d});save()}
else if(a==="bgadd"){var bn=$("bg_n").value.trim(),bv=parseFloat($("bg_v").value);if(bn&&bv>0){S.budget.push({id:"b"+Date.now(),n:bn,v:bv,c:$("bg_c").value,d:$("bg_d").value||today});save()}}
else if(a==="bgdel"){S.budget=S.budget.filter(function(x){return x.id!==v});save()}
else if(a==="exp"){exportAll();return}
else if(a==="baknow"){backupNow();return}
else if(a==="bakshare"){shareBackup();return}
else if(a==="bakfreq"){S.cfg.bakFreq=v;save()}
else if(a==="bakdir"){window.showDirectoryPicker({id:"fitness-backup",mode:"readwrite"}).then(function(hd){bakDir=hd;bakPerm="granted";return metaSet("bakdir",hd)}).then(function(){return writeBackupToDir(false)}).then(function(){render()}).catch(function(e){if(!e||e.name!=="AbortError")showToast("Ordner konnte nicht verwendet werden.",true)});return}
else if(a==="bakperm"){bakCheckPerm(true).then(function(p){if(p==="granted")return writeBackupToDir(false)}).then(function(){render()});return}
else if(a==="bakdirx"){bakDir=null;bakPerm="";metaSet("bakdir",null);render();showToast("Sicherungsordner getrennt.");return}
else if(a==="rtadd"){var wd=+$("rt_wd").value,spId=$("rt_sp").value,rn=$("rt_n").value.trim(),plId=$("rt_pl").value,dur=Math.max(5,parseInt($("rt_dur").value,10)||60);S.routines.push({id:"rt"+Date.now(),wd:wd,spId:spId,n:rn,planId:plId,dur:dur,autoDismiss:true});save();showToast("Wochentags-Routine gespeichert.");}
else if(a==="rtdel"){S.routines=S.routines.filter(function(r){return r.id!==v});save();showToast("Routine entfernt.");}else if(a==="abnow"){runAutoBackup(true);showToast("Auto-Snapshot aktualisiert.");render();return}else if(a==="abrest"){restoreAutoBackup(b.dataset.abk,v);return}
else if(a==="imp"){$("impf").click();return}
else if(a==="libadd"){var ln=$("lib_n").value.trim();if(!ln){$("lib_n").focus();return}S.exercises.push({id:"ex"+Date.now(),n:ln,s:Math.max(1,+$("lib_s").value||3),r:Math.max(1,+$("lib_r").value||10),w:Math.max(0,+$("lib_w").value||0)});save();zOpen=true;showToast("Übung in Bibliothek gespeichert.")}
else if(a==="libdel"){S.exercises.splice(+v,1);save()}
else if(a==="addlibplan"){var li=$("lib_plan_"+v),lx=li&&S.exercises[+li.value];if(lx)S.plans[+v].ex.push({n:lx.n,s:lx.s,r:lx.r,w:lx.w,u:false});save()}
else if(a==="improve"){var nm=decodeURIComponent(v),curx=prog()[nm]||[],last=curx[curx.length-1];if(last)openImproveDialog(nm,last)}
else if(a==="np"){var nn=$("npn").value.trim();if(!nn){$("npn").focus();return}var npid=Date.now();S.plans.push({id:npid,n:nn,days:[],ex:[]});EP=npid;save()}
else if(a==="dp"){var pid=S.plans[+v].id;S.plans.splice(+v,1);Object.keys(S.days).forEach(function(k){var tt=S.days[k].train;if(tt&&tt.plan===pid)delete tt.plan});save()}
else if(a==="ae"){S.plans[+v].ex.push({n:"",s:3,r:10,w:0});save()}
else if(a==="de"){S.plans[+b.dataset.p].ex.splice(+v,1);save()}
else if(a==="ptab"){S.ui.progressTab=v;save();render();return}
else if(a==="sb"){var dt=$("b_d").value||today,o=S.body[dt]||{},any=0;BF.forEach(function(f){var x=parseFloat($("b_"+f[0]).value);if(x>0){o[f[0]]=x;any=1}});if(!any){$("bm").textContent="Trage mindestens einen Wert ein.";return}S.body[dt]=o;save()}
else if(a==="db"){delete S.body[v];save()}
else if(a==="picksv"){window._selSavedRec=(window._selSavedRec===v)?"":v;render();return}
else if(a==="rbnew"){window._rb={n:"",por:1,items:[],steps:""};window._rbq="";render();setTimeout(function(){var x=$("rb_n");if(x){x.scrollIntoView({block:"center"});x.focus()}},0);return}
else if(a==="rbx"){window._rb=null;window._rbq="";render();return}
else if(a==="rbadd"){var R=window._rb;if(R){R.n=$("rb_n").value;R.steps=$("rb_steps").value;R.por=$("rb_por").value;var pa=prodOf(v);if(pa){R.items.push({k:v,n:pa.n,g:pa.pc>0?pa.pc:100});window._rbq="";render();setTimeout(function(){var x=$("rb_q");if(x){x.scrollIntoView({block:"center"});x.focus()}},0)}}return}
else if(a==="rbdel"){var R2=window._rb;if(R2){R2.n=$("rb_n").value;R2.steps=$("rb_steps").value;R2.por=$("rb_por").value;R2.items.splice(+v,1);render()}return}
else if(a==="rbpor"){var pi=$("rb_por");if(pi&&window._rb){pi.value=Math.min(50,Math.max(1,(parseInt(pi.value,10)||1)+(+v)));window._rb.por=pi.value;$("rb_sum").innerHTML=rbSumHtml(window._rb)}return}
else if(a==="rbsave"){rbSave();render();return}
else if(a==="rbedit"){var so=savedRecs().filter(function(x){return x.id===v})[0];if(so&&so.own){window._rb={id:so.id,n:so.n,por:so.own.por,items:so.own.items.map(function(x){return{k:x.k,n:x.n,g:x.g}}),steps:(so.steps||[]).join("\n")};window._rbq="";render();setTimeout(function(){var x=$("rb_n");if(x)x.scrollIntoView({block:"center"})},0)}return}
else if(a==="rbdelrec"){var sd=savedRecs().filter(function(x){return x.id===v})[0];if(sd&&confirm("Rezept „"+sd.n+"“ löschen?")){S.savedRecipes=savedRecs().filter(function(x){return x.id!==v});save();showToast("Rezept gelöscht.")}return}
else if(a==="recfav"||a==="recadd"){if($("rw"))window._rw=$("rw").value;var ro=recByKind(b.dataset.k,v);if(ro){if(a==="recfav")toggleRecSave(ro);else addRecipeToDay(ro)}render();return}
else if(a==="pickrec"){window._selBaseRec=(window._selBaseRec===v)?"":v;render();return}
else if(a==="shufrec"){window._recShuffle=(window._recShuffle||0)+1;window._selBaseRec="";render();return}
else if(a==="rec"){recipes();return}
else if(a==="mode"){var g=S.goals;g.maint=+$("maint").value||g.maint;g.mode=v;syncGoalMode(true);save()}
else if(a==="rstep"){S.goals.kcal+=100;setMacros(0);save()}
else if(a==="sg"){var prevMaint=S.goals.maint;["kcal","p","c","f","fi","su","sa","w","steps","creatine"].concat(MICRO_KEYS).forEach(function(k){var el=$("g_"+k);if(el){var x=parseFloat(el.value);if(x>=0)S.goals[k]=x}});var newMaint=+$("maint").value;if(newMaint>0){S.goals.maint=newMaint;if(newMaint!==prevMaint&&(S.goals.mode==="Diät"||S.goals.mode==="Aufbau"))syncGoalMode(true)}var tl=$("tol");if(tl&&parseFloat(tl.value)>0)S.goals.tol=parseFloat(tl.value);save();showToast("Ziele gespeichert.")}
else if(a==="as"){var nv=$("ns").value.trim();if(nv&&S.supps.indexOf(nv)<0){S.supps.push(nv);S.suppComp=S.suppComp||{};S.suppComp[nv]=guessSuppComps(nv);save();showToast(nv+" hinzugefügt – prüfe die Inhaltsstoffe.")}else if(!nv){$("ns").focus();return}}
else if(a==="scadd"){suppEnsure(v).push({k:"",v:0,u:"mg"});save()}
else if(a==="scdel"){suppEnsure(v).splice(+b.dataset.i,1);save()}
else if(a==="spreset"){var pr=SUPP_PRESETS[+v];if(pr&&S.supps.indexOf(pr.n)<0){S.supps.push(pr.n);S.suppComp=S.suppComp||{};S.suppComp[pr.n]=pr.c.map(scMk);save();showToast(pr.n+" hinzugefügt"+(pr.note?" – Mengen mit deiner Packung abgleichen.":"."))}}
else if(a==="ds"){var dnm=S.supps.splice(+v,1)[0];if(S.suppComp)delete S.suppComp[dnm];if(S.suppDoses)delete S.suppDoses[dnm];if(S.suppMap)delete S.suppMap[dnm];save()}
else if(a==="ppangle"){window._pphotoAngle=v;render();return}
else if(a==="ppfilter"){window._pphotoView=v;render();return}
else if(a==="ppfile"){if($("pp_note"))window._pphotoNote=$("pp_note").value;if($("pp_date"))window._pphotoDate=$("pp_date").value;if($("pp_type"))window._pphotoType=$("pp_type").value;if($("pp_file_inp"))$("pp_file_inp").click();return}
else if(a==="ppcam"){if($("pp_note"))window._pphotoNote=$("pp_note").value;if($("pp_date"))window._pphotoDate=$("pp_date").value;if($("pp_type"))window._pphotoType=$("pp_type").value;startProgressCam();return}
else if(a==="ppcamstop"){stopProgressCam();return}
else if(a==="ppsnap"){captureProgressCam();return}
else if(a==="ppdel"){S.progressPhotos=(S.progressPhotos||[]).filter(function(x){return String(x.id)!==String(v)});save();idbDel(v).catch(function(){});showToast("Foto entfernt.");render();return}
render()});

var ppStream=null;
function stopProgressCam(){
  if(ppStream){ppStream.getTracks().forEach(function(tr){tr.stop()});ppStream=null}
  if($("pp_cam_box"))$("pp_cam_box").hidden=true;
}
async function startProgressCam(){
  var m=$("pp_msg");
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){
    if(m)m.textContent="Kamera im Browser nicht verfügbar – nutze „Bild einfügen“ (funktioniert immer).";
    return;
  }
  try{
    stopProgressCam();
    ppStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"},audio:false});
    var box=$("pp_cam_box"),vid=$("pp_vid");
    if(box)box.hidden=false;
    if(vid){vid.srcObject=ppStream;await vid.play()}
    if(m)m.textContent="";
  }catch(err){
    if(m)m.textContent="Kein Kamerazugriff (oft bei lokaler Datei/ohne HTTPS). Nutze einfach „Bild einfügen“!";
  }
}
function compressDataUrl(imgOrVideo,sw,sh,maxSide,q){
  var ratio=Math.min(1,maxSide/Math.max(sw||1,sh||1));
  var w=Math.max(1,Math.round((sw||640)*ratio));
  var h=Math.max(1,Math.round((sh||480)*ratio));
  var cv=document.createElement("canvas");cv.width=w;cv.height=h;
  var ctx=cv.getContext("2d");ctx.drawImage(imgOrVideo,0,0,w,h);
  return cv.toDataURL("image/jpeg",q||0.72);
}
function saveProgressPhotoDataUrl(dataUrl){
  var dVal=($("pp_date")&&$("pp_date").value)||window._pphotoDate||today;
  var tVal=($("pp_type")&&$("pp_type").value)||window._pphotoType||"Zwischenstand";
  var aVal=window._pphotoAngle||"front";
  var nVal=(($("pp_note")&&$("pp_note").value)||window._pphotoNote||"").trim();
  var id="ph_"+Date.now()+"_"+Math.random().toString(36).slice(2,6);
  idbPut(id,dataUrl).then(function(){
    S.progressPhotos=S.progressPhotos||[];
    S.progressPhotos.push({id:id,d:dVal,type:tVal,angle:aVal,note:nVal});
    save();
    window._pphotoNote="";
    showToast("Fortschrittsfoto gespeichert!");
    render();
  }).catch(function(){
    if($("pp_msg"))$("pp_msg").textContent="Foto konnte nicht im Browser-Speicher abgelegt werden (Speicherplatz oder privater Modus).";
  });
}
function captureProgressCam(){
  var vid=$("pp_vid");
  if(!vid||!vid.videoWidth){if($("pp_msg"))$("pp_msg").textContent="Kamera noch nicht bereit.";return}
  var url=compressDataUrl(vid,vid.videoWidth,vid.videoHeight,900,0.72);
  stopProgressCam();
  saveProgressPhotoDataUrl(url);
}
function handleProgressPhotoFile(file){
  var reader=new FileReader();
  reader.onload=function(){
    var im=new Image();
    im.onload=function(){
      var url=compressDataUrl(im,im.naturalWidth||im.width,im.naturalHeight||im.height,900,0.72);
      saveProgressPhotoDataUrl(url);
    };
    im.onerror=function(){if($("pp_msg"))$("pp_msg").textContent="Bilddatei konnte nicht geladen werden.";};
    im.src=reader.result;
  };
  reader.readAsDataURL(file);
}

async function recipes(){var w=$("rw").value;window._rw=w;if(isOff()){$("ro").innerHTML='<p class="mu" style="margin:0">Offline: KI-Rezepte brauchen Internet. Die Tages-Vorschläge oben und deine gespeicherten Rezepte funktionieren auch offline.</p>';return}if(!smp){$("ro").innerHTML='<p class="mu" style="margin:0">Für individuelle KI-Rezepte trage bitte unter <b>Einstellungen → KI-Zugang</b> deinen Gemini- oder Claude-API-Schlüssel ein. Oben stehen dir weiterhin die täglichen Basis-Rezepte ohne API-Key zur Verfügung.</p>';return}
var t=sum(cur),g=S.goals,o=$("ro");o.innerHTML='<p class="mu" style="margin:0">✨ Die KI erstellt individuelle Rezepte …</p>';
var p="Du bist ein Ernährungscoach. Schlage auf Deutsch 2 abwechslungsreiche, alltagstaugliche Rezepte vor (Datum: "+cur+"). Ziel-Modus: "+g.mode+" (Tagesziel: "+Math.round(g.kcal)+" kcal, Protein "+Math.round(g.p)+" g, KH "+Math.round(g.c)+" g, Fett "+Math.round(g.f)+" g). Noch offen heute: "+Math.max(0,Math.round(g.kcal-t.kcal))+" kcal, Protein "+Math.max(0,Math.round(g.p-t.p))+" g, Kohlenhydrate "+Math.max(0,Math.round(g.c-t.c))+" g, Fett "+Math.max(0,Math.round(g.f-t.f))+" g. Jedes Rezept soll ca. "+recTarget(Math.max(0,Math.round(g.kcal-t.kcal))).t+" kcal pro Portion haben (passend zum Modus "+recMode()+": "+recRangeLabel()+" pro Mahlzeit, aber nie deutlich mehr als die offenen kcal). Wünsche: "+(w||"keine")+". Halte dich EXAKT an dieses Format ohne Markdown-Sternchen:\n===REZEPT===\nTITEL: Name des Gerichts\nKCAL: 520 kcal\nPROTEIN: 42 g\nKH: 50 g\nFETT: 14 g\nZUTATEN:\n- Zutat 1 mit Menge\n- Zutat 2 mit Menge\nZUBEREITUNG:\n1. Schritt 1\n2. Schritt 2";
try{var res=await smp(p,{onText:function(x){recOut=x.text;o.innerHTML=renderAiRecipeCards(recOut)}});recOut=res.text;o.innerHTML=renderAiRecipeCards(recOut)}catch(er){o.innerHTML='<p class="err" style="margin:0">Das hat nicht geklappt. Versuche es gleich noch einmal.</p>'}}

/* Sheet: Produktsuche, Favoriten, Open Food Facts & Mahlzeit-Kombis (Screenshot 1) */
var FK=["kcal","p","c","f","fi","su","sa"].concat(MICRO_KEYS),photos=[],aiFoodAnswer="",aiFoodQuestion="",curCode="",stream=null,timer=0;
function FE(k){return $("f_"+k)||{value:"",dummy:1}}
(function(){
  var mc=$("f_micro");
  if(!mc){var o0=$("f_vitc");mc=o0&&o0.closest?o0.closest(".g"):null;if(mc)mc.id="f_micro"}
  if(!mc)return;
  var h0="";
  NUT_GROUPS.forEach(function(gr){h0+='<p class="ngt" style="grid-column:1/-1">'+esc(gr[1])+'</p>'+NUT.filter(function(x){return x[5]===gr[0]}).map(function(x){return'<div><label for="f_'+x[0]+'">'+esc(x[1])+' ('+x[2]+')</label><input id="f_'+x[0]+'" type="number" step="any" inputmode="decimal"></div>'}).join("")});
  mc.innerHTML=h0;
  var sm=mc.parentNode&&mc.parentNode.querySelector("summary");if(sm)sm.innerHTML="🧬 Genauere Nährwerte (pro 100 g/ml · optional / KI)";
})();
function offNut(nu,x){var raw=parseFloat(nu[x[7]+"_100g"]);if(!(raw>0))return 0;var m=x[2]==="g"?1:x[2]==="mg"?1e3:1e6,v=raw*m;if(x[3]>0&&v>x[3]*200)v=raw;return Math.round(v*100)/100}
function hasMissingMicros(obj){
  var filled=MICRO_KEYS.filter(function(k){return (+obj[k]||0)>0}).length;
  return filled<3;
}
async function estimateMicrosForFood(name,macros){
  if(!smp||!name)return null;
  try{
    var ing=String(macros&&macros.ingredients||"").trim();
    var prompt='Schätze realistische Vitamine, Mineralstoffe und Fettsäuren PRO 100 g (bzw. 100 ml) für das Lebensmittel/Gericht: "'+name+'"'+(ing?' Zutaten laut Produktdatenbank: '+ing+'. Berücksichtige diese Zutaten einzeln und leite daraus plausible Mikronährwerte ab.':' Bei zusammengesetzten Gerichten berücksichtige typische erkennbare Zutaten, sofern sie im Produktnamen genannt sind.')+(macros?" (Makros pro 100g: "+Math.round(macros.kcal||0)+" kcal, P "+(macros.p||0)+"g, KH "+(macros.c||0)+"g, F "+(macros.f||0)+"g)":"")+'. Antworte NUR mit JSON (Zahlen >= 0, 0 wenn praktisch nicht enthalten) mit genau diesen Schlüsseln und Einheiten: '+NUT.map(function(x){return x[0]+" in "+x[2]}).join(", ")+'.';
    var r=await smp.json(prompt);
    if(!r||typeof r!=="object")return null;
    var out={};
    MICRO_KEYS.forEach(function(k){var v=parseFloat(r[k]);out[k]=(v>0)?Math.round(v*100)/100:0});
    return out;
  }catch(e){return null}
}
async function enrichDayItemMicros(dayKey,itemId,pkKey){
  var dObj=day(dayKey);
  var it=(dObj.items||[]).filter(function(x){return String(x.id)===String(itemId)})[0];
  if(!it||!smp)return;
  var est=await estimateMicrosForFood(it.n,{kcal:it.kcal*(100/(it.a||100)),p:it.p*(100/(it.a||100)),c:it.c*(100/(it.a||100)),f:it.f*(100/(it.a||100)),ingredients:it.ingredients||""});
  if(!est)return;
  var a=it.a||100,changed=false;
  MICRO_KEYS.forEach(function(k){
    if(!(+it[k]>0)&&est[k]>0){
      it[k]=Math.round(est[k]*a/100*100)/100;
      changed=true;
    }
  });
  if(pkKey&&S.products[pkKey]){
    MICRO_KEYS.forEach(function(k){
      if(!(+S.products[pkKey][k]>0)&&est[k]>0)S.products[pkKey][k]=est[k];
    });
  }
  if(changed){
    it.aiMicros=true;
    save();
    showToast("🧬 Vitamine & Mikros per KI ergänzt: "+it.n);
    if(view==="t")render();
  }
}
function openCopyMealDialog(defaultMeal){
 var old=document.getElementById("copyMealDialog");if(old)old.remove();
 var dlg=document.createElement("dialog");dlg.id="copyMealDialog";
 dlg.innerHTML='<form method="dialog" class="card" style="min-width:min(310px,82vw);padding:20px;border:0"><div class="top" style="margin:0 0 14px"><b style="font-size:17px">Mahlzeit übernehmen</b><button class="ic" value="cancel" aria-label="Schließen">×</button></div><label class="mu" for="copyMealDate">Datum</label><input id="copyMealDate" type="date" required max="'+today+'" value="'+shift(cur,-1)+'" style="width:100%;margin:6px 0 14px"><label class="mu" for="copyMealType">Mahlzeit</label><select id="copyMealType" style="width:100%;margin:6px 0 18px">'+MN.map(function(m){return'<option value="'+m[0]+'"'+(m[0]===defaultMeal?' selected':'')+'>'+m[1]+'</option>'}).join("")+'</select><div style="display:flex;gap:8px;justify-content:flex-end"><button class="sec" value="cancel">Abbrechen</button><button class="pri" id="copyMealConfirm" value="default">Übernehmen</button></div></form>';
 document.body.appendChild(dlg);
 dlg.addEventListener("click",function(e){if(e.target===dlg)dlg.close()});
 dlg.querySelector("form").addEventListener("submit",function(e){
  if(e.submitter&&e.submitter.id==="copyMealConfirm"){
   e.preventDefault();var date=dlg.querySelector("#copyMealDate").value,meal=dlg.querySelector("#copyMealType").value;
   if(!date||date>=cur){showToast("Bitte ein früheres Datum auswählen.",true);return}
   var items=day(date).items.filter(function(x){return x.m===meal});
   if(!items.length){showToast("Für dieses Datum wurde keine passende Mahlzeit gefunden.",true);return}
   items.forEach(function(x){var cp=Object.assign({},x,{id:Date.now()+Math.random()});delete cp.wml;wr(cur).items.push(cp)});
   save();dlg.close();showToast(items.length+" Einträge übernommen.");render();
  }
 });
 dlg.showModal();
}
function msg(t){$("msg").textContent=t;$("msg2").textContent=t}
var sheetSeg="prod";

function setMeal(m){
  activeMeal=m;$("fm").value=m;$("cm_meal").value=m;
  $("fmeals").innerHTML=MN.map(function(x){return'<button type="button" role="tab" data-meal="'+x[0]+'" class="'+(x[0]===m?"on":"")+'" aria-selected="'+(x[0]===m)+'"><span>'+MEAL_SVG[x[0]]+'</span>'+(x[0]==="m"?"Mittag":x[0]==="a"?"Abend":x[1])+'</button>'}).join("");
}
$("fmeals").addEventListener("click",function(e){var b=e.target.closest("[data-meal]");if(b){setMeal(b.dataset.meal);var vis=["scan","manual"].filter(function(t){return!$("spane_"+t).hidden})[0];if(vis)$("fsub").textContent="zu "+MN.filter(function(x){return x[0]===activeMeal})[0][1]}});
function setSheetTab(tab){
  if(tab==="combo"){sheetSeg="combo";tab="search"}
  ["search","scan","manual","qa"].forEach(function(t){$("spane_"+t).hidden=(t!==tab)});
  if(tab!=="scan")stopCam();
  $("fback").hidden=(tab==="search");
  var mn=(MN.filter(function(x){return x[0]===activeMeal})[0]||["",""])[1];
  $("ftitle").textContent=tab==="scan"?"Barcode scannen":tab==="manual"?"Manuell hinzufügen":tab==="qa"?"Menge wählen":(window._mealFixed?mn:"Essen hinzufügen");
  $("fsub").textContent=tab==="search"?(window._mealFixed?"Lebensmittel hinzufügen":""):"zu "+mn;
  $("fmeals").hidden=!!window._mealFixed||tab==="qa";
  if(tab==="search")renderSeg();
}
function renderSeg(){
  [].forEach.call($("fseg").querySelectorAll("[data-seg]"),function(b){b.classList.toggle("on",b.dataset.seg===sheetSeg)});
  $("presults").hidden=sheetSeg!=="prod";$("spane_combo").hidden=sheetSeg!=="combo";$("srec_list").hidden=sheetSeg!=="rec";
  if(sheetSeg==="prod")renderProducts();else if(sheetSeg==="combo")renderCombos();else renderSheetRecs();
}
$("fseg").addEventListener("click",function(e){var b=e.target.closest("[data-seg]");if(b){sheetSeg=b.dataset.seg;renderSeg()}});
$("fback").addEventListener("click",function(){msg("");setSheetTab("search")});
$("toManualBtn").addEventListener("click",function(){curCode="";setSheetTab("manual");var q=$("psearch").value.trim();if(q&&!$("fn").value)$("fn").value=q;$("fn").focus()});
$("toScanBtn").addEventListener("click",function(){msg("");setSheetTab("scan")});

/* Lebensmittel-Datenbank (Nährwerte pro 100 g bzw. 100 ml, Richtwerte nach BLS/USDA) */
/* Name|kcal|Protein|KH|Fett|Ballast|Zucker|Salz|Kategorie|Stückgewicht|Stückname|Einheit|zählt als Wasser */
var FOOD_CATS={o:"Obst",g:"Gemüse",m:"Milch & Eier",b:"Brot & Getreide",f:"Fleisch & Fisch",h:"Hülsenfr. & Nüsse",d:"Getränke",s:"Snacks & Süßes",x:"Sonstiges"};

var FOOD_DB=FOOD_RAW.split("\n").map(function(l,i){var a=l.split("|");return{id:"f"+i,n:a[0],kcal:+a[1],p:+a[2],c:+a[3],f:+a[4],fi:+a[5],su:+a[6],sa:+a[7],cat:a[8],pc:+(a[9]||0),pl:a[10]||"Stück",u:a[11]||"g",w:a[12]==="1"}});
var FOOD_POP=["Banane","Apfel","Vollmilch 3,5 %","Nudeln (gekocht)","Nudeln (ungekocht)","Reis (gekocht)","Haferflocken","Ei (Hühnerei)","Magerquark","Hähnchenbrust (roh)","Vollkornbrot","Kartoffeln (gekocht)","Tomate","Gurke"];
function foodDbByKey(k){var id=String(k).slice(3);return FOOD_DB.filter(function(x){return x.id===id})[0]}
function normQ(s){return String(s||"").toLowerCase().replace(/ä/g,"a").replace(/ö/g,"o").replace(/ü/g,"u").replace(/ß/g,"ss").replace(/[^a-z0-9 ]/g," ")}
function foodMatch(name,q){var n=normQ(name),t=normQ(q).split(/\s+/).filter(Boolean);if(!t.length)return 0;for(var i=0;i<t.length;i++){if(n.indexOf(t[i])<0)return 0}return n.indexOf(t[0])===0?3:(n.indexOf(" "+t[0])>=0?2:1)}

/* Schnell-Eintrag: Produkt / Datenbank-Lebensmittel mit Menge */
var QA=null;
function prodOf(k){var p=S.products[k];if(p)return p;if(String(k).indexOf("db:")===0){var d=foodDbByKey(k);if(d){var o={n:d.n,u:d.u,db:1,pc:d.pc,pl:d.pl,w:d.w};FK.forEach(function(x){o[x]=d[x]||0});return o}}return null}
function openQA(key,p,src){
  QA={key:key,p:p,src:src||(String(key).indexOf("db:")===0?"Lebensmittel-Datenbank":"Eigenes Produkt")};
  var u=p.u==="ml"?"ml":"g";
  $("qa_n").textContent=p.n;$("qa_src").textContent=QA.src;
  $("qa_fav").classList.toggle("on",!!(S.products[key]&&S.products[key].fav));
  $("qa_100").innerHTML='pro 100 '+u+': <b>'+fmt(p.kcal)+' kcal</b> · P '+fmt(p.p)+' g · K '+fmt(p.c)+' g · F '+fmt(p.f)+' g';
  $("qa_u").textContent=u;
  var last=S.products[key]&&S.products[key].lastA;
  var def=last||(p.pc?p.pc:(u==="ml"?250:100));
  $("qa_a").value=def;
  var ch=[];
  if(p.pc){[0.5,1,2].forEach(function(n){ch.push([Math.round(p.pc*n),(n===0.5?"½":n)+" "+(p.pl||"Stück")])})}
  (u==="ml"?[100,200,250,330,500]:[30,50,100,150,200,250]).forEach(function(v){ch.push([v,v+" "+u])});
  if(last&&ch.every(function(c){return c[0]!==last}))ch.unshift([last,"Zuletzt "+fmt(last)+" "+u]);
  $("qa_chips").innerHTML=ch.map(function(c){return'<button type="button" data-qa="'+c[0]+'">'+esc(c[1])+'</button>'}).join("");
  $("qa_wopt").hidden=u!=="ml";$("qa_water").checked=!!p.w;
  qaCalc();setSheetTab("qa");$("qa_a").focus();$("qa_a").select();
}
function qaCalc(){
  if(!QA)return;var a=parseFloat($("qa_a").value)||0,p=QA.p,r=function(x){return Math.round((+p[x]||0)*a/10)/10};
  [].forEach.call($("qa_chips").children,function(b){b.classList.toggle("on",+b.dataset.qa===a)});
  $("qa_sum").innerHTML='<div class="qak"><b>'+fmt(Math.round((+p.kcal||0)*a/100))+'</b><small>kcal</small></div><div class="rmacros" style="justify-content:center"><span class="rmpill p">P '+fmt(r("p"))+' g</span><span class="rmpill c">KH '+fmt(r("c"))+' g</span><span class="rmpill f">F '+fmt(r("f"))+' g</span></div>';
}
$("qa_a").addEventListener("input",qaCalc);
$("qa_a").addEventListener("keydown",function(e){if(e.key==="Enter")$("qa_add").click()});
$("qa_chips").addEventListener("click",function(e){var b=e.target.closest("[data-qa]");if(b){$("qa_a").value=b.dataset.qa;qaCalc()}});
$("qa_fav").addEventListener("click",function(){
  if(!QA)return;var k=QA.key;if(!S.products[k])S.products[k]=Object.assign({},QA.p,{useCount:0});
  S.products[k].fav=!S.products[k].fav;save();this.classList.toggle("on",S.products[k].fav);
});
$("qa_edit").addEventListener("click",function(){if(!QA)return;curCode=QA.key;fill(QA.p);$("fa").value=$("qa_a").value||100;setSheetTab("manual");$("fa").focus()});
$("qa_add").addEventListener("click",function(){
  if(!QA)return;var a=parseFloat($("qa_a").value);
  if(!(a>0)){$("qa_a").focus();return}
  var p=QA.p,u=p.u==="ml"?"ml":"g",it={id:Date.now()+Math.random(),n:p.n,m:activeMeal,a:a,u:u};
  FK.forEach(function(x){var pv=+p[x]||0;if(MK[x]){if(pv>0)it[x]=Math.round(pv*a/100*100)/100}else it[x]=Math.round(pv*a/100*10)/10});it.kcal=Math.round(it.kcal);
  var k=QA.key,prev=S.products[k]||{};
  S.products[k]=Object.assign({},p,prev,{n:p.n,useCount:(prev.useCount||0)+1,lastUsed:Date.now(),lastA:a});
  if(u==="ml"&&$("qa_water").checked){var dw=wr(cur);dw.water=Math.max(0,(dw.water||0)+Math.round(a));it.wml=Math.round(a)}
  var targetDay=cur;wr(targetDay).items.push(it);save();closeSheet();render();
  var mn=MN.filter(function(x){return x[0]===it.m})[0];showToast("✓ "+fmt(a)+" "+u+" "+p.n+" → "+(mn?mn[1]:""));
  if(smp&&S.cfg.autoMicros&&hasMissingMicros(S.products[k]))enrichDayItemMicros(targetDay,it.id,k);
});

function sheetQ(){return($("psearch").value||"").trim()}
function secHead(t,extra){return'<div class="fsec"><span>'+t+'</span>'+(extra||'')+'</div>'}
var foodCat=window._foodCat||"pop";
function prodRow(k,p,tag){
  var fav=!!(S.products[k]&&S.products[k].fav),uc=S.products[k]&&S.products[k].useCount||0,u=p.u==="ml"?"ml":"g";
  return'<div class="prow"><button class="star '+(fav?"on":"")+'" data-pf="'+esc(k)+'" aria-label="Favorit">★</button><div style="flex:1;min-width:0;cursor:pointer" data-pk="'+esc(k)+'"><b>'+esc(p.n)+'</b>'+(tag?' <span class="ftag">'+tag+'</span>':'')+'<small class="mu" style="display:block">'+fmt(p.kcal)+' kcal / 100 '+u+' · P '+fmt(p.p)+' · K '+fmt(p.c)+' · F '+fmt(p.f)+(uc?' · '+uc+'×':'')+'</small></div><button class="pplus" data-pk="'+esc(k)+'" aria-label="Auswählen">+</button></div>';
}
function offBlock(q){
  var R=window._offRes;
  if(R&&R.q===q){
    if(R.busy)return'<div class="fsec"><span>Open Food Facts</span></div><p class="mu" style="margin:6px 0">Suche online …</p>';
    if(R.err)return'<div class="fsec"><span>Open Food Facts</span></div><p class="mu" style="margin:6px 0">'+esc(R.err)+'</p><button type="button" class="sec fsmall" id="offGo">Erneut versuchen</button>';
    return'<div class="fsec"><span>Open Food Facts (online)</span></div>'+(R.items.length?R.items.map(function(x){return'<div class="prow"><div style="flex:1;min-width:0;cursor:pointer" data-offc="'+esc(x.code)+'"><b>'+esc(x.n)+'</b><small class="mu" style="display:block">'+(x.b?esc(x.b)+' · ':'')+(x.kcal!=null?fmt(x.kcal)+' kcal / 100 g':'')+'</small></div></div>'}).join(""):'<p class="mu" style="margin:6px 0">Online nichts gefunden.</p>');
  }
  return'<button type="button" class="sec fsmall" id="offGo" style="width:100%;margin-top:8px">🌐 Online suchen (Open Food Facts)</button>';
}
async function offSearch(q){
  if(isOff()){window._offRes={q:q,err:"Offline – die Online-Suche braucht Internet."};renderProducts();return}
  window._offRes={q:q,busy:1};renderProducts();
  var ac=new AbortController(),to=setTimeout(function(){ac.abort()},15000);
  try{
    var res=await fetch("https://world.openfoodfacts.org/cgi/search.pl?search_terms="+encodeURIComponent(q)+"&search_simple=1&action=process&json=1&page_size=25&fields=code,product_name,product_name_de,brands,nutriments",{signal:ac.signal});
    var d=await res.json(),items=[];
    (d.products||[]).forEach(function(pr){var n=pr.product_name_de||pr.product_name;if(!n||!pr.code)return;var nu=pr.nutriments||{},kc=nu["energy-kcal_100g"]!=null?Math.round(nu["energy-kcal_100g"]):(nu.energy_100g?Math.round(nu.energy_100g/4.184):null);items.push({code:String(pr.code),n:n,b:(pr.brands||"").split(",")[0],kcal:kc})});
    window._offRes={q:q,items:items};
  }catch(e){window._offRes={q:q,err:"Online-Suche hat nicht geklappt"+(e&&e.name==="AbortError"?" (Zeitüberschreitung)":"")+". Prüfe die Verbindung."}}
  finally{clearTimeout(to)}
  if(sheetQ()===q)renderProducts();
}
function renderProducts(){
  var q=sheetQ(),keys=Object.keys(S.products);
  $("plist").innerHTML=keys.map(function(k){return'<option value="'+esc(S.products[k].n)+'">'}).join("");
  var byUse=function(a,b){return(S.products[b].lastUsed||0)-(S.products[a].lastUsed||0)};
  var h="";
  if(!q){
    var favs=keys.filter(function(k){return S.products[k].fav}).sort(byUse);
    var recents=keys.filter(function(k){return !S.products[k].fav}).sort(byUse);
    if(favs.length){
      var showF=showAllFav?favs:favs.slice(0,5);
      h+=secHead("Favoriten")+showF.map(function(k){return prodRow(k,S.products[k])}).join("");
      if(favs.length>5)h+='<button type="button" id="toggleFav" class="fmore">'+(showAllFav?"Weniger anzeigen":"Alle Favoriten ("+favs.length+")")+'</button>';
    }
    if(recents.length){
      var showR=showAllRec?recents:recents.slice(0,6);
      h+=secHead("Zuletzt verwendet")+showR.map(function(k){return prodRow(k,S.products[k],S.products[k].db?"":"")}).join("");
      if(recents.length>6)h+='<button type="button" id="toggleRec" class="fmore">'+(showAllRec?"Weniger anzeigen":"Alle meine Produkte ("+recents.length+")")+'</button>';
    }
    var cats=[["pop","Beliebt"]].concat(Object.keys(FOOD_CATS).map(function(c){return[c,FOOD_CATS[c]]}));
    h+=secHead("Lebensmittel")+'<div class="fcats">'+cats.map(function(c){return'<button type="button" data-fcat="'+c[0]+'" class="'+(foodCat===c[0]?"on":"")+'">'+esc(c[1])+'</button>'}).join("")+'</div>';
    var L=foodCat==="pop"?FOOD_POP.map(function(n){return FOOD_DB.filter(function(x){return x.n===n})[0]}).filter(function(d){return d&&!S.products["db:"+d.id]}):FOOD_DB.filter(function(x){return x.cat===foodCat});
    h+=L.map(function(d){var k="db:"+d.id;return prodRow(k,prodOf(k))}).join("");
  }else{
    var mine=keys.filter(function(k){return foodMatch(S.products[k].n,q)}).sort(function(a,b){return foodMatch(S.products[b].n,q)-foodMatch(S.products[a].n,q)||byUse(a,b)});
    var db=FOOD_DB.filter(function(d){return !S.products["db:"+d.id]&&foodMatch(d.n,q)}).sort(function(a,b){return foodMatch(b.n,q)-foodMatch(a.n,q)||a.n.length-b.n.length}).slice(0,25);
    if(mine.length)h+=secHead("Meine Produkte")+mine.map(function(k){return prodRow(k,S.products[k])}).join("");
    if(db.length)h+=secHead("Lebensmittel-Datenbank")+db.map(function(d){var k="db:"+d.id;return prodRow(k,prodOf(k))}).join("");
    var cb=S.combos.filter(function(c){return foodMatch(c.n,q)}),rc=savedRecs().filter(function(r){return foodMatch(r.n,q)});
    if(cb.length||rc.length)h+='<div class="fbox" style="margin-top:8px"><small class="mu">Auch gefunden: '+(cb.length?'<button type="button" class="flink" data-goseg="combo">'+cb.length+' Mahlzeit'+(cb.length>1?'en':'')+'</button>':'')+(cb.length&&rc.length?' · ':'')+(rc.length?'<button type="button" class="flink" data-goseg="rec">'+rc.length+' Rezept'+(rc.length>1?'e':'')+'</button>':'')+'</small></div>';
    if(q.length>=2)h+=offBlock(q);
    h+='<div class="fempty" style="padding:12px 0 4px">'+(!mine.length&&!db.length?'<p class="mu">Nichts gefunden für „'+esc(q)+'“.</p>':'')+'<button type="button" class="sec fsmall" id="qToManual">+ „'+esc(q)+'“ selbst anlegen</button></div>';
  }
  $("presults").innerHTML=h;
}
var offSearchTimer=null;
$("psearch").addEventListener("input",function(){
 renderSeg();clearTimeout(offSearchTimer);
 var q=sheetQ();if(q.length>=2&&!isOff())offSearchTimer=setTimeout(function(){if(sheetQ()===q&&(!window._offRes||window._offRes.q!==q))offSearch(q)},550);
});
$("psearch").addEventListener("keydown",function(e){if(e.key==="Enter"){var f=$("presults").querySelector("[data-pk]");if(f)f.click()}});
$("sheet").addEventListener("click",function(e){var g=e.target.closest("[data-goseg]");if(g){sheetSeg=g.dataset.goseg;renderSeg()}});
$("presults").addEventListener("click",function(e){
  if(e.target.id==="toggleFav"){showAllFav=!showAllFav;renderProducts();return}
  if(e.target.id==="toggleRec"){showAllRec=!showAllRec;renderProducts();return}
  if(e.target.id==="qToManual"){$("toManualBtn").click();return}
  if(e.target.id==="offGo"){offSearch(sheetQ());return}
  var oc=e.target.closest("[data-offc]");if(oc){var oq=oc.dataset.offc;$("code").value=oq;lookup(oq);return}
  var fc=e.target.closest("[data-fcat]");if(fc){foodCat=window._foodCat=fc.dataset.fcat;renderProducts();return}
  var star=e.target.closest("[data-pf]");
  if(star){var k=star.dataset.pf;if(!S.products[k]){var pp=prodOf(k);if(!pp)return;S.products[k]=Object.assign({},pp,{useCount:0})}S.products[k].fav=!S.products[k].fav;save();renderProducts();return}
  var pick=e.target.closest("[data-pk]");
  if(pick){var k2=pick.dataset.pk,p2=prodOf(k2);if(p2)openQA(k2,p2)}
});

/* Gespeicherte Rezepte im Essen-Menü */
function renderSheetRecs(){
  var q=sheetQ(),L=savedRecs().filter(function(r){return !q||r.n.toLowerCase().indexOf(q)>=0});
  var h=secHead("Gespeicherte Rezepte");
  if(!L.length)h+='<div class="fempty"><p class="mu">'+(q?'Kein gespeichertes Rezept passt zur Suche.':'Noch keine Rezepte gespeichert. Im Tab „Rezepte“ kannst du Vorschläge und KI-Rezepte mit ⭐ speichern.')+'</p></div>';
  L.forEach(function(r){h+='<div class="prow"><span class="fric">'+(r.src==="ki"?"✨":"🍲")+'</span><div style="flex:1;min-width:0"><b>'+esc(r.n)+'</b><small class="mu" style="display:block">1 Portion · '+fmt(r.kcal)+' kcal · P '+r.p+' · K '+r.c+' · F '+r.f+'</small></div><button class="pplus" data-recuse="'+esc(r.id)+'" aria-label="Eintragen">+</button></div>'});
  $("srec_list").innerHTML=h;
}
$("srec_list").addEventListener("click",function(e){
  var u=e.target.closest("[data-recuse]");if(!u)return;
  var r=savedRecs().filter(function(x){return x.id===u.dataset.recuse})[0];
  if(r){addRecipeToDay(r,activeMeal);closeSheet();render()}
});

/* Mahlzeiten-Kombis */
function renderCombos(){
  var q=sheetQ(),L=S.combos.filter(function(c){return !q||c.n.toLowerCase().indexOf(q)>=0});
  var h=secHead("Gespeicherte Mahlzeiten");
  if(!L.length)h+='<div class="fempty"><p class="mu">'+(q?'Keine Mahlzeit passt zur Suche.':'Noch keine Mahlzeiten gespeichert. Trage erst Lebensmittel ein und speichere sie dann oben als Mahlzeit.')+'</p></div>';
  L.forEach(function(cb){
    var tk=cb.items.reduce(function(a,x){return a+x.kcal},0);
    h+='<div class="prow"><button data-cbdel="'+cb.id+'" class="fdel" aria-label="Löschen">×</button><div style="flex:1;min-width:0"><b>'+esc(cb.n)+'</b><small class="mu" style="display:block">'+cb.items.length+' Produkte · '+fmt(tk)+' kcal</small></div><button class="pplus" data-cbuse="'+cb.id+'" aria-label="Eintragen">+</button></div>';
  });
  $("cm_list").innerHTML=h;
}
$("cm_save_cur").addEventListener("click",function(){
  var m=$("cm_meal").value,its=day(cur).items.filter(function(x){return x.m===m});
  if(!its.length){showToast("In dieser Mahlzeit ist heute noch nichts eingetragen.",true);return}
  $("cm_form").hidden=false;$("cm_name").focus();
});
$("cm_confirm").addEventListener("click",function(){
  var n=$("cm_name").value.trim(),m=$("cm_meal").value;
  if(!n){$("cm_name").focus();return}
  var its=day(cur).items.filter(function(x){return x.m===m}).map(function(x){return{n:x.n,a:x.a,u:x.u,kcal:x.kcal,p:x.p,c:x.c,f:x.f,fi:x.fi,su:x.su,sa:x.sa}});
  S.combos.push({id:"c"+Date.now(),n:n,items:its});save();
  $("cm_name").value="";$("cm_form").hidden=true;renderCombos();showToast("Mahlzeit „"+n+"“ gespeichert.");
});
$("cm_list").addEventListener("click",function(e){
  var u=e.target.closest("[data-cbuse]");
  if(u){
    var cb=S.combos.filter(function(x){return x.id===u.dataset.cbuse})[0],m=$("cm_meal").value;
    if(cb){cb.items.forEach(function(x){wr(cur).items.push(Object.assign({},x,{id:Date.now()+Math.random(),m:m}))});save();closeSheet();render()}
    return;
  }
  var d=e.target.closest("[data-cbdel]");
  if(d){S.combos=S.combos.filter(function(x){return x.id!==d.dataset.cbdel});save();renderCombos()}
});

function openSheet(m,scan){
  $("sheet").hidden=false;
  window._mealFixed=!!m;setMeal(m||curMealByTime());
  msg("");sheetSeg="prod";$("psearch").value="";
  if(scan){setSheetTab("scan");$("scanBtn").click()}else setSheetTab("search");
}
function stopCam(){clearTimeout(timer);clearInterval(timer);if(stream){stream.getTracks().forEach(function(t){t.stop()});stream=null}try{trk=null}catch(e){}$("vid").hidden=true;if($("scanph"))$("scanph").hidden=false;var tb=$("torchBtn");if(tb){tb.hidden=true;tb.dataset.on="";tb.textContent="Licht an"}var sb2=$("scanBtn");if(sb2)sb2.textContent="Kamera starten"}
function closeSheet(){stopCam();$("sheet").hidden=true;["fn","code","desc","photo","psearch","ai_answer"].forEach(function(i){$(i).value=""});$("fa").value="100";$("funit").value="g";$("f_add_water").checked=true;syncUnitUI();FK.forEach(function(k){FE(k).value=""});$("fs").checked=true;$("ffav").checked=false;photos=[];aiFoodAnswer="";aiFoodQuestion="";if($("ai_chatlog"))$("ai_chatlog").innerHTML="";if($("ai_followup"))$("ai_followup").hidden=true;curCode="";delete $("f_kcal").dataset.auto;calcHint()}
function syncUnitUI(){
  var isMl=$("funit").value==="ml";
  $("ml_water_opt").hidden=!isMl;
  $("f_per100_lbl").textContent=isMl?"Nährwerte pro 100 ml":"Nährwerte pro 100 g";
}
function fill(p){$("fn").value=p.n;$("ffav").checked=!!p.fav;$("funit").value=(p.u==="ml")?"ml":"g";syncUnitUI();FK.forEach(function(k){var pv=p[k];FE(k).value=(pv==null||(MK[k]&&!(pv>0)))?"":pv});delete $("f_kcal").dataset.auto;calcHint()}

/* Open Food Facts Barcode-Suche */
async function lookup(c){
  c=String(c||"").replace(/\s+/g,"");if(!c)return;
  if(!/^\d{6,14}$/.test(c)){msg("Ungültiger Barcode – bitte nur Ziffern (6–14 Stellen) eingeben.");return}
  curCode=c;
  var p=S.products[c];
  if(p){msg("");openQA(c,p,"Gespeichertes Produkt (Barcode)");return}
  if(isOff()){msg("Offline: Neue Barcodes brauchen Internet. Gespeicherte Produkte und die Lebensmittel-Datenbank funktionieren trotzdem.");return}
  msg("Suche Barcode bei Open Food Facts …");
  try{
    var res=await fetch("https://world.openfoodfacts.org/api/v2/product/"+encodeURIComponent(c)+".json");
    var data=await res.json();
    if(data&&data.status===1&&data.product){
      var pr=data.product,nu=pr.nutriments||{};
      var mgFromOff=function(val){var v=parseFloat(val)||0;return v>0?(v<0.5?Math.round(v*1000*10)/10:Math.round(v*10)/10):0};
      var ugFromOff=function(val){var v=parseFloat(val)||0;return v>0?(v<0.01?Math.round(v*1000000*10)/10:Math.round(v*10)/10):0};
      var prod={
        n:pr.product_name_de||pr.product_name||"",
        ingredients:pr.ingredients_text_de||pr.ingredients_text||"",
        kcal:Math.round(nu["energy-kcal_100g"]||(nu.energy_100g?nu.energy_100g/4.184:0)),
        p:Math.round((nu.proteins_100g||0)*10)/10,
        c:Math.round((nu.carbohydrates_100g||0)*10)/10,
        f:Math.round((nu.fat_100g||0)*10)/10,
        fi:Math.round((nu.fiber_100g||0)*10)/10,
        su:Math.round((nu.sugars_100g||0)*10)/10,
        sa:Math.round((nu.salt_100g||0)*10)/10
      };
      NUT.forEach(function(x){var v=offNut(nu,x);if(v>0)prod[x[0]]=v});
      if(prod.n&&prod.kcal>0){prod.u="g";msg("");openQA(c,prod,"Open Food Facts · wird automatisch gespeichert");return}
      fill(prod);setSheetTab("manual");
      msg(prod.n?"Produkt geladen! Fehlende Vitamine ergänzt die KI automatisch beim Eintragen.":"Treffer ohne Namen – bitte Namen vergeben (Pflichtfeld).");
      if(prod.n&&smp&&S.cfg.autoMicros&&hasMissingMicros(prod)){
        estimateMicrosForFood(prod.n,prod).then(function(est){
          if(!est||$("fn").value.trim()!==prod.n)return;
          MICRO_KEYS.forEach(function(k){if(!parseFloat(FE(k).value)&&est[k]>0)FE(k).value=est[k]});
          msg("Produkt + Vitamine & Mikros per KI vervollständigt!");
        });
      }
      if(!prod.n)$("fn").focus();else $("fa").focus();
      return;
    }
  }catch(e){}
  setSheetTab("manual");$("fs").checked=true;
  msg("Neues Produkt: Bitte Namen (Pflicht) und Werte pro 100 g eintragen.");$("fn").focus();
}

$("funit").addEventListener("change",syncUnitUI);
$("fn").addEventListener("change",function(){var n=this.value.toLowerCase();Object.keys(S.products).forEach(function(k){if(S.products[k].n.toLowerCase()===n)fill(S.products[k])})});
$("codeGo").addEventListener("click",function(){lookup($("code").value)});
/* ---------- Barcode-Scanner ---------- */
/* Prüfziffer (EAN-8/UPC-A/EAN-13/GTIN-14): verhindert Fehllesungen */
function eanOk(c){c=String(c||"");if(!/^(\d{8}|\d{12,14})$/.test(c))return false;var n=c.length-1,s=0;for(var i=0;i<n;i++)s+=(+c.charAt(n-1-i))*(i%2===0?3:1);return (10-s%10)%10===+c.charAt(n)}
function loadZXing(){
 if(window.ZXing)return Promise.resolve(window.ZXing);
 return new Promise(function(res,rej){
  var done=function(){window.ZXing?res(window.ZXing):rej(new Error("zxing"))};
  var s=document.createElement("script");s.src="js/vendor/zxing.min.js";s.onload=done;
  /* Einzeldatei-Version: dort steckt die Bibliothek eingebettet in der Datei (kein js/vendor-Ordner) */
  s.onerror=function(){var emb=document.getElementById("zxing-src");if(emb){try{var t=document.createElement("script");t.text=emb.textContent;document.head.appendChild(t);done();return}catch(e){}}rej(new Error("zxing"))};
  document.head.appendChild(s)})}
var detectFn=null,trk=null;
/* Erst der eingebaute Scanner des Browsers (schnell), sonst ZXing (läuft überall, auch iPhone/Firefox/Desktop). */
async function getDetector(){
 if(detectFn)return detectFn;
 if(window.BarcodeDetector){
  try{
   var fm=["ean_13","ean_8","upc_a","upc_e"];
   if(BarcodeDetector.getSupportedFormats){var sup=await BarcodeDetector.getSupportedFormats();fm=fm.filter(function(x){return sup.indexOf(x)>=0})}
   if(fm.length){var det=new BarcodeDetector({formats:fm});detectFn=async function(src){var r=await det.detect(src);for(var i=0;i<r.length;i++)if(eanOk(r[i].rawValue))return r[i].rawValue;return null};return detectFn}
  }catch(e){}
 }
 var Z=await loadZXing(),hints=new Map();
 hints.set(Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A,Z.BarcodeFormat.UPC_E]);
 hints.set(Z.DecodeHintType.TRY_HARDER,true);
 var rd=new Z.MultiFormatReader();rd.setHints(hints);
 var cv=document.createElement("canvas"),cx=cv.getContext("2d",{willReadFrequently:true});
 detectFn=async function(src,maxSide){
  var w=src.videoWidth||src.naturalWidth||src.width,h=src.videoHeight||src.naturalHeight||src.height;if(!w||!h)return null;
  var k=Math.min(1,(maxSide||1280)/Math.max(w,h));cv.width=Math.max(1,Math.round(w*k));cv.height=Math.max(1,Math.round(h*k));
  cx.drawImage(src,0,0,cv.width,cv.height);
  try{var res=rd.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(cv))));var c=res&&res.getText();return eanOk(c)?c:null}
  catch(e){return null}
 };
 return detectFn;
}
function camErr(e){var n=(e&&e.name)||"";
 if(n==="NotAllowedError"||n==="PermissionDeniedError")return"Kamerazugriff blockiert. Erlaube die Kamera für diese Seite (Website-Einstellungen des Browsers) und tippe nochmal auf „Kamera starten“.";
 if(n==="NotFoundError"||n==="DevicesNotFoundError")return"Keine Kamera gefunden. Gib den Code unten ein oder nutze „Foto vom Barcode“.";
 if(n==="NotReadableError"||n==="TrackStartError")return"Die Kamera wird gerade von einer anderen App benutzt.";
 if(n==="SecurityError")return"Die Kamera braucht eine sichere Verbindung (https).";
 if(e&&e.message==="zxing")return"Der Scanner konnte nicht geladen werden (offline?). Gib den Code unten ein oder nutze „Foto vom Barcode“.";
 return"Kamera konnte nicht gestartet werden"+(n?" ("+n+")":"")+". Gib den Code unten ein."}
$("code").addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();lookup(this.value)}});
$("scanBtn").addEventListener("click",async function(){
 var btn=this;
 if(stream){stopCam();msg("");return}
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){msg("Die Kamera ist hier nicht verfügbar (braucht https). Gib den Code unten ein oder nutze „Foto vom Barcode“.");return}
 btn.disabled=true;msg("Kamera wird gestartet …");
 try{
  var detect=await getDetector();
  var st=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1920},height:{ideal:1080}},audio:false});
  stream=st;
  var v=$("vid");v.srcObject=st;v.hidden=false;$("scanph").hidden=true;await v.play();
  btn.textContent="Kamera stoppen";
  try{
   trk=st.getVideoTracks()[0];var cap=(trk.getCapabilities&&trk.getCapabilities())||{};
   if(cap.focusMode&&cap.focusMode.indexOf&&cap.focusMode.indexOf("continuous")>=0)await trk.applyConstraints({advanced:[{focusMode:"continuous"}]});
   if(cap.torch&&$("torchBtn")){var tb=$("torchBtn");tb.hidden=false;tb.dataset.on="";tb.textContent="Licht an"}
  }catch(e){}
  msg("Halte den Barcode ruhig ins Bild (ca. 10–20 cm Abstand, gutes Licht).");
  var t0=Date.now();
  (function loop(){
   if(stream!==st)return;
   if(Date.now()-t0>60000){stopCam();msg("Kein Barcode erkannt. Näher heran, mehr Licht – oder Code unten eingeben bzw. „Foto vom Barcode“ nutzen.");return}
   detect(v).then(function(c){if(stream!==st)return;if(c){stopCam();$("code").value=c;lookup(c)}else timer=setTimeout(loop,140)}).catch(function(){timer=setTimeout(loop,250)})
  })();
 }catch(e){stopCam();msg(camErr(e))}
 finally{btn.disabled=false}
});
if($("torchBtn"))$("torchBtn").addEventListener("click",async function(){
 if(!trk)return;var on=this.dataset.on!=="1";
 try{await trk.applyConstraints({advanced:[{torch:on}]});this.dataset.on=on?"1":"";this.textContent=on?"Licht aus":"Licht an"}
 catch(e){msg("Die Taschenlampe wird von diesem Gerät nicht unterstützt.")}
});
if($("bcPhotoBtn")&&$("bcPhoto"))$("bcPhotoBtn").addEventListener("click",function(){$("bcPhoto").click()});
if($("bcPhoto"))$("bcPhoto").addEventListener("change",async function(){
 var f=this.files&&this.files[0];this.value="";if(!f)return;
 msg("Foto wird nach einem Barcode durchsucht …");
 try{
  var bmp;try{bmp=await createImageBitmap(f,{imageOrientation:"from-image"})}catch(e){bmp=await createImageBitmap(f)}
  var det=await getDetector(),c=await det(bmp,2400);
  if(bmp.close){try{bmp.close()}catch(e){}}
  if(c){$("code").value=c;lookup(c)}
  else msg("Im Foto wurde kein Barcode erkannt. Näher heran, scharf stellen – oder Code unten eintippen.")
 }catch(e){msg(camErr(e))}
});
$("photoBtn").addEventListener("click",function(){$("photo").click()});
$("photo").addEventListener("change",function(){
 photos=Array.prototype.slice.call(this.files||[]);this.value="";
 if(photos.length){setSheetTab("manual");$("ai_chatlog").innerHTML='<div class="mu">'+photos.length+' Bild'+(photos.length===1?'':'er')+' angehängt. Du kannst sie zusammen mit einer Beschreibung senden.</div>'}
});
function aiChatLine(who,text){var el=$("ai_chatlog");if(!el)return;var d=document.createElement("div");d.style.cssText="padding:9px 11px;border-radius:12px;max-width:92%;"+(who==="Du"?"align-self:flex-end;background:var(--accent);color:white":"align-self:flex-start;background:var(--bg);border:1px solid var(--line)");d.textContent=(who?who+": ":"")+text;el.appendChild(d)}
function showFoodQuestion(q,opts){
 aiFoodQuestion=q||"";$("ai_followup").hidden=!q;
 if(!q)return;
 $("ai_question").textContent=q;
 $("ai_options").innerHTML=(opts||[]).map(function(x){return'<button type="button" class="sec" data-food-option="'+esc(x)+'">'+esc(x)+'</button>'}).join("");
}
$("ai_options").addEventListener("click",function(e){var b=e.target.closest("[data-food-option]");if(b)$("ai_answer").value=b.dataset.foodOption});
async function runFoodEstimate(answer){
 var btn=$("aiGo");if(btn.dataset.busy==="1")return;
 if(!smp){msg("Trage unter „Einstellungen → KI-Zugang“ einen API-Schlüssel ein.");return}
 if(isOff()){msg("Offline: Die KI-Schätzung braucht Internet.");return}
 var desc=$("desc").value.trim();
 if(!desc&&!photos.length&&!answer){msg("Beschreibe dein Essen oder füge mindestens ein Bild hinzu.");return}
 btn.dataset.busy="1";btn.disabled=true;
 var tick=setInterval(function(){msg("KI analysiert …")},1200);msg("KI analysiert …");
 try{
  var lim=false;try{lim=(await smp.limits()).images}catch(e){}
  var o={};if(photos.length&&lim)o.images=photos;
  var hasImg=!!(photos.length&&lim);
  var prompt="Du bist ein genauer, vorsichtiger Ernährungs-Tracking-Assistent. Nutzerbeschreibung hat Vorrang vor Bildinhalten. Beschreibung: "+(desc||"Keine zusätzliche Beschreibung.")+". ";
  if(answer)prompt+="Antwort auf deine Rückfrage: "+answer+". ";
  prompt+="Bilder vorhanden: "+(hasImg?"ja, alle angehängten Bilder gemeinsam auswerten":"nein")+". ";
  prompt+="Wenn eine entscheidende Unsicherheit besteht (z.B. Bratfett, Sauce, Menge, Zubereitung), stelle GENAU EINE kurze, leicht beantwortbare Rückfrage und liefere noch keine endgültigen Nährwerte. Wenn keine wichtige Rückfrage nötig ist oder der Nutzer bereits 'weiß ich nicht' sagt, schätze realistisch mit plausibler Standardannahme. Bei unbekannter Zubereitung verwende einen realistischen Mittelwert. ";
  prompt+="Antworte ausschließlich als JSON mit Feldern: question (string oder leer), options (Array aus 2-4 kurzen Antwortmöglichkeiten), name (string), grams (number), kcal (number), kcal_min (number), kcal_max (number), protein (number), carbs (number), fat (number), fiber (number), sugar (number), salt (number), "+NUT.map(function(x){return'"'+x[0]+'":number'}).join(", ")+". Falls question nicht leer ist, können Nährwerte 0 sein. Wenn geschätzt wird, alle Werte für die gesamte genannte Portion angeben, nicht pro 100g. Salz in g. Mikronährstoffe: "+NUT.map(function(x){return x[0]+" in "+x[2]}).join(", ")+".";
  var r=await smp.json(prompt,o);
  if(r.question){
    if(answer)aiChatLine("Du",answer);
    aiChatLine("VitaLeo",r.question);
    showFoodQuestion(r.question,r.options||[]);
    $("ai_answer").focus();
    msg("Eine kurze Rückfrage hilft, die Schätzung zu verbessern.");
  }else{
    if(answer)aiChatLine("Du",answer);
    showFoodQuestion("",[]);
    var g=+r.grams||100,f=100/g,q=function(x){return Math.round((+x||0)*f*10)/10};
    var fo={n:r.name||desc||"Mahlzeit",kcal:q(r.kcal),p:q(r.protein),c:q(r.carbs),f:q(r.fat),fi:q(r.fiber),su:q(r.sugar),sa:q(r.salt)};
    NUT.forEach(function(x){var mv=+r[x[0]]||0;if(mv>0)fo[x[0]]=Math.round(mv*f*100)/100});
    fill(fo);$("fa").value=Math.round(g);curCode="";
    var range=(+r.kcal_min>0&&+r.kcal_max>=+r.kcal_min)?(" · geschätzte Spanne "+Math.round(+r.kcal_min)+"–"+Math.round(+r.kcal_max)+" kcal"):"";
    aiChatLine("VitaLeo","Schätzung fertig: "+fo.n+" · ca. "+Math.round(+r.kcal||0)+" kcal"+range+". Du kannst die Werte unten prüfen und anpassen.");
    msg("Schätzung eingetragen. Prüfe bei Bedarf Menge und Nährwerte.");
    aiFoodAnswer="";aiFoodQuestion="";
  }
 }catch(e){msg(e&&e.api?e.message:"Die Schätzung hat nicht geklappt"+(e&&e.message?" ("+e.message+")":"")+". Bitte versuche es erneut.")}
 finally{clearInterval(tick);btn.disabled=false;delete btn.dataset.busy}
}
$("aiGo").addEventListener("click",function(){runFoodEstimate("")});
$("ai_reply").addEventListener("click",function(){
 var a=$("ai_answer").value.trim();if(!a)a="Weiß ich nicht – bitte mit einer realistischen Standardannahme schätzen.";
 $("ai_answer").value="";runFoodEstimate(a);
});
$("aiMicroBtn").addEventListener("click",async function(){
 if(!smp){msg("Trage unter „Einstellungen → KI-Zugang“ einen API-Schlüssel ein.");return}
 var n=$("fn").value.trim()||$("desc").value.trim();
 if(!n){msg("Gib zuerst einen Produktnamen ein.");$("fn").focus();return}
 msg("KI ergänzt Vitamine & Mikronährstoffe …");
 var est=await estimateMicrosForFood(n,{kcal:parseFloat($("f_kcal").value)||0,p:parseFloat($("f_p").value)||0,c:parseFloat($("f_c").value)||0,f:parseFloat($("f_f").value)||0});
 if(est){
   MICRO_KEYS.forEach(function(k){if(!parseFloat(FE(k).value)&&est[k]>0)FE(k).value=est[k]});
   msg("Vitamine & Mikronährstoffe per KI ergänzt!");
 }else{
   msg("Konnte Mikronährstoffe gerade nicht schätzen.");
 }
});
$("fx").addEventListener("click",closeSheet);
$("fadd").addEventListener("click",function(){
 var n=$("fn").value.trim(),a=parseFloat($("fa").value),k=parseFloat($("f_kcal").value);
 if(!n){msg("Bitte gib einen Produktnamen ein (Pflichtfeld)!");$("fn").focus();return}
 if(!(a>0)){msg("Gib die Menge an.");$("fa").focus();return}
 if(!(k>=0)){msg("Gib mindestens die kcal pro 100 an.");$("f_kcal").focus();return}
 var funit=$("funit").value||"g";var p={n:n,fav:$("ffav").checked,u:funit},it={id:Date.now()+Math.random(),n:n,m:$("fm").value,a:a,u:funit};
 FK.forEach(function(x){var v=parseFloat(FE(x).value)||0;if(MK[x]){if(v>0){p[x]=v;it[x]=Math.round(v*a/100*100)/100}}else{p[x]=v;it[x]=Math.round(v*a/100*10)/10}});it.kcal=Math.round(it.kcal);
 var pkKey=curCode||"n:"+n.toLowerCase();
 var prevP=S.products[pkKey]||{};
 p.useCount=(prevP.useCount||0)+1;p.lastUsed=Date.now();p.lastA=a;
 var savedProd=($("fs").checked||$("ffav").checked||prevP.n);
 if(savedProd)S.products[pkKey]=Object.assign({},prevP,p);
 if(funit==="ml"&&$("f_add_water").checked){var dw=wr(cur);dw.water=Math.max(0,(dw.water||0)+Math.round(a));it.wml=Math.round(a)}
 var targetDay=cur;
 wr(targetDay).items.push(it);save();closeSheet();render();
 if(smp&&S.cfg.autoMicros&&hasMissingMicros(p)){
   enrichDayItemMicros(targetDay,it.id,savedProd?pkKey:"");
 }});

function estK(){return Math.round(4*(parseFloat($("f_p").value)||0)+4*(parseFloat($("f_c").value)||0)+9*(parseFloat($("f_f").value)||0))}
function calcHint(){var p=parseFloat($("f_p").value)||0,c=parseFloat($("f_c").value)||0,f=parseFloat($("f_f").value)||0,k=$("f_kcal"),o=$("calc");
if(!p&&!c&&!f){o.textContent="";if(k.dataset.auto){k.value="";delete k.dataset.auto}return}
var e=estK();
if(k.value===""||k.dataset.auto){k.value=e;k.dataset.auto="1";o.style.color="";o.textContent="Aus Makros berechnet: ca. "+e+" kcal";return}
var kv=parseFloat(k.value)||0;
if(Math.abs(kv-e)>Math.max(25,e*.15)){o.style.color="var(--bad)";o.innerHTML="Abweichung zu Makros (ca. "+e+" kcal). <button class='sec' type='button' id='calcApply' style='min-height:32px;padding:0 8px'>Auf "+e+" setzen</button>"}
else{o.style.color="var(--ok)";o.textContent="✓ Passt zu den Makros"}}
["f_p","f_c","f_f"].forEach(function(i){$(i).addEventListener("input",calcHint)});
$("f_kcal").addEventListener("input",function(){delete this.dataset.auto;calcHint()});
$("calc").addEventListener("click",function(e){if(e.target.id==="calcApply"){$("f_kcal").value=estK();calcHint()}});

/* Aktivitäten */
var SP=[{id:"kraft",n:"Fitnessstudio",ic:"🏋️",met:3.4,km:0},{id:"lauf",n:"Laufen",ic:"🏃",met:6.8,km:1},{id:"rad",n:"Fahrradfahren",ic:"🚴",met:4.8,km:1},{id:"fuss",n:"Fußball",ic:"⚽",met:4.6,km:0},{id:"schw",n:"Schwimmen",ic:"🏊",met:4.8,km:1},{id:"wand",n:"Wandern",ic:"🥾",met:3.5,km:1}];
var AS=null;
function allSp(){return SP.concat(S.sports||[])}
function hd(t){return'<div class="top" style="margin:0 0 12px"><b style="font-size:18px">'+t+'</b><button class="ic" data-x="close" aria-label="Schließen">×</button></div>'}
function grab(){if(!AS||AS.step!==2)return;var g=function(i){var e=$(i);return e?e.value:""};AS.dur=g("a_d");AS.km=g("a_k");AS.kc=g("a_c")}
var EFF_MAP={easy:{l:"Locker",m:0.75},med:{l:"Mittel",m:1.0},hard:{l:"Anstrengend",m:1.2}};
function effortFactor(){var ef=EFF_MAP[AS&&AS.eff||"med"]||EFF_MAP.med;return ef.m;}
function est(){var s=AS.sp,w=lastW()||75,d=parseFloat(AS.dur)||0,km=parseFloat(AS.km)||0,ef=effortFactor();
var baseKc=s.id==="lauf"&&km>0?(w*km*0.78):(s.met*w*d/60);
return Math.max(0,Math.round(baseKc*ef));}
function openAct(){AS={step:0,eff:"med"};renderAct();$("asheet").hidden=false}
function newAS(sp){AS={step:2,sp:sp,ex:[],pl:"",dur:"",km:"",kc:"",eff:"med"}}
function renderAct(){var h='<div class="card">';
if(AS.step===0){h+=hd("Sportart wählen")+'<div class="tiles">'+allSp().map(function(x){return'<button class="tile" data-x="sp" data-v="'+x.id+'"><span>'+x.ic+'</span>'+esc(x.n)+'</button>'}).join("")+'<button class="tile" data-x="new"><span>＋</span>Eigene Sportart</button></div>'}
else if(AS.step===1){h+=hd("Eigene Sportart")+'<label class="mu" for="sn">Name</label><input id="sn" placeholder="z. B. Tennis oder Klettern"><label class="mu" for="si" style="display:block;margin-top:8px">Grund-Intensität</label><select id="si"><option value="2.8">Leicht</option><option value="4.2" selected>Mittel</option><option value="6.2">Hart</option></select><label class="chk" style="margin-top:6px"><input type="checkbox" id="sk"> Strecke erfassen</label><p class="err" id="a_m"></p><button class="pri" data-x="mk">Speichern</button>'}
else{var s=AS.sp,curEff=AS.eff||"med";h+=hd(s.ic+" "+esc(s.n))+'<div class="g"><div><label for="a_d">Dauer (min)</label><input id="a_d" type="number" inputmode="numeric" value="'+esc(AS.dur)+'"></div>'+(s.km?'<div><label for="a_k">Strecke (km)</label><input id="a_k" type="number" step="0.1" inputmode="decimal" value="'+esc(AS.km)+'"></div>':"")+'</div>';
h+='<label class="mu" style="display:block;margin-top:12px">Wie anstrengend war es?</label><div class="chips" style="margin-top:6px;margin-bottom:4px">'+[["easy","😌 Locker (−25%)"],["med","🙂 Mittel"],["hard","🔥 Anstrengend (+20%)"]].map(function(eo){return'<button type="button" data-x="eff" data-v="'+eo[0]+'" class="'+(curEff===eo[0]?"on":"")+'">'+eo[1]+'</button>'}).join("")+'</div>';
if(s.id==="kraft"){h+='<label class="mu" for="a_p" style="display:block;margin-top:10px">Trainingstag</label><select id="a_p"><option value="">Freies Training</option>'+S.plans.map(function(q){return'<option value="'+q.id+'"'+(String(q.id)===AS.pl?" selected":"")+'>'+esc(q.n)+'</option>'}).join("")+'</select><p class="mu" style="margin:12px 0 6px">Übungen nur für heute:</p>';
AS.ex.forEach(function(x,i){var a='data-xi="'+i+'"';h+='<div class="ex"><input class="n" '+a+' data-xf="n" value="'+esc(x.n)+'" placeholder="Übung" aria-label="Übung"><button data-x="de2" data-v="'+i+'" aria-label="Übung löschen">×</button><div><label>Sätze</label><input '+a+' data-xf="s" type="number" inputmode="numeric" value="'+x.s+'"></div><div><label>Wdh.</label><input '+a+' data-xf="r" type="number" inputmode="numeric" value="'+x.r+'"></div><div><label>kg</label><input '+a+' data-xf="w" type="number" inputmode="decimal" value="'+x.w+'"></div><label class="chk" style="grid-column:1/5;min-height:36px"><input type="checkbox" '+a+' data-xf="u"'+(x.u?" checked":"")+'> Einseitig (je Seite)</label></div>'});
h+='<div class="g" style="margin-top:8px"><select id="a_exlib"><option value="">Übung aus Bibliothek wählen …</option>'+(S.exercises||[]).map(function(x,j){return'<option value="'+j+'">'+esc(x.n)+'</option>'}).join('')+'</select><button class="sec" data-x="addlib">Hinzufügen</button></div><button class="sec" data-x="ae" style="width:100%">+ Eigene Übung</button>'+(AS.pl?'<label class="chk"><input type="checkbox" id="a_sv"> Änderungen auch im gespeicherten Trainingstag übernehmen</label>':"")}
h+='<label class="mu" for="a_c" style="display:block;margin-top:14px">Verbrannte kcal (Richtwert: ~'+est()+' kcal)</label><div class="g"><input id="a_c" type="number" inputmode="numeric" value="'+esc(AS.kc)+'" placeholder="leer = Richtwert ('+est()+')">'+'<button class="sec" data-x="ai">Mit KI prüfen</button></div><p class="err" id="a_m" role="status"></p><button class="pri" data-x="save">Eintragen</button>'}
$("asheet").innerHTML=h+'</div>'}
async function aiKcal(){var m=$("a_m"),d=parseFloat(AS.dur)||0;if(!(d>0)){m.style.color="var(--bad)";m.textContent="Gib zuerst die Dauer ein.";return}
m.style.color="var(--mu)";m.textContent="KI schätzt …";var ok=0;
if(smp){try{var ex=(AS.ex||[]).filter(function(x){return x.n}).map(function(x){return x.n+" "+x.s+"x"+x.r+" mit "+x.w+" kg"+(x.u?" (einseitig)":"")}).join("; ");
var effLbl=(EFF_MAP[AS.eff||"med"]||EFF_MAP.med).l;
var r=await smp.json("Schätze realistisch die verbrannten Aktiv-kcal (ohne Grundumsatz, konservativ/realistisch) für: "+AS.sp.n+", Dauer "+d+" min, empfundene Anstrengung: "+effLbl+(parseFloat(AS.km)?", Strecke "+AS.km+" km":"")+", Körpergewicht "+(lastW()||75)+" kg"+(ex?", Übungen: "+ex:"")+". Antworte NUR mit JSON: {\"kcal\":number}");
if(r&&+r.kcal>0){AS.kc=Math.round(+r.kcal);ok=1}}catch(e){}}
if(!ok)AS.kc=est();renderAct();$("a_m").style.color="var(--mu)";$("a_m").textContent=ok?"Von der KI geschätzt.":"Realistischer Richtwert eingetragen (ohne API-Verbrauch)."}
function saveAct(){grab();var s=AS.sp,d=parseFloat(AS.dur)||0;if(!(d>0)){$("a_m").style.color="var(--bad)";$("a_m").textContent="Gib die Dauer in Minuten ein.";return}
var km=parseFloat(AS.km)||0,kc=parseFloat(AS.kc);if(!(kc>=0))kc=est();
var ex=AS.ex.filter(function(x){return x.n.trim()}),pq=S.plans.filter(function(q){return String(q.id)===AS.pl})[0];
wr(cur).acts.push({id:Date.now(),t:s.id,n:s.n,ic:s.ic,dur:d,km:km,kcal:Math.round(kc),eff:AS.eff||"med",pl:pq?pq.n:"",ex:ex});
if(pq&&$("a_sv")&&$("a_sv").checked)pq.ex=ex.map(function(x){return{n:x.n,s:x.s,r:x.r,w:x.w,u:x.u}});
save();$("asheet").hidden=true;render()}
$("asheet").addEventListener("click",function(e){var b=e.target.closest("[data-x]");if(!b){if(e.target===$("asheet"))$("asheet").hidden=true;return}var x=b.dataset.x,v=b.dataset.v;grab();
if(x==="close"){$("asheet").hidden=true;return}
if(x==="sp")newAS(allSp().filter(function(q){return q.id===v})[0]);
else if(x==="new")AS={step:1};
else if(x==="mk"){var n=$("sn").value.trim();if(!n){$("a_m").textContent="Gib einen Namen ein.";return}var ns={id:"c"+Date.now(),n:n,ic:"⭐",met:+$("si").value,km:$("sk").checked?1:0};(S.sports=S.sports||[]).push(ns);save();newAS(ns)}
else if(x==="eff"){AS.eff=v;if(!AS.kc)AS.kc="";}
else if(x==="ae")AS.ex.push({n:"",s:3,r:10,w:0});
else if(x==="addlib"){var el=$("a_exlib"),lib=el&&S.exercises[+el.value];if(lib)AS.ex.push({n:lib.n,s:lib.s,r:lib.r,w:lib.w,u:false});}
else if(x==="de2")AS.ex.splice(+v,1);
else if(x==="ai"){aiKcal();return}
else if(x==="save"){saveAct();return}
renderAct()});
$("asheet").addEventListener("change",function(e){var t=e.target;
if(t.id==="a_p"){grab();AS.pl=t.value;var q=S.plans.filter(function(p){return String(p.id)===t.value})[0];AS.ex=q?q.ex.map(function(x){return{n:x.n,s:x.s,r:x.r,w:x.w,u:x.u}}):[];renderAct();return}
if(t.dataset.xi!=null){var o=AS.ex[+t.dataset.xi],f=t.dataset.xf;o[f]=f==="n"?t.value:f==="u"?t.checked:(parseFloat(t.value)||0)}});

render();
migratePhotos();

(function enableTabSwipe(){
  var sx=0,sy=0,st=0,dx=0,dy=0,tracking=false,locked=false,animating=false;
  var appEl=document.getElementById("app");
  if(!appEl)return;

  function visibleTabs(){
    var T=S.cfg&&S.cfg.tabs||{};
    return TB.filter(function(x){return x[0]==="t"||x[0]==="z"||T[x[0]]}).map(function(x){return x[0]});
  }
  function tabLabel(id){
    var m=TB.filter(function(x){return x[0]===id})[0];
    return m?m[1]:id;
  }
  function isSwipeBlocked(el){
    if(!el||!appEl.contains(el))return true;
    if(el.closest(".ov:not([hidden]),#tabs,.sb,input,textarea,select,svg"))return true;
    var curEl=el;
    while(curEl&&curEl!==appEl&&curEl!==document.body){
      if(curEl.scrollWidth>curEl.clientWidth+6){
        var stw=getComputedStyle(curEl).overflowX;
        if(stw==="auto"||stw==="scroll")return true;
      }
      curEl=curEl.parentElement;
    }
    return false;
  }
  function resetDrag(instant){
    appEl.style.transition=instant?"none":"transform .2s cubic-bezier(.22,1,.36,1),opacity .2s ease";
    appEl.style.transform="";
    appEl.style.opacity="";
    if(instant){
      requestAnimationFrame(function(){appEl.style.transition="";});
    }else{
      setTimeout(function(){appEl.style.transition="";},210);
    }
  }
  function adjacentTab(delta){
    var tabs=visibleTabs();
    var idx=tabs.indexOf(view);
    if(idx===-1)idx=0;
    var ni=idx+delta;
    if(ni<0||ni>=tabs.length)return null;
    return tabs[ni];
  }

  document.addEventListener("touchstart",function(e){
    if(animating||e.touches.length!==1||isSwipeBlocked(e.target)){tracking=false;locked=false;return}
    tracking=true;
    locked=false;
    dx=0;dy=0;
    sx=e.touches[0].clientX;
    sy=e.touches[0].clientY;
    st=Date.now();
    appEl.style.transition="none";
    appEl.style.willChange="transform,opacity";
  },{passive:true});

  document.addEventListener("touchmove",function(e){
    if(!tracking||e.touches.length!==1)return;
    dx=e.touches[0].clientX-sx;
    dy=e.touches[0].clientY-sy;
    var ax=Math.abs(dx),ay=Math.abs(dy);
    if(!locked){
      if(ax<8&&ay<8)return;
      if(ay>ax*1.35){tracking=false;resetDrag(true);return}
      if(ax>=8&&ax>=ay*1.05){locked=true}
      else return;
    }
    var sign=dx<0?-1:1;
    var cand=adjacentTab(sign===-1?1:-1);
    var maxShift=Math.min(window.innerWidth*0.44,175);
    var visualDx=!cand?(dx*0.2):(sign*Math.min(1,ax/(window.innerWidth*0.48))*maxShift);
    var op=Math.max(0.58,1-Math.min(0.42,ax/(window.innerWidth*1.05)));
    appEl.style.transform="translate3d("+visualDx.toFixed(1)+"px,0,0)";
    appEl.style.opacity=op.toFixed(2);
  },{passive:true});

  function finishGesture(){
    if(!tracking){return}
    tracking=false;
    var dt=Date.now()-st;
    var ax=Math.abs(dx),ay=Math.abs(dy);
    var sign=dx<0?-1:1;
    var cand=adjacentTab(sign===-1?1:-1);
    var fastFlick=locked&&dt<520&&ax>30&&ax>=ay*1.05;
    var pastThreshold=locked&&ax>Math.min(window.innerWidth*0.18,72)&&ax>=ay*1.05;

    if(cand&&(fastFlick||pastThreshold)){
      animating=true;
      var outX=sign*Math.min(window.innerWidth*0.65,260);
      appEl.style.transition="transform .15s cubic-bezier(.32,0,.67,0),opacity .15s ease";
      appEl.style.transform="translate3d("+outX+"px,0,0)";
      appEl.style.opacity="0.18";
      setTimeout(function(){
        view=cand;
        zOpen=false;
        render();
        var inX=-sign*65;
        appEl.style.transition="none";
        appEl.style.transform="translate3d("+inX+"px,0,0)";
        appEl.style.opacity="0.4";
        requestAnimationFrame(function(){
          requestAnimationFrame(function(){
            appEl.style.transition="transform .22s cubic-bezier(.22,1,.36,1),opacity .22s ease";
            appEl.style.transform="translate3d(0,0,0)";
            appEl.style.opacity="1";
            showToast(tabLabel(view));
            setTimeout(function(){
              appEl.style.transition="";
              appEl.style.transform="";
              appEl.style.opacity="";
              appEl.style.willChange="";
              animating=false;
            },230);
          });
        });
      },155);
    }else{
      resetDrag(false);
      appEl.style.willChange="";
    }
  }

  document.addEventListener("touchend",finishGesture,{passive:true});
  document.addEventListener("touchcancel",function(){
    if(!tracking)return;
    tracking=false;
    resetDrag(false);
    appEl.style.willChange="";
  },{passive:true});
})(); /* Ende enableTabSwipe – hier fehlte die Klammer, dadurch war isOff() & Co. von außen unsichtbar */

/* Einheitliche orange Linien-Icons statt bunter Emojis */
var UI_ICONS={
"🔥":'<path d="M12 2.5c.8 3.2 5 5.3 5 10a5 5 0 0 1-10 0c0-2.3 1-3.8 2.3-5 .2 1.7 1 2.7 2 3.1-.1-3 .2-5.6.7-8.1z"/>',
"✨":'<path d="M11 3l1.8 4.7 4.7 1.8-4.7 1.8L11 16l-1.8-4.7L4.5 9.5l4.7-1.8zM18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
"🧬":'<path d="M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9M8.5 6.5h7M8.5 17.5h7M10 12h4"/>',
"⭐":'<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
"🎉":'<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
"📊":'<path d="M5 20v-8M12 20V5M19 20v-5M3 20h18"/>',
"💧":'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
"✅":'<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8 12.5l2.8 2.8L16.5 9"/>',
"📈":'<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
"📉":'<path d="M3 7l6 6 4-4 8 8M15 17h6v-6"/>',
"⚡":'<path d="M13 2.5L4.5 14H11l-1 7.5L19.5 10H13z"/>',
"🛒":'<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3.5h3l2.5 12h11L21 7.5H6.3"/>',
"📷":'<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
"📸":'<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
"🖼":'<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="9.5" r="1.8"/><path d="M21 16l-5-5-9 9"/>',
"📌":'<path d="M9 3h6l-1 6 4 4H6l4-4zM12 13v8"/>',
"👟":'<path d="M3 16.5V9l4 1.5 3-3 3.5 4 5 1.5a2.5 2.5 0 0 1 2.5 2.5v1zM3 19.5h18"/>',
"💊":'<rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="M8.5 8.5l7 7"/>',
"🧠":'<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>',
"📏":'<path d="M3 17L17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2"/>',
"📐":'<path d="M3 17L17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2"/>',
"🍽":'<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 1-3 4-3 7h3v11"/>',
"📅":'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
"🗓":'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
"💳":'<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>',
"💲":'<path d="M12 3v18M16.5 7.5C16 6 14.3 5 12 5 9.5 5 7.5 6.3 7.5 8.3c0 4.4 9 2.4 9 7 0 2-2 3.7-4.5 3.7-2.4 0-4.2-1-4.8-2.7"/>',
"⚖":'<path d="M12 3v18M7.5 21h9M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"/>',
"📝":'<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5M8 13h8M8 17h5"/>',
"💾":'<path d="M5 3h11l4 4v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>',
"🏋":'<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
"🍲":'<path d="M3 11h18a9 9 0 0 1-18 0zM8 7.5c0-1.5 1.5-1.5 1.5-3M13 7.5c0-1.5 1.5-1.5 1.5-3"/>',
"🍳":'<circle cx="10" cy="12" r="7"/><circle cx="10" cy="12" r="2.5"/><path d="M17 12h5"/>',
"🎯":'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
"🧭":'<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
"🔄":'<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4"/>',
"⚠":'<path d="M12 3.5l9.5 16.5h-19zM12 10v4M12 17h.01"/>',
"🧪":'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M7.5 14h9"/>',
"💬":'<path d="M4 5h16v11H9l-5 4z"/>',
"📘":'<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11"/>',
"🧩":'<path d="M10 3.5a2 2 0 0 1 4 0V6h4a1 1 0 0 1 1 1v4h-2.5a2 2 0 0 0 0 4H19v4a1 1 0 0 1-1 1h-4v-2.5a2 2 0 0 0-4 0V20H6a1 1 0 0 1-1-1v-4h2.5a2 2 0 0 0 0-4H5V7a1 1 0 0 1 1-1h4z"/>',
"🌿":'<path d="M5 19C5 10 11 5 20 4c0 9-5 15-14 15zM5 19l8-8"/>'
};
var ICON_RE=new RegExp("("+Object.keys(UI_ICONS).join("|")+")\\uFE0F?","g");
function iconSvg(k){return'<span class="si" aria-hidden="true"><svg viewBox="0 0 24 24">'+UI_ICONS[k]+'</svg></span>'}
function iconify(root){
  if(!root)return;
  var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:function(n){var p=n.parentNode;if(!p||/^(OPTION|TEXTAREA|SCRIPT|STYLE|TITLE)$/.test(p.nodeName)||p.closest&&p.closest(".si"))return NodeFilter.FILTER_REJECT;ICON_RE.lastIndex=0;return ICON_RE.test(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP}}),L=[];
  while(w.nextNode())L.push(w.currentNode);
  L.forEach(function(n){
    var frag=document.createDocumentFragment(),parts=n.nodeValue.split(ICON_RE);
    parts.forEach(function(s,i){if(!s)return;if(i%2){var t=document.createElement("template");t.innerHTML=iconSvg(s);frag.appendChild(t.content)}else frag.appendChild(document.createTextNode(s.replace(/^\uFE0F/,"")))});
    n.parentNode.replaceChild(frag,n);
  });
}
try{iconify(document.body);new MutationObserver(function(ms){ms.forEach(function(m){if(m.type==="characterData")iconify(m.target.parentNode);else m.addedNodes.forEach(function(x){if(x.nodeType===1)iconify(x);else if(x.nodeType===3&&x.parentNode)iconify(x.parentNode)})})}).observe(document.body,{childList:true,subtree:true,characterData:true})}catch(e){}


/* Offline-Modus: Hinweis auf allen Tabs + Schutz für Internet-Funktionen */
function isOff(){return navigator.onLine===false}
function offBar(){var el=$("offbar");if(!el){el=document.createElement("div");el.id="offbar";el.setAttribute("role","status");document.body.appendChild(el)}el.innerHTML='<span class="offdot"></span>Offline – alles wird lokal gespeichert. KI &amp; Barcode-Suche sind wieder da, sobald du online bist.';el.hidden=!isOff();document.body.classList.toggle("is-off",isOff())}
window.addEventListener("online",function(){offBar();showToast("Wieder online.");try{refreshOfflineStatus()}catch(e){}});
window.addEventListener("offline",function(){offBar();try{refreshOfflineStatus()}catch(e){}});
offBar();


/* Datumswechsel: App bleibt über Mitternacht offen (z. B. als Homescreen-App) */
function checkDayRollover(){var n=iso(new Date());if(n!==today){var wasToday=cur===today;today=n;if(wasToday)cur=n;cm=cur.slice(0,7);try{render()}catch(e){}}}
document.addEventListener("visibilitychange",function(){if(!document.hidden)checkDayRollover()});
window.addEventListener("focus",checkDayRollover);
setInterval(checkDayRollover,60000);


/* Bedienbarkeit: fehlende Beschriftungen für Screenreader ergänzen */
var A11Y_ACT={goz:"Ziele bearbeiten",open:"Essen hinzufügen",scan:"Barcode scannen",del:"Eintrag löschen",edititem:"Eintrag bearbeiten",wa:"Wasser ändern",cpmeal:"Von gestern übernehmen"};
function a11yPass(root){try{(root||document).querySelectorAll("button:not([aria-label]),input:not([aria-label]),select:not([aria-label]),textarea:not([aria-label])").forEach(function(el){
  if(el.tagName==="BUTTON"){var tx=(el.textContent||"").replace(/\s+/g," ").trim();if(!tx||tx.length<=2){var l=el.getAttribute("title")||A11Y_ACT[el.dataset.a]||el.dataset.a&&("Aktion "+el.dataset.a)||"";if(l)el.setAttribute("aria-label",l)}if(!el.getAttribute("type"))el.setAttribute("type","button")}
  else{if(el.id&&document.querySelector('label[for="'+el.id+'"]'))return;if(el.closest("label"))return;var ph=el.getAttribute("placeholder")||el.getAttribute("title");if(ph)el.setAttribute("aria-label",ph)}
})}catch(e){}}
try{a11yPass(document);var _a11yQ=0;new MutationObserver(function(){if(_a11yQ)return;_a11yQ=requestAnimationFrame(function(){_a11yQ=0;a11yPass(document)})}).observe(document.body,{childList:true,subtree:true})}catch(e){}

})();

(function initPWA(){
  try{
    /* Einzeldatei: Symbol & Manifest als Daten-URL. Website-Version: echte Dateien (manifest.webmanifest, icons/). */
    var svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#18181B"/><circle cx="32" cy="32" r="19" fill="none" stroke="#4A2618" stroke-width="5.4"/><path d="M32 13a19 19 0 1 1-17.9 25.5" fill="none" stroke="#F26B3A" stroke-width="5.4" stroke-linecap="round"/><path d="M22 33l7 7 13-13" fill="none" stroke="#FFB394" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var iconUrl="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
    var icEl=document.getElementById("pwa-icon");if(icEl&&!icEl.getAttribute("href"))icEl.href=iconUrl;
    var fvEl=document.getElementById("pwa-fav");if(fvEl&&!fvEl.getAttribute("href"))fvEl.href=iconUrl;
    var mEl=document.getElementById("pwa-manifest");
    if(mEl&&!mEl.getAttribute("href")){var manifest={name:"Fitness Tracker VitaLeo",short_name:"VitaLeo",start_url:".",display:"standalone",background_color:"#0E0E10",theme_color:"#0E0E10",icons:[{src:iconUrl,sizes:"any",type:"image/svg+xml",purpose:"any"}]};mEl.href="data:application/manifest+json;charset=utf-8,"+encodeURIComponent(JSON.stringify(manifest))}
    /* Offline-Cache: braucht sw.js im selben Ordner und HTTPS (oder localhost). */
    if("serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost"||location.hostname==="127.0.0.1")){
      navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(function(reg){try{reg.update()}catch(e){}}).catch(function(){});
    }
  }catch(e){}
})();
