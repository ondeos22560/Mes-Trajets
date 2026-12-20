'use strict';
const $=id=>document.getElementById(id), modal=$('modal'), colors=['#0676db','#df4a2d','#8135d2','#008964','#cf287d','#bc7200'];
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const day=t=>t?new Date(t).toLocaleDateString('sv-SE'):'', date=t=>t?new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'}):'Sans date'
function duration(s){return s==null?'—':Math.floor(s/3600)+' h '+String(Math.floor(s/60)%60).padStart(2,'0')}
function distance(segs){let m=0;for(let s of segs)for(let i=1;i<s.length;i++)m+=L.latLng(s[i-1]).distanceTo(s[i]);return m/1000}
function km(n){return n.toLocaleString('fr',{maximumFractionDigits:1})+' km'}
let timer
function note(t){$('toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',4500)}
window.onunhandledrejection=e=>{console.error(e.reason);note('Échec • '+(e.reason?.message||'Vérifier le stockage'))}
function box(title,body){modal.innerHTML='<h2>'+esc(title)+'</h2>'+body+'<button id="close">Fermer</button>';$('close').onclick=()=>modal.close();modal.showModal()}
const map=L.map('map',{zoomControl:false,preferCanvas:true}).setView([43.61,3.88],11)
L.control.zoom({position:'bottomright'}).addTo(map)
const planIGN=L.tileLayer('https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/png',{maxZoom:19,attribution:'© IGN – Géoplateforme'}).addTo(map)
const photo=L.tileLayer('https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/jpeg',{maxZoom:19,attribution:'© IGN – Géoplateforme'})
$('base').onclick=()=>{let aerial=map.hasLayer(photo);map.removeLayer(aerial?photo:planIGN);(aerial?planIGN:photo).addTo(map);$('base').textContent=aerial?'Photo IGN':'Plan IGN'}
for(let layer of [planIGN,photo])layer.on('load',()=>{if(map.hasLayer(layer)&&![...layer.getContainer().querySelectorAll('img')].some(i=>i.naturalWidth))note('Fond indisponible • essayez l’autre fond')})
new ResizeObserver(()=>{map.invalidateSize();if(!active)fit()}).observe($('area'))
const overlay=L.layerGroup().addTo(map),live=L.layerGroup().addTo(map)
let filtered=[],rows=[],sample=false,mode=0,hiddenIds=new Set(),shown=[],account='local',busy=false,active=false
let removedExamples=[]
const examples=demos.map(([name,sec,points],i)=>({id:'demo'+i,name:'Montpellier → '+name,sec,t:Date.UTC(2026,11,18-i*2,9),segs:[points],color:i}))
function reset(){hiddenIds.clear();for(let x of ['search','from','to'])$(x).value='';$('range').hidden=true}
function fit(a=shown){if(a.length)map.fitBounds(L.latLngBounds(a.flatMap(r=>r.segs.flat())),{paddingTopLeft:[32,66],paddingBottomRight:[40,45],maxZoom:16,animate:false})}
function render(center=false){
 overlay.clearLayers()
 filtered=(sample?examples.filter(x=>!removedExamples.includes(x.id)):rows.filter(r=>!r.deleted)).filter(r=>r.name.toLowerCase().includes($('search').value.toLowerCase())&&(!$('from').value||day(r.t)>=$('from').value)&&(!$('to').value||r.t&&day(r.t)<=$('to').value)).sort((a,b)=>b.t-a.t)
 shown=filtered.filter(r=>!hiddenIds.has(r.id))
 $('list').replaceChildren();$('source').hidden=!sample;$('restore').hidden=!removedExamples.length;$('demo').textContent=sample?'Mes trajets':'Exemples'
 $('all').textContent=shown.length?'Masquer':'Afficher'
 $('all').disabled=!filtered.length
 $('all').title=shown.length?'Masquer les trajets de la liste':'Afficher les trajets de la liste'
 $('fit').disabled=!shown.length
 $('count').textContent=shown.length+' / '+filtered.length+' visibles'
 $('gpx').disabled=!shown.length;$('json').disabled=sample||!rows.some(r=>!r.deleted)
 let total=0,time=0,heat=[]
 for(let r of filtered){
 let visible=!hiddenIds.has(r.id),color=colors[r.color%6],len=distance(r.segs)
 let el=document.createElement('article')
 el.innerHTML='<input aria-label="Afficher" type="checkbox" style="accent-color:'+color+'" '+(visible?'checked':'')+'><button class="grow plain">'+esc(r.name)+'<small>'+date(r.t)+' · '+km(len)+' · '+duration(r.sec)+'</small></button><button class="plain" aria-label="Actions du trajet" title="Actions du trajet">•••</button>'
 el.children[0].onchange=()=>{visible?hiddenIds.add(r.id):hiddenIds.delete(r.id);render()}
 el.children[1].onclick=()=>{hiddenIds.delete(r.id);render();fit([r])}
 el.children[2].onclick=()=>detail(r);$('list').append(el)
 if(!visible)continue
 total+=len;time+=r.sec||0
 if(mode===2){
 for(let s of r.segs){let next=0;for(let i=1;i<s.length;i++){
 let a=s[i-1],b=s[i],m=L.latLng(a).distanceTo(b);if(!m)continue
 for(;next<m;next+=Math.max(60,m/1000))heat.push([a[0]+(b[0]-a[0])*next/m,a[1]+(b[1]-a[1])*next/m,0.35])
 next-=m}}
 }else{
 let c=mode?'#007765':color
 L.polyline(r.segs,{color:'white',weight:7,opacity:.85,interactive:false}).addTo(overlay)
 L.polyline(r.segs,{color:c,weight:4}).addTo(overlay).bindTooltip(esc(r.name)).on('click',()=>detail(r))
 for(let [p,label] of [[r.segs[0][0],'Départ'],[r.segs.at(-1).at(-1),'Arrivée']])L.circleMarker(p,{radius:6,color:'white',weight:2,fillColor:c,fillOpacity:1}).addTo(overlay).bindTooltip(label+' · '+esc(r.name)).on('click',()=>detail(r))
 }}
 if(heat.length)L.heatLayer(heat,{radius:14,blur:12,maxZoom:13,minOpacity:.32}).addTo(overlay)
 if(!filtered.length)$('list').textContent=($('search').value||$('from').value||$('to').value)?'Aucun trajet ne correspond aux filtres.':sample?'Aucun exemple affiché. Vérifiez les filtres ou restaurez les exemples.':'Aucun trajet. Importez un GPX ou ouvrez les exemples.'
 $('stats').innerHTML=[[shown.length,shown.length===1?'Trajet':'Trajets'],[km(total),'Distance'],[shown.length&&!shown.some(r=>r.sec!=null)?'—':duration(time),shown.length&&shown.every(r=>r.sec==null)?'Durée inconnue':shown.some(r=>r.sec==null)?'Durée connue':'Durée']].map(([v,k])=>'<div><b>'+v+'</b><small>'+k+'</small></div>').join('')
 if(center)fit()
}
function openRename(r){
 const dialog=$('renameBox'),field=$('newName'),error=$('renameError'),apply=$('applyRename')
 field.value=r.name
 const check=()=>{
  const text=field.value.trim()
  error.textContent=!text?'Saisis un nom de trajet.':text===r.name?'Modifie le nom pour valider.':''
  apply.disabled=!!error.textContent
 }
 field.oninput=check
 check()
 $('cancelRename').onclick=()=>dialog.close()
 $('renameForm').onsubmit=async event=>{
  event.preventDefault()
  if(apply.disabled)return
  const name=field.value.trim()
  const current=rows.find(x=>x.id===r.id)
  if(!current||current.deleted||current.stamp!==r.stamp){
   dialog.close();modal.close();note('Trajet modifié ou supprimé. Rouvre sa fiche.');return
  }
  apply.disabled=true
  $('cancelRename').disabled=true
  dialog.oncancel=e=>e.preventDefault()
  try{
   await change({...current,name},false)
   dialog.close();modal.close()
   const clearSearch=!name.toLowerCase().includes($('search').value.toLowerCase())
   if(clearSearch)$('search').value=''
   render();note(clearSearch?'Trajet renommé · Recherche effacée':'Trajet renommé');sync()
  }catch(e){
   if(rows.find(x=>x.id===r.id)?.name===name)rows=rows.map(x=>x.id===r.id?current:x)
   error.textContent='Enregistrement impossible. Vérifie le stockage disponible.'
   apply.disabled=false
  }finally{
   $('cancelRename').disabled=false
   dialog.oncancel=null
  }
 }
 dialog.showModal()
 field.focus();field.select()
}
function detail(r){
 let d=distance(r.segs)
 box(r.name,'<p>'+date(r.t)+' · '+km(d)+' · '+duration(r.sec)+'</p>'+(r.sec?'<p>Moyenne sur la durée totale · '+Math.round(d*3600/r.sec)+' km/h</p>':'')+'<button id="one">Exporter en GPX</button><button id="solo">Afficher uniquement ce trajet</button>'+(sample?'':'<button id="rename"><span aria-hidden="true">✎</span> Renommer</button>')+'<button id="remove" class="stop"><span aria-hidden="true">🗑</span> Supprimer ce trajet</button>')
 $('solo').onclick=()=>{modal.close();hiddenIds=new Set((sample?examples:rows).filter(x=>x.id!==r.id).map(x=>x.id));render(true)}
 $('one').onclick=()=>exportGPX([r])
 if(!sample){
 $('rename').onclick=()=>openRename(r)
 }
 const example=sample
 $('remove').onclick=async()=>{
  const scope=example?'Cet exemple pourra être restauré sur cet appareil.':session?'La suppression sera synchronisée sur vos appareils.':'Ce trajet sera supprimé du carnet local.'
  if(!confirm('Supprimer « '+r.name+' » ?\n'+scope))return
  modal.close()
  if(example){
   const next=[...removedExamples,r.id]
   await db.set('removed-'+storeKey(),next)
   removedExamples=next
   render()
  }else await change({id:r.id,deleted:true})
  note('Trajet supprimé')
 }
}
$('restore').onclick=async()=>{
 await db.del('removed-'+storeKey())
 removedExamples=[]
 reset();render(true)
}
$('demo').onclick=()=>{sample=!sample;reset();render(true)}
$('all').onclick=()=>{if(shown.length)shown.forEach(r=>hiddenIds.add(r.id));else filtered.forEach(r=>hiddenIds.delete(r.id));render(true)}
$('fit').onclick=()=>fit()
$('dates').onclick=()=>{if(!$('range').hidden){$('from').value=$('to').value='';render(true)}$('range').hidden=!$('range').hidden}
for(let id of ['from','to','search'])$(id).oninput=()=>render(true)
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>{mode=i;document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('on',x===b));render();if(i===2)note('Densité approximative des traces visibles')})
async function saveFile(name,data){
 if(native){let f=await Filesystem.writeFile({path:name,data,directory:Directory.Cache,encoding:Encoding.UTF8});await Share.share({files:[f.uri]});return}
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function exportGPX(a){
 saveFile((sample?'simulation':'trajets')+'.gpx','<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="Mes Trajets" xmlns="http://www.topografix.com/GPX/1/1">'+a.map(r=>'<trk><name>'+(sample?'Simulation · ':'')+esc(r.name)+'</name>'+r.segs.map(s=>'<trkseg>'+s.map(([x,y,t])=>'<trkpt lat="'+x+'" lon="'+y+'">'+(t?'<time>'+new Date(t).toISOString()+'</time>':'')+'</trkpt>').join('')+'</trkseg>').join('')+'</trk>').join('')+'</gpx>')
}
$('gpx').onclick=()=>exportGPX(shown)
$('json').onclick=()=>saveFile('mes-trajets.json',JSON.stringify(rows.filter(r=>!r.deleted)))
$('importer').onclick=()=>$('files').click()
function parseGPX(txt,name){
 const doc=new DOMParser().parseFromString(txt,'application/xml')
 if(doc.querySelector('parsererror'))throw Error('XML incorrect')
 return [...doc.querySelectorAll('trk')].map(tr=>({name:tr.querySelector('name')?.textContent||name,segs:[...tr.querySelectorAll('trkseg')].map(s=>[...s.querySelectorAll('trkpt')].map(p=>[parseFloat(p.getAttribute('lat')),parseFloat(p.getAttribute('lon')),Date.parse(p.querySelector('time')?.textContent)||null]))}))
}
function normalize(r){
 const valid=t=>Number.isSafeInteger(t)&&Math.abs(t)<8640000000000000
 if(!Array.isArray(r.segs)||!r.segs.length||!r.segs.every(s=>Array.isArray(s)&&s.length&&s.every(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Math.abs(p[0])<=90&&Number.isFinite(p[1])&&Math.abs(p[1])<=180&&(p[2]==null||valid(p[2]))))||r.segs.flat().length<2)throw Error('Trace invalide')
 let t=r.segs[0][0][2]||null,end=r.segs.at(-1).at(-1)[2]
 return {id:crypto.randomUUID(),segs:r.segs.map(s=>s.map(p=>p.slice(0,3))),name:String(r.name||'Trajet').slice(0,140),t:valid(r.t)?r.t:t,sec:Number.isFinite(r.sec)&&r.sec>=0?r.sec:t&&end>=t?(end-t)/1000:null,color:rows.length%6}
}
$('files').onchange=async e=>{
 let n=0,skip=0,errors=0,seen=new Set(rows.filter(r=>!r.deleted).map(r=>JSON.stringify(r.segs)))
 for(let f of e.target.files)try{
 let txt=await f.text(),a=f.name.toLowerCase().endsWith('.json')?JSON.parse(txt):parseGPX(txt,f.name)
 if(!a.length)throw Error()
 for(let item of a){let r=normalize(item),key=JSON.stringify(r.segs);if(seen.has(key)){skip++;continue}seen.add(key);await change(r,false);n++}
 }catch{errors++}
 e.target.value='';sample=false;reset();render(true);sync();note(n+' ajout(s) · '+skip+' doublon(s) · '+errors+' fichier(s) en erreur')
}
const cfg=window.configTrajets,client=cfg.url&&cfg.key?createClient(cfg.url,cfg.key):null
let session=null
const storeKey=()=> 'mestrajets-v1-'+account
const persist=()=>db.set(storeKey(),rows)
async function change(r,refresh=true){
 let data={...r,stamp:Math.max(Date.now(),(rows.find(x=>x.id===r.id)?.stamp||0)+1),dirty:true}
 rows=rows.filter(x=>x.id!==r.id).concat(data)
 await persist()
 if(refresh){render();sync()}
}
async function sync(){
 if(!session||busy||active||document.hidden||modal.open)return
 busy=true;$('cloud').textContent='Synchronisation…'
 try{
 const owner=session.user.id; if((await client.auth.getSession()).data.session?.user.id!==owner)throw Error('Session expirée')
 for(let r of rows.filter(x=>x.dirty)){
 let {error}=await client.from('trips').upsert({owner,id:r.id,stamp:r.stamp,payload:r.deleted?null:r})
 if(error)throw error
 }
 let remote=[]
 for(let start=0;;start+=50){
 let {data,error}=await client.from('trips').select('id,stamp,payload').eq('owner',owner).order('id').range(start,start+49)
 if(error)throw error
 remote.push(...data);if(data.length<50)break
 }
 let idx=new Map(rows.map(r=>[r.id,r])),touch=false
 for(let x of remote){let old=idx.get(x.id);if(!old||old.stamp<x.stamp||old.stamp===x.stamp&&old.dirty){
 idx.set(x.id,{...(x.payload||{deleted:true}),id:x.id,stamp:x.stamp,dirty:false});touch=true}}
 if(touch){let empty=!rows.length;rows=[...idx.values()];await persist();render(empty)}
 $('cloud').textContent=rows.some(x=>x.dirty)?'En attente':'✓ Synchronisé'
 }catch(e){console.error(e);$('cloud').textContent='À synchroniser'}
 finally{busy=false}
}
$('cloud').onclick=()=>{
 if(!client)return box('Mode local','<p>Les trajets restent dans ce navigateur. Utilisez Sauvegarde puis Importer sur l’autre appareil.</p><p>Pour la synchronisation, configurez Supabase dans le projet selon le guide fourni.</p>')
 if(session){
 box('Mon compte','<p>'+esc(session.user.email)+'</p><p>Dernière modification prioritaire. Les traces restent en cache sur cet appareil.</p><button id="now">Synchroniser</button><button id="out">Déconnexion</button>')
 $('now').onclick=()=>{modal.close();sync()}
 $('out').onclick=async()=>{if(busy)return;if(rows.some(x=>x.dirty))return alert('Synchronisez les changements avant de quitter.');let {error}=await client.auth.signOut({scope:'local'});if(error)throw error;location.reload()}
 }else{
 box('Connexion','<p>Utilisez le même compte sur vos appareils. Les trajets locaux restent séparés. Exportez-les avant connexion pour les importer ensuite.</p><input type="email" placeholder="E-mail" id="email"><input type="password" placeholder="Mot de passe" id="pwd"><button id="login" class="primary">Se connecter</button>')
 $('login').onclick=async()=>{let {error}=await client.auth.signInWithPassword({email:$('email').value.trim(),password:$('pwd').value});if(error)return alert(error.message);location.reload()}
 }}
let watch=null,draft,paused=false,breakHere=false,clock,marker,path
function stats(){
 $('live').textContent=(paused?'Pause':draft.segs.length?'● GPS':'Recherche GPS')+' · '+km(draft.km)+' · '+Math.floor((Date.now()-draft.t)/60000)+' min'+(draft.speed!=null&&!paused?' · '+draft.speed+' km/h':'')
}
function point(p,err){
 if(!active||paused)return
 if(err){note('GPS • '+err.message);return}
 let t=p.time||Date.now(),s=draft.segs.at(-1),last=s?.at(-1),v=[p.latitude,p.longitude,t]
 if(p.accuracy>65||last&&t<=last[2])return
 if(!s||breakHere||t-last[2]>60000){draft.segs.push([v]);breakHere=false;path=L.polyline([v],{color:'#007765',weight:5}).addTo(live)}
 else{let m=L.latLng(v).distanceTo(last);if(m<4)return;draft.km+=m/1000;s.push(v);path.addLatLng(v)}
 draft.speed=p.speed>=0&&p.speed!=null?Math.round(p.speed*3.6):null
 if(!marker){marker=L.circleMarker(v,{radius:8,color:'white',fillColor:'#007765',fillOpacity:1}).addTo(live);map.setView(v,16)}else{marker.setLatLng(v);map.panTo(v,{animate:false})}
 db.set('pending-'+storeKey(),draft);stats()
}
function recording(on){
 $('cloud').hidden=on;
 active=on;document.body.classList.toggle('active',on)
 $('cloud').disabled=on;$('record').classList.toggle('stop',on);$('record').textContent=on?'■ Terminer':'● Démarrer'
 $('pause').hidden=!on;$('pause').textContent='Pause'
 document.querySelector('aside').inert=on
 if(!on){clearInterval(clock);$('live').textContent='';live.clearLayers();marker=null;render(true)}
}
$('pause').onclick=()=>{paused=!paused;breakHere=true;$('pause').textContent=paused?'Reprendre':'Pause';stats()}
async function finish(d){
 if(!d.segs.length||d.segs.flat().length<2){note('Trajet non enregistré • moins de deux points');await db.del('pending-'+storeKey());return}
 let name=prompt('Nom du trajet',new Date(d.t).toLocaleString('fr-FR'))||date(d.t)
 let r=normalize({...d,name,sec:Math.round(((d.end||d.segs.at(-1).at(-1)[2])-d.t)/1000)})
 await change(r,false);await db.del('pending-'+storeKey());sample=false;reset();render();fit([r]);sync()
}
$('record').onclick=async()=>{
 $('record').disabled=true
 try{
 if(active){
 if(native)await bg.removeWatcher({id:watch});else navigator.geolocation.clearWatch(watch)
 draft.end=Date.now();recording(false);await finish(draft);return
 }
 if(!native&&!confirm('Version web • Gardez cette page visible et l’écran allumé. Passer sur Waze ou verrouiller le téléphone peut interrompre la trace. Continuer ?'))return
 if(platform==='android')await LocalNotifications.requestPermissions()
 sample=false;overlay.clearLayers();paused=false;breakHere=false;draft={t:Date.now(),km:0,segs:[]}
 recording(true);stats();clock=setInterval(stats,1000)
 try{
 if(native)watch=await bg.addWatcher({backgroundMessage:'Enregistrement GPS en cours',backgroundTitle:'Mes Trajets',requestPermissions:true,stale:false,distanceFilter:6},point)
 else watch=navigator.geolocation.watchPosition(p=>point({latitude:p.coords.latitude,longitude:p.coords.longitude,accuracy:p.coords.accuracy,speed:p.coords.speed,time:p.timestamp}),e=>{note(e.message);if(e.code===1){navigator.geolocation.clearWatch(watch);recording(false)}},{enableHighAccuracy:true,maximumAge:0,timeout:20000})
 }catch(e){recording(false);throw e}
 }finally{$('record').disabled=false}
}
async function init(){
 if(client){session=(await client.auth.getSession()).data.session;if(session)account=session.user.id;else $('cloud').textContent='Connexion'}
 removedExamples=await db.get("removed-"+storeKey())||[]
 rows=await db.get(storeKey())||[]
 sample=!session&&!rows.length;render(true)
 let d=await db.get('pending-'+storeKey())
 if(d&&confirm('Un enregistrement a été interrompu. Enregistrer les points récupérés ?'))await finish(d)
 await sync();setInterval(sync,30000);window.addEventListener('online',sync);document.addEventListener('visibilitychange',()=>{if(active&&!native&&document.hidden)breakHere=true;else sync()})
}
init()
