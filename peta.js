/* Menu "Peta Live Location" — pemantauan posisi petugas lapangan PLN UP3 Sorong.
   Dua sumber posisi:
   1) Lokasi live dari spreadsheet (Google Apps Script): petugas menekan "Mulai berbagi lokasi" di menu ini
      (HP/laptop, browser terbuka) → posisi GPS dikirim berkala ke Apps Script → tersimpan di sheet "Lokasi"
      → peta membaca posisi terakhir tiap petugas & jejak beberapa jam terakhir.
   2) Link "Berbagi lokasi" Google Maps tiap petugas (maps.app.goo.gl/…): dibuka langsung di Google Maps.
      Google tidak menyediakan API publik untuk membaca lokasi dari fitur Berbagi Lokasi, jadi titiknya
      tidak bisa ditarik otomatis ke peta ini — link-nya dikelola di sini agar satu klik membuka posisi live.
   Pengaturan koneksi (URL Web App & kunci akses) disimpan di browser. URL bawaan untuk semua pengguna
   dapat diisi di DEFAULT_URL di bawah. Kode Apps Script: tombol "Panduan pemasangan" atau file peta-apps-script.gs. */
(function () {
  "use strict";
  var DEFAULT_URL = "";               // isi URL Web App Apps Script (…/exec) agar otomatis untuk semua pengguna
  // Link Berbagi Lokasi Google Maps bawaan — HANYA tampil di situs GitHub Pages milik UP3 Sorong (tidak di pratinjau/alamat lain).
  var GITHUB_SITE = { host:"alpak4.github.io", path:"/monitoring-jarkons-up3-sorong" };
  var BUILTIN_LINKS = [
    { id:"lokasi-live-1", nama:"Lokasi Live 1", ulp:"", jabatan:"Berbagi lokasi Google Maps", link:"https://maps.app.goo.gl/PFmM3XKsyHffR5z4A?g_st=aw" }
  ];
  function onGithub(){ try{ return location.hostname.toLowerCase()===GITHUB_SITE.host && location.pathname.toLowerCase().indexOf(GITHUB_SITE.path)===0; }catch(e){ return false; } }
  function builtin(){ return onGithub() ? BUILTIN_LINKS : []; }
  var LEAFLET_CSS = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";
  var LEAFLET_JS  = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";
  var LS = { cfg:"peta_cfg_v1", links:"peta_links_v1", me:"peta_me_v1", queue:"peta_queue_v1" };
  var ULPS = ["Sorong Kota","Aimas","Teminabuan","Waisai"];
  var UCLR = {"Sorong Kota":"#1C7293","Aimas":"#E8A33D","Teminabuan":"#C0392B","Waisai":"#16456F"};
  var CENTER = [-0.95, 131.45], ZOOM = 8;   // wilayah UP3 Sorong (Sorong – Raja Ampat – Sorong Selatan)
  var map, layer, trackLayer, inited = false, timer = null, data = {petugas:[], latest:[], track:{}}, lastOk = null, sel = null, firstFit = true;
  var share = { watch:null, last:null, lastSent:0, wake:null, pos:null };

  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
  function lsGet(k, d){ try{ var v=JSON.parse(localStorage.getItem(k)); return v==null?d:v; }catch(e){ return d; } }
  function lsSet(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
  function cfg(){ var c=lsGet(LS.cfg,{}); return {url:(c.url||DEFAULT_URL||"").trim(), key:(c.key||"").trim(), every:c.every||30, hours:c.hours||6, onlyLive:!!c.onlyLive, ulp:c.ulp||"all"}; }
  function setCfg(p){ var c=lsGet(LS.cfg,{}); Object.keys(p).forEach(function(k){ c[k]=p[k]; }); lsSet(LS.cfg,c); }
  function slug(s){ return String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40); }
  function ago(t){ if(!t) return "—"; var s=Math.max(0,(Date.now()-t)/1000); if(s<60) return Math.round(s)+" dtk lalu"; if(s<3600) return Math.round(s/60)+" mnt lalu"; if(s<86400) return Math.round(s/3600)+" jam lalu"; return Math.round(s/86400)+" hari lalu"; }
  function hm(t){ return t?new Date(t).toLocaleString("id-ID",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"}):"—"; }
  function stOf(t){ var m=t?(Date.now()-t)/60000:1e9; return m<=5?"live":(m<=30?"baru":"lama"); }
  var ST_LBL={live:"Live (≤ 5 mnt)", baru:"≤ 30 mnt", lama:"> 30 mnt"};
  function initials(n){ var p=String(n||"?").trim().split(/\s+/); return ((p[0]||"?")[0]+(p[1]?p[1][0]:"")).toUpperCase(); }
  function gmapsPoint(lat,lng){ return "https://www.google.com/maps/search/?api=1&query="+lat+","+lng; }

  /* ---------- Leaflet (dimuat saat menu dibuka) ---------- */
  function loadLeaflet(){
    if(window.L) return Promise.resolve();
    return new Promise(function(res, rej){
      if(!document.querySelector('link[data-leaflet]')){ var l=document.createElement("link"); l.rel="stylesheet"; l.href=LEAFLET_CSS; l.setAttribute("data-leaflet","1"); document.head.appendChild(l); }
      var s=document.createElement("script"); s.src=LEAFLET_JS; s.onload=function(){ window.L?res():rej(new Error("Leaflet gagal dimuat")); }; s.onerror=function(){ rej(new Error("Peta dasar tidak dapat dimuat (periksa koneksi internet).")); }; document.head.appendChild(s);
    });
  }
  function initMap(){
    map=L.map("pt-map",{zoomControl:true, attributionControl:true}).setView(CENTER, ZOOM);
    var osm=L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19, attribution:"© OpenStreetMap"});
    var sat=L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",{maxZoom:19, attribution:"Citra © Esri"});
    osm.addTo(map); L.control.layers({"Peta jalan":osm, "Citra satelit":sat},null,{position:"topright"}).addTo(map);
    layer=L.layerGroup().addTo(map); trackLayer=L.layerGroup().addTo(map);
    L.control.scale({imperial:false}).addTo(map);
  }

  /* ---------- data dari Apps Script ---------- */
  async function fetchData(){
    var c=cfg();
    if(!c.url){ setStatus("off",""); render(); return; }
    setStatus("load","Memuat posisi…");
    try{
      var u=c.url+(c.url.indexOf("?")>=0?"&":"?")+"key="+encodeURIComponent(c.key)+"&hours="+c.hours+"&_="+Date.now();
      var r=await fetch(u,{method:"GET", redirect:"follow"}); var j=await r.json();
      if(!j || j.ok===false) throw new Error(j&&j.error?j.error:"Respons tidak valid");
      data={petugas:j.petugas||[], latest:(j.latest||[]).map(function(p){ p.t=+new Date(p.t); return p; }), track:j.track||{}};
      lastOk=Date.now(); setStatus("ok","Terhubung · "+data.latest.length+" petugas mengirim lokasi dalam "+c.hours+" jam terakhir · diperbarui "+new Date().toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit",second:"2-digit"}));
    }catch(e){ setStatus("err","Gagal memuat posisi: "+(e.message||e)+(lastOk?" · data terakhir "+ago(lastOk):"")); }
    render();
  }
  function setStatus(k, t){ var s=$("pt-status"); if(!s) return; s.className="pt-status pt-status--"+k; s.textContent=t; s.hidden=(k==="off"); }
  function schedule(){ clearInterval(timer); timer=setInterval(function(){ if($("view-peta").classList.contains("on")) fetchData(); }, cfg().every*1000); }

  /* ---------- gabungan daftar petugas (sheet Petugas + daftar lokal) ---------- */
  function people(){
    var by={}, add=function(o, src){ var id=o.id||slug(o.nama); if(!id) return; var p=by[id]||(by[id]={id:id}); ["nama","ulp","link","jabatan"].forEach(function(k){ if(o[k] && !p[k]) p[k]=o[k]; }); p.src=p.src?p.src+"+"+src:src; };
    builtin().forEach(function(o){ add(o,"bawaan"); }); data.petugas.forEach(function(o){ add(o,"sheet"); }); lsGet(LS.links,[]).forEach(function(o){ add(o,"lokal"); });
    data.latest.forEach(function(o){ var id=o.id||slug(o.nama), p=by[id]||(by[id]={id:id,nama:o.nama,ulp:o.ulp}); p.pos=o; if(!p.nama) p.nama=o.nama; if(!p.ulp) p.ulp=o.ulp; });
    return Object.keys(by).map(function(k){ return by[k]; });
  }
  var Q="";
  function visible(list){ var c=cfg(), q=Q.toLowerCase(); return list.filter(function(p){ if(c.ulp!=="all" && p.ulp!==c.ulp) return false; if(q && (String(p.nama||"")+" "+String(p.jabatan||"")+" "+String(p.ulp||"")).toLowerCase().indexOf(q)<0) return false; return true; }); }

  /* ---------- render ---------- */
  function icon(p){ var st=stOf(p.pos.t), col=UCLR[p.ulp]||"#073B6B";
    return L.divIcon({className:"pt-mk-wrap", iconSize:[34,34], iconAnchor:[17,17], popupAnchor:[0,-16],
      html:'<div class="pt-mk pt-mk--'+st+'" style="--c:'+col+'"><span>'+esc(initials(p.nama))+'</span></div>'}); }
  function popup(p){ var q=p.pos;
    return '<div class="pt-pop"><b>'+esc(p.nama||p.id)+'</b><div>'+esc(p.ulp?"ULP "+p.ulp:"")+(p.jabatan?" · "+esc(p.jabatan):"")+'</div>'+
      '<div class="pt-pop__t">'+hm(q.t)+' · '+ago(q.t)+'</div>'+
      '<div class="pt-pop__m">'+(q.acc!=null&&q.acc!==""?"Akurasi ± "+Math.round(q.acc)+" m · ":"")+(q.spd?Math.round(q.spd)+" km/jam · ":"")+(q.bat!=null&&q.bat!==""?"Baterai "+q.bat+"%":"")+'</div>'+
      (q.ket?'<div class="pt-pop__k">'+esc(q.ket)+'</div>':'')+
      '<div class="pt-pop__a"><a href="'+gmapsPoint(q.lat,q.lng)+'" target="_blank" rel="noopener">Titik di Google Maps</a>'+(p.link?' · <a href="'+esc(p.link)+'" target="_blank" rel="noopener">Live Google Maps</a>':'')+'</div></div>'; }
  function render(){
    if(!$("pt-list")) return;
    var all=people(), list=visible(all), withPos=list.filter(function(p){ return p.pos && isFinite(p.pos.lat) && isFinite(p.pos.lng); });
    $("pt-count").textContent=list.length+" petugas"+(list.length!==all.length?" dari "+all.length:"");
    $("pt-hint").hidden = withPos.length>0;
    $("pt-fit").disabled = withPos.length===0; $("pt-fit").title = withPos.length?"Tampilkan semua titik GPS":"Belum ada titik GPS di peta";
    if(map){
      layer.clearLayers();
      withPos.forEach(function(p){ var q=p.pos;
        if(q.acc && q.acc<2000) L.circle([q.lat,q.lng],{radius:q.acc, color:UCLR[p.ulp]||"#073B6B", weight:1, opacity:.5, fillOpacity:.06, interactive:false}).addTo(layer);
        var m=L.marker([q.lat,q.lng],{icon:icon(p), title:p.nama||p.id, riseOnHover:true}).bindPopup(popup(p)).addTo(layer);
        m.on("click", function(){ select(p.id, false); }); p._m=m; });
      if(firstFit && withPos.length){ firstFit=false; fitAll(withPos); }
      drawTrack();
    }
    list.sort(function(a,b){ return (b.pos?b.pos.t:0)-(a.pos?a.pos.t:0) || String(a.nama).localeCompare(String(b.nama)); });
    $("pt-list").innerHTML=list.length ? list.map(function(p){ var q=p.pos, st=q?stOf(q.t):"", col=UCLR[p.ulp]||"#073B6B";
      return '<li class="pt-card'+(sel===p.id?" on":"")+'" data-id="'+esc(p.id)+'">'+
        '<span class="pt-av" style="--c:'+col+'" aria-hidden="true">'+esc(initials(p.nama||p.id))+(q?'<i class="'+st+'"></i>':'')+'</span>'+
        '<span class="pt-card__n"><b>'+esc(p.nama||p.id)+'</b><small>'+esc(p.ulp?"ULP "+p.ulp:"ULP belum diisi")+(p.jabatan?" · "+esc(p.jabatan):"")+'</small>'+
          (q?'<small class="pt-gps">Titik GPS di peta · '+esc(ago(q.t))+'</small>':'')+'</span>'+
        '<span class="pt-card__a">'+(p.link?'<a class="pt-live" href="'+esc(p.link)+'" target="_blank" rel="noopener" aria-label="Pantau lokasi live '+esc(p.nama||"")+' di Google Maps">Pantau live ↗</a>':'')+
          (q?'<button type="button" class="pt-loc" data-act="sel" data-id="'+esc(p.id)+'">Lihat di peta</button>':'')+'</span></li>'; }).join("")
      : '<li class="pt-empty">'+(all.length?"Tidak ada petugas sesuai filter.":"Belum ada petugas. Tambahkan link berbagi lokasi Google Maps petugas melalui tombol ⚙ Kelola.")+'</li>';
    renderLinks();
  }
  function fitAll(arr){ arr=arr||visible(people()).filter(function(p){ return p.pos; }); if(!map||!arr.length) return;
    var b=L.latLngBounds(arr.map(function(p){ return [p.pos.lat,p.pos.lng]; })); map.fitBounds(b.pad(0.25),{maxZoom:15}); }
  function select(id, fly){ sel=(sel===id && fly!==false)?null:id; var p=people().filter(function(x){ return x.id===id; })[0];
    if(sel && p && p.pos && map){ if(fly!==false) map.flyTo([p.pos.lat,p.pos.lng], Math.max(map.getZoom(),15),{duration:.6}); if(p._m) p._m.openPopup(); }
    drawTrack(); Array.prototype.forEach.call(document.querySelectorAll("#pt-list .pt-card"), function(li){ li.classList.toggle("on", li.dataset.id===sel); }); }
  function drawTrack(){ if(!trackLayer) return; trackLayer.clearLayers(); if(!sel) { $("pt-track").textContent=""; return; }
    var tr=(data.track[sel]||[]).filter(function(x){ return isFinite(x[1]) && isFinite(x[2]); }), p=people().filter(function(x){ return x.id===sel; })[0];
    if(tr.length>1){ var col=(p&&UCLR[p.ulp])||"#073B6B"; L.polyline(tr.map(function(x){ return [x[1],x[2]]; }),{color:col, weight:4, opacity:.75, dashArray:"6 6"}).addTo(trackLayer);
      L.circleMarker([tr[0][1],tr[0][2]],{radius:5, color:col, fillColor:"#fff", fillOpacity:1, weight:2}).bindTooltip("Awal "+hm(+new Date(tr[0][0]))).addTo(trackLayer); }
    $("pt-track").textContent = sel ? (p?(p.nama||p.id):sel)+": jejak "+tr.length+" titik dalam "+cfg().hours+" jam terakhir" : ""; }

  /* ---------- daftar link Berbagi Lokasi Google Maps ---------- */
  function renderLinks(){
    var loc=lsGet(LS.links,[]), sheet=data.petugas.filter(function(p){ return p.link; });
    var rows=builtin().map(function(p){ return {p:p, s:"bawaan"}; }).concat(sheet.map(function(p){ return {p:p, s:"sheet"}; })).concat(loc.map(function(p,i){ return {p:p, s:"lokal", i:i}; }));
    $("pt-links").innerHTML=rows.length ? rows.map(function(r){ var p=r.p;
      return '<tr><td><b>'+esc(p.nama)+'</b>'+(p.jabatan?'<small>'+esc(p.jabatan)+'</small>':'')+'</td><td>'+esc(p.ulp?"ULP "+p.ulp:"—")+'</td><td class="pt-url" title="'+esc(p.link)+'">'+esc(p.link)+'</td>'+
        '<td><span class="pt-src pt-src--'+r.s+'">'+(r.s==="bawaan"?"Bawaan (situs GitHub)":(r.s==="sheet"?"Spreadsheet":"Browser ini"))+'</span></td><td class="pt-act"><a href="'+esc(p.link)+'" target="_blank" rel="noopener" class="pt-btn-s">Buka live</a>'+(r.s==="lokal"?'<button type="button" class="pt-x" data-act="dellink" data-i="'+r.i+'" aria-label="Hapus link '+esc(p.nama)+'">×</button>':'')+'</td></tr>'; }).join("")
      : '<tr><td colspan="5" class="pt-empty">Belum ada link. Tambahkan di bawah, atau isi kolom Link pada sheet "Petugas" di spreadsheet lokasi.</td></tr>';
  }
  function addLink(){
    var n=$("pt-l-nama").value.trim(), u=$("pt-l-ulp").value, j=$("pt-l-jab").value.trim(), l=$("pt-l-link").value.trim(), m=$("pt-l-msg");
    if(!n){ m.textContent="Isi nama petugas."; return; }
    if(!/^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?google\.[a-z.]+\/maps)\//i.test(l)){ m.textContent="Link harus link Google Maps (mis. https://maps.app.goo.gl/…)."; return; }
    var a=lsGet(LS.links,[]); a.push({id:slug(n), nama:n, ulp:u, jabatan:j, link:l}); lsSet(LS.links,a);
    $("pt-l-nama").value=""; $("pt-l-jab").value=""; $("pt-l-link").value=""; m.textContent="Tersimpan di browser ini."; render();
  }

  /* ---------- kirim lokasi saya (petugas lapangan) ---------- */
  function meCfg(){ return lsGet(LS.me,{nama:"", ulp:"", jabatan:"", every:60}); }
  function shareUI(on){ $("pt-share").textContent=on?"■ Berhenti berbagi":"▶ Mulai berbagi lokasi"; $("pt-share").classList.toggle("on",on); $("pt-me").classList.toggle("sharing",on); }
  function meMsg(t, err){ var m=$("pt-me-msg"); m.textContent=t; m.className="pt-me-msg"+(err?" err":""); }
  async function battery(){ try{ if(navigator.getBattery){ var b=await navigator.getBattery(); return Math.round(b.level*100); } }catch(e){} return ""; }
  async function post(pt){
    var c=cfg(); if(!c.url) throw new Error("URL Web App belum diisi di Pengaturan");
    var body=JSON.stringify(Object.assign({key:c.key}, pt));
    try{ var r=await fetch(c.url,{method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body:body, redirect:"follow"}); var j=await r.json().catch(function(){ return {ok:true}; }); if(j && j.ok===false) throw new Error(j.error||"ditolak"); }
    catch(e){ if(/ditolak|kunci/i.test(e.message)) throw e; await fetch(c.url,{method:"POST", mode:"no-cors", headers:{"Content-Type":"text/plain;charset=utf-8"}, body:body}); }
  }
  async function flush(){ var q=lsGet(LS.queue,[]); while(q.length){ try{ await post(q[0]); q.shift(); lsSet(LS.queue,q); }catch(e){ break; } } return q.length; }
  async function sendPos(pos, force){
    var me=meCfg(), now=Date.now(), c=pos.coords, prev=share.last;
    var moved=prev?L_dist(prev.lat,prev.lng,c.latitude,c.longitude):1e9;
    if(!force && now-share.lastSent < me.every*1000 && moved<50) return;
    share.lastSent=now;
    var pt={id:slug(me.nama), nama:me.nama, ulp:me.ulp, jabatan:me.jabatan, lat:+c.latitude.toFixed(6), lng:+c.longitude.toFixed(6), acc:Math.round(c.accuracy||0), spd:c.speed!=null?Math.round(c.speed*3.6):"", bat:await battery(), t:new Date(now).toISOString(), ket:$("pt-me-ket").value.trim()};
    share.last={lat:pt.lat,lng:pt.lng};
    var q=lsGet(LS.queue,[]); q.push(pt); if(q.length>300) q=q.slice(-300); lsSet(LS.queue,q);
    try{ var left=await flush(); meMsg("Terkirim "+new Date(now).toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit",second:"2-digit"})+" · akurasi ± "+pt.acc+" m"+(left?" · "+left+" titik menunggu sinyal":""));
      if($("view-peta").classList.contains("on")) setTimeout(fetchData, 1500); }
    catch(e){ meMsg("Belum terkirim ("+(e.message||e)+") — "+lsGet(LS.queue,[]).length+" titik disimpan, dikirim ulang otomatis.", true); }
  }
  function L_dist(a,b,c,d){ var R=6371000, r=Math.PI/180, x=(d-b)*r*Math.cos((a+c)/2*r), y=(c-a)*r; return Math.sqrt(x*x+y*y)*R; }
  async function startShare(){
    var me={nama:$("pt-me-nama").value.trim(), ulp:$("pt-me-ulp").value, jabatan:$("pt-me-jab").value.trim(), every:+$("pt-me-every").value||60};
    if(!me.nama){ meMsg("Isi nama Anda dahulu.", true); $("pt-me-nama").focus(); return; }
    if(!cfg().url){ meMsg("Spreadsheet lokasi belum terhubung — minta admin mengisi URL Web App di Pengaturan.", true); return; }
    if(!navigator.geolocation){ meMsg("Perangkat/browser ini tidak mendukung GPS.", true); return; }
    lsSet(LS.me, me); shareUI(true); meMsg("Meminta izin lokasi…");
    share.watch=navigator.geolocation.watchPosition(function(pos){ share.pos=pos; sendPos(pos, !share.lastSent); },
      function(err){ meMsg(err.code===1?"Izin lokasi ditolak. Aktifkan izin lokasi untuk situs ini di pengaturan browser.":"GPS belum mendapat posisi ("+err.message+").", true); if(err.code===1) stopShare(); },
      {enableHighAccuracy:true, maximumAge:15000, timeout:30000});
    share.tick=setInterval(function(){ if(share.pos) sendPos(share.pos, false); }, 15000);
    try{ if(navigator.wakeLock) share.wake=await navigator.wakeLock.request("screen"); }catch(e){}
  }
  function stopShare(){ if(share.watch!=null) navigator.geolocation.clearWatch(share.watch); share.watch=null; clearInterval(share.tick); share.lastSent=0; share.last=null;
    try{ if(share.wake) share.wake.release(); }catch(e){} share.wake=null; shareUI(false); meMsg("Berbagi lokasi dihentikan."); }

  /* ---------- panduan Apps Script ---------- */
  var GS = [
"/** Penerima & penyaji lokasi petugas — dashboard PLN UP3 Sorong (menu Peta Live Location).",
" *  Pasang: buka spreadsheet baru > Ekstensi > Apps Script > tempel kode ini > ganti KUNCI >",
" *  Terapkan > Deployment baru > Jenis: Aplikasi web > Jalankan sebagai: Saya >",
" *  Yang memiliki akses: Siapa saja > Terapkan > salin URL (…/exec) ke Pengaturan menu Peta. */",
"const KUNCI = 'GANTI-DENGAN-KUNCI-RAHASIA';   // kunci yang sama diisi di Pengaturan menu Peta",
"const SHEET_LOK = 'Lokasi', SHEET_PTG = 'Petugas', MAX_BARIS = 6000;",
"",
"function sheet_(name, header) {",
"  const ss = SpreadsheetApp.getActive();",
"  let sh = ss.getSheetByName(name);",
"  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(header); sh.setFrozenRows(1); }",
"  return sh;",
"}",
"function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }",
"",
"function doPost(e) {",
"  try {",
"    const d = JSON.parse(e.postData.contents);",
"    if (d.key !== KUNCI) return out_({ ok: false, error: 'Kunci akses salah' });",
"    const lat = Number(d.lat), lng = Number(d.lng);",
"    if (!isFinite(lat) || !isFinite(lng)) return out_({ ok: false, error: 'Koordinat tidak valid' });",
"    const sh = sheet_(SHEET_LOK, ['Waktu', 'ID', 'Nama', 'ULP', 'Jabatan', 'Lat', 'Lng', 'Akurasi (m)', 'Kecepatan (km/jam)', 'Baterai (%)', 'Catatan']);",
"    const lock = LockService.getScriptLock(); lock.waitLock(10000);",
"    sh.appendRow([d.t ? new Date(d.t) : new Date(), String(d.id || ''), String(d.nama || ''), String(d.ulp || ''), String(d.jabatan || ''),",
"                  lat, lng, d.acc || '', d.spd === '' ? '' : d.spd, d.bat === '' ? '' : d.bat, String(d.ket || '').slice(0, 200)]);",
"    lock.releaseLock();",
"    return out_({ ok: true });",
"  } catch (err) { return out_({ ok: false, error: String(err) }); }",
"}",
"",
"function doGet(e) {",
"  const p = e.parameter || {};",
"  if (p.key !== KUNCI) return out_({ ok: false, error: 'Kunci akses salah' });",
"  const hours = Math.min(Math.max(Number(p.hours) || 6, 1), 72), since = Date.now() - hours * 3600e3;",
"  const sh = sheet_(SHEET_LOK, ['Waktu', 'ID', 'Nama', 'ULP', 'Jabatan', 'Lat', 'Lng', 'Akurasi (m)', 'Kecepatan (km/jam)', 'Baterai (%)', 'Catatan']);",
"  const n = sh.getLastRow() - 1, latest = {}, track = {};",
"  if (n > 0) {",
"    const start = Math.max(2, sh.getLastRow() - MAX_BARIS + 1);",
"    sh.getRange(start, 1, sh.getLastRow() - start + 1, 11).getValues().forEach(function (r) {",
"      const t = r[0] instanceof Date ? r[0].getTime() : new Date(r[0]).getTime();",
"      if (!t || t < since || !r[1]) return;",
"      const id = String(r[1]);",
"      (track[id] = track[id] || []).push([new Date(t).toISOString(), r[5], r[6]]);",
"      if (!latest[id] || latest[id].tm <= t) latest[id] = { tm: t, id: id, nama: r[2], ulp: r[3], jabatan: r[4], lat: r[5], lng: r[6], acc: r[7], spd: r[8], bat: r[9], ket: r[10] };",
"    });",
"  }",
"  const ptg = sheet_(SHEET_PTG, ['ID', 'Nama', 'ULP', 'Jabatan', 'Link Berbagi Lokasi Google Maps']);",
"  const petugas = ptg.getLastRow() > 1 ? ptg.getRange(2, 1, ptg.getLastRow() - 1, 5).getValues()",
"    .filter(function (r) { return r[1]; })",
"    .map(function (r) { return { id: String(r[0] || ''), nama: r[1], ulp: r[2], jabatan: r[3], link: r[4] }; }) : [];",
"  return out_({ ok: true, now: new Date().toISOString(), hours: hours, petugas: petugas,",
"    latest: Object.keys(latest).map(function (k) { const o = latest[k]; o.t = new Date(o.tm).toISOString(); delete o.tm; return o; }), track: track });",
"}",
"",
"/** Opsional: pasang pemicu harian (Pemicu > Tambah > hapusLama_ > Berbasis waktu > Harian) agar sheet tetap ringan. */",
"function hapusLama_() {",
"  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_LOK); if (!sh || sh.getLastRow() < 2) return;",
"  const batas = Date.now() - 30 * 864e5, v = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();",
"  let k = 0; while (k < v.length && new Date(v[k][0]).getTime() < batas) k++;",
"  if (k) sh.deleteRows(2, k);",
"}"].join("\n");

  /* ---------- init ---------- */
  function fillSelect(el, withAll){ el.innerHTML=(withAll?'<option value="all">Semua ULP</option>':'<option value="">— pilih ULP —</option>')+ULPS.map(function(u){ return '<option value="'+u+'">ULP '+u+'</option>'; }).join(""); }
  async function init(){
    if(inited){ setTimeout(function(){ if(map) map.invalidateSize(); },60); fetchData(); return; }
    inited=true;
    var c=cfg(), me=meCfg();
    fillSelect($("pt-f-ulp"),true); fillSelect($("pt-me-ulp"),false); fillSelect($("pt-l-ulp"),false);
    $("pt-f-ulp").value=c.ulp; $("pt-f-every").value=String(c.every); $("pt-f-hours").value=String(c.hours);
    $("pt-c-url").value=lsGet(LS.cfg,{}).url||""; $("pt-c-url").placeholder=DEFAULT_URL||"https://script.google.com/macros/s/…/exec"; $("pt-c-key").value=c.key;
    $("pt-me-nama").value=me.nama||""; $("pt-me-ulp").value=me.ulp||""; $("pt-me-jab").value=me.jabatan||""; $("pt-me-every").value=String(me.every||60);
    $("pt-gs").value=GS;
    $("pt-f-ulp").onchange=function(){ setCfg({ulp:this.value}); firstFit=true; render(); };
    $("pt-f-q").oninput=function(){ Q=this.value.trim(); render(); };
    var dlg=$("pt-dlg");
    $("pt-manage").onclick=function(){ renderLinks(); if(dlg.showModal) dlg.showModal(); else dlg.setAttribute("open",""); };
    $("pt-dlg-close").onclick=function(){ if(dlg.close) dlg.close(); else dlg.removeAttribute("open"); };
    dlg.addEventListener("click", function(e){ if(e.target===dlg && dlg.close) dlg.close(); });
    $("pt-f-every").onchange=function(){ setCfg({every:+this.value}); schedule(); };
    $("pt-f-hours").onchange=function(){ setCfg({hours:+this.value}); fetchData(); };
    $("pt-refresh").onclick=fetchData;
    $("pt-fit").onclick=function(){ fitAll(); };
    $("pt-c-save").onclick=function(){ setCfg({url:$("pt-c-url").value.trim(), key:$("pt-c-key").value.trim()}); $("pt-c-msg").textContent="Tersimpan di browser ini."; firstFit=true; fetchData(); schedule(); };
    $("pt-share").onclick=function(){ share.watch!=null?stopShare():startShare(); };
    $("pt-l-add").onclick=addLink;
    $("pt-gs-copy").onclick=function(){ var b=this; (navigator.clipboard?navigator.clipboard.writeText(GS):Promise.reject()).then(function(){ b.textContent="✓ Tersalin"; setTimeout(function(){ b.textContent="Salin kode"; },1800); }, function(){ $("pt-gs").select(); }); };
    $("pt-gs-dl").onclick=function(){ var a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([GS],{type:"text/plain"})); a.download="peta-apps-script.gs"; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },1000); };
    $("view-peta").addEventListener("click", function(e){ if(e.target.closest("a.pt-live")) return; var b=e.target.closest("[data-act]"); if(!b) return;
      if(b.dataset.act==="sel") select(b.dataset.id, true);
      if(b.dataset.act==="dellink"){ var a=lsGet(LS.links,[]); a.splice(+b.dataset.i,1); lsSet(LS.links,a); render(); } });
    try{ await loadLeaflet(); initMap(); }catch(e){ $("pt-map").innerHTML='<div class="pt-map-err">'+esc(e.message||e)+'</div>'; }
    fetchData(); schedule();
    if(lsGet(LS.queue,[]).length && cfg().url) flush();
  }
  window.PetaLive = { init:init, refresh:fetchData, appsScript:GS };
})();
