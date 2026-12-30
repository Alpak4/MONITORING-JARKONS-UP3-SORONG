/* Menu "Peta Live Location" — pemantauan lokasi live petugas lapangan PLN UP3 Sorong.
   Sumber data: Web App Google Apps Script "Peta Lokasi Petugas" milik UP3 Sorong (WEB_APP di bawah).
   Petugas mendaftarkan HP lewat tautan pendaftaran dari Web App, lalu lokasinya dikirim berkala ke Web App.
   Dashboard memanggil doPost {aksi:"ambilLokasi", isi:[kodeAkses]} → {ok, petugas:[{id,nama,ulp,lat,lng,akurasi,baterai,waktu,kontak}],
   aktif, jeda (menit), sekarang, tautan}. Kode akses diminta di layar dan disimpan di browser (tidak ditulis di kode).
   Tambahan: link "Berbagi lokasi" Google Maps (dibuka di Google Maps; Google tidak membuka data koordinatnya). */
(function () {
  "use strict";
  var WEB_APP = "https://script.google.com/macros/s/AKfycbzUrvnUYknJY-17hWFcq4FMd5KaCAGZFDbZoZ8hHc77lkJzHpxbCsDCyDOll3bRcTDJaA/exec";
  var WEB_APP_UI = WEB_APP;   // halaman Peta Lokasi Petugas (untuk dibuka penuh)
  // Link Berbagi Lokasi Google Maps bawaan — HANYA tampil di situs GitHub Pages UP3 Sorong.
  var GITHUB_SITE = { host:"alpak4.github.io", path:"/monitoring-jarkons-up3-sorong" };
  var BUILTIN_LINKS = [
    { id:"gm-lokasi-live-1", nama:"Lokasi Live 1", ulp:"", jabatan:"Berbagi lokasi Google Maps", link:"https://maps.app.goo.gl/PFmM3XKsyHffR5z4A?g_st=aw" }
  ];
  var LEAFLET_CSS = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";
  var LEAFLET_JS  = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";
  var LS = { kode:"peta_kode_v1", cfg:"peta_cfg_v2", links:"peta_links_v1" };
  var ULPS = ["Sorong Kota","Aimas","Teminabuan","Waisai"];
  var UCLR = {"Sorong Kota":"#1C7293","Aimas":"#E8A33D","Teminabuan":"#C0392B","Waisai":"#16456F"};
  var ST = { aktif:"Aktif", jeda:"Tertunda", mati:"Tidak aktif" };
  var CENTER = [-0.95, 131.45], ZOOM = 8;
  var map, layer, inited = false, timer = null, busy = false, firstFit = true, sel = null, Q = "";
  var api = { petugas:[], aktif:30, jeda:120, offset:0, tautan:"", at:0 };

  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
  function lsGet(k, d){ try{ var v=JSON.parse(localStorage.getItem(k)); return v==null?d:v; }catch(e){ return d; } }
  function lsSet(k, v){ try{ v==null?localStorage.removeItem(k):localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
  function cfg(){ var c=lsGet(LS.cfg,{}); return { ulp:c.ulp||"all", st:c.st||"all", every:c.every||60 }; }
  function setCfg(p){ var c=lsGet(LS.cfg,{}); Object.keys(p).forEach(function(k){ c[k]=p[k]; }); lsSet(LS.cfg,c); }
  function kode(){ return lsGet(LS.kode,""); }
  function num(v){ return v===null||v===undefined||v===""||!isFinite(Number(v)) ? null : Number(v); }
  function slug(s){ return String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40); }
  function now(){ return Date.now()+api.offset; }
  function mins(t){ return t ? Math.max(0, Math.round((now()-t)/6e4)) : Infinity; }
  function ago(t){ var m=mins(t); return m===Infinity?"belum mengirim":m<1?"baru saja":m<60?m+" menit lalu":m<1440?Math.floor(m/60)+" jam lalu":Math.floor(m/1440)+" hari lalu"; }
  function jam(t){ return t ? new Date(t).toLocaleString("id-ID",{timeZone:"Asia/Jayapura", day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit"})+" WIT" : "—"; }
  function stOf(p){ var m=mins(p.kontak); return m<=api.aktif?"aktif":(m<=api.jeda?"jeda":"mati"); }
  function hasPos(p){ return p && isFinite(p.lat) && p.lat!==null && isFinite(p.lng) && p.lng!==null; }
  function initials(n){ var p=String(n||"?").trim().split(/\s+/); return ((p[0]||"?")[0]+(p[1]?p[1][0]:"")).toUpperCase(); }
  function gmPoint(p){ return "https://www.google.com/maps/search/?api=1&query="+p.lat+","+p.lng; }
  function gmRoute(p){ return "https://www.google.com/maps/dir/?api=1&destination="+p.lat+","+p.lng+"&travelmode=driving"; }
  function onGithub(){ try{ return location.hostname.toLowerCase()===GITHUB_SITE.host && location.pathname.toLowerCase().indexOf(GITHUB_SITE.path)===0; }catch(e){ return false; } }

  /* ---------- Leaflet ---------- */
  function loadLeaflet(){
    if(window.L) return Promise.resolve();
    return new Promise(function(res, rej){
      if(!document.querySelector("link[data-leaflet]")){ var l=document.createElement("link"); l.rel="stylesheet"; l.href=LEAFLET_CSS; l.setAttribute("data-leaflet","1"); document.head.appendChild(l); }
      var s=document.createElement("script"); s.src=LEAFLET_JS; s.onload=function(){ window.L?res():rej(new Error("Leaflet gagal dimuat")); }; s.onerror=function(){ rej(new Error("Peta dasar tidak dapat dimuat (periksa koneksi internet).")); }; document.head.appendChild(s);
    });
  }
  function initMap(){
    map=L.map("pt-map",{zoomControl:true}).setView(CENTER, ZOOM);
    var osm=L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19, attribution:"© OpenStreetMap"});
    var sat=L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",{maxZoom:19, attribution:"Citra © Esri"});
    osm.addTo(map); L.control.layers({"Peta jalan":osm, "Citra satelit":sat},null,{position:"topright"}).addTo(map);
    layer=L.layerGroup().addTo(map); L.control.scale({imperial:false}).addTo(map);
  }

  /* ---------- data Web App ---------- */
  async function call(aksi, isi){
    var r=await fetch(WEB_APP,{method:"POST", credentials:"omit", headers:{"Content-Type":"text/plain;charset=utf-8"}, body:JSON.stringify({aksi:aksi, isi:isi})});
    return r.json();
  }
  async function fetchData(){
    if(busy) return;
    if(!kode()){ showLogin(""); render(); return; }
    busy=true; $("pt-refresh").disabled=true; setStatus("load","Memuat lokasi petugas…");
    try{
      var r=await call("ambilLokasi",[kode()]);
      if(!r || !r.ok){
        if(r && r.tolak){ lsSet(LS.kode,null); showLogin(r.pesan||"Kode akses salah."); }
        throw new Error((r&&r.pesan)||"Respons tidak valid");
      }
      api.petugas=(r.petugas||[]).map(function(p){ return {id:String(p.id), nama:String(p.nama||"Tanpa nama"), ulp:String(p.ulp||""), lat:num(p.lat), lng:num(p.lng), akurasi:num(p.akurasi), baterai:num(p.baterai), waktu:num(p.waktu), kontak:num(p.kontak), src:"webapp"}; });
      api.aktif=num(r.aktif)||30; api.jeda=num(r.jeda)||120; api.offset=num(r.sekarang)?r.sekarang-Date.now():0; api.tautan=r.tautan||""; api.at=Date.now();
      hideLogin();
      setStatus("ok","Terhubung ke Peta Lokasi Petugas · "+api.petugas.length+" petugas terdaftar · diperbarui "+jam(now()));
    }catch(e){
      if(kode()) setStatus("err",/NetworkError|Failed to fetch|network/i.test(e.message||"")?"Jaringan terputus — data terakhir "+(api.at?ago(api.at):"belum ada")+".":"Gagal memuat: "+(e.message||e));
      else setStatus("off","");
    }
    busy=false; $("pt-refresh").disabled=false; render();
  }
  function setStatus(k, t){ var s=$("pt-status"); if(!s) return; s.className="pt-status pt-status--"+k; s.textContent=t; s.hidden=(k==="off"||!t); }
  function schedule(){ clearInterval(timer); timer=setInterval(function(){ if($("view-peta").classList.contains("on") && !document.hidden && kode()) fetchData(); }, cfg().every*1000); }
  function showLogin(msg){ $("pt-login").hidden=false; $("pt-login-msg").textContent=msg||""; setTimeout(function(){ var i=$("pt-kode"); if(i && document.activeElement!==i && $("view-peta").classList.contains("on")) i.focus(); },50); }
  function hideLogin(){ $("pt-login").hidden=true; }

  /* ---------- gabungan petugas ---------- */
  function people(){
    var list=api.petugas.slice(), ids={};
    list.forEach(function(p){ ids[slug(p.nama)]=p; });
    var links=(onGithub()?BUILTIN_LINKS:[]).concat(lsGet(LS.links,[]));
    links.forEach(function(o){ var m=ids[slug(o.nama)]; if(m){ m.link=o.link; return; }
      list.push({id:o.id||("gm-"+slug(o.nama)), nama:o.nama, ulp:o.ulp||"", jabatan:o.jabatan||"", link:o.link, lat:null, lng:null, kontak:null, src:"gmaps"}); });
    return list;
  }
  function visible(list){ var c=cfg(), q=Q.toLowerCase();
    return list.filter(function(p){
      if(c.ulp!=="all" && p.ulp!==c.ulp) return false;
      if(c.st!=="all" && (p.src!=="webapp" || stOf(p)!==c.st)) return false;
      if(q && (String(p.nama)+" "+String(p.jabatan||"")+" "+String(p.ulp)).toLowerCase().indexOf(q)<0) return false;
      return true; }); }

  /* ---------- render ---------- */
  var MK = {aktif:"live", jeda:"baru", mati:"lama"};
  function icon(p){ return L.divIcon({className:"pt-mk-wrap", iconSize:[34,34], iconAnchor:[17,17], popupAnchor:[0,-16],
    html:'<div class="pt-mk pt-mk--'+MK[stOf(p)]+'" style="--c:'+(UCLR[p.ulp]||"#51647A")+'"><span>'+esc(initials(p.nama))+'</span></div>'}); }
  function popup(p){ var s=stOf(p);
    return '<div class="pt-pop"><b>'+esc(p.nama)+'</b><div>'+esc(p.ulp?"ULP "+p.ulp:"")+' · <span class="pt-pop__s pt-pop__s--'+s+'">'+ST[s]+'</span></div>'+
      '<div class="pt-pop__t">Posisi: '+jam(p.waktu)+' ('+ago(p.waktu)+')</div>'+
      '<div class="pt-pop__m">Kontak terakhir '+ago(p.kontak)+(p.akurasi!=null?" · akurasi ± "+Math.round(p.akurasi)+" m":"")+(p.baterai!=null?" · baterai "+Math.round(p.baterai)+"%":"")+'</div>'+
      '<div class="pt-pop__a"><a href="'+gmPoint(p)+'" target="_blank" rel="noopener">Buka di Google Maps</a> · <a href="'+gmRoute(p)+'" target="_blank" rel="noopener">Rute ke lokasi</a>'+(p.link?' · <a href="'+esc(p.link)+'" target="_blank" rel="noopener">Live Google Maps</a>':'')+'</div></div>'; }
  function render(){
    if(!$("pt-list")) return;
    var all=people(), list=visible(all), pos=list.filter(hasPos), wa=all.filter(function(p){ return p.src==="webapp"; });
    var cnt={aktif:0,jeda:0,mati:0}; wa.forEach(function(p){ cnt[stOf(p)]++; });
    Array.prototype.forEach.call(document.querySelectorAll("#pt-st [data-s]"), function(b){ var k=b.dataset.s; b.querySelector("b").textContent=k==="all"?wa.length:cnt[k]; b.setAttribute("aria-pressed", String(cfg().st===k)); });
    $("pt-count").textContent=list.length+" dari "+all.length+" petugas";
    $("pt-hint").hidden = pos.length>0 || !kode();
    $("pt-fit").disabled = pos.length===0;
    if(map){
      layer.clearLayers();
      pos.forEach(function(p){
        if(p.akurasi && p.akurasi<3000) L.circle([p.lat,p.lng],{radius:p.akurasi, color:UCLR[p.ulp]||"#51647A", weight:1, opacity:.5, fillOpacity:.06, interactive:false}).addTo(layer);
        p._m=L.marker([p.lat,p.lng],{icon:icon(p), title:p.nama, riseOnHover:true, zIndexOffset:stOf(p)==="aktif"?500:0}).bindPopup(popup(p)).addTo(layer);
        p._m.on("click", function(){ select(p.id, false); }); });
      if(firstFit && pos.length){ firstFit=false; fitAll(pos); }
    }
    list.sort(function(a,b){ return (b.kontak||0)-(a.kontak||0) || String(a.nama).localeCompare(String(b.nama)); });
    $("pt-list").innerHTML=list.length ? list.map(function(p){ var col=UCLR[p.ulp]||"#51647A", wa=p.src==="webapp", s=wa?stOf(p):"";
      return '<li class="pt-card'+(sel===p.id?" on":"")+'" data-id="'+esc(p.id)+'">'+
        '<button type="button" class="pt-card__btn" data-act="sel" data-id="'+esc(p.id)+'"'+(hasPos(p)?'':' disabled')+' aria-label="Tampilkan '+esc(p.nama)+' di peta">'+
          '<span class="pt-av" style="--c:'+col+'" aria-hidden="true">'+esc(initials(p.nama))+(wa?'<i class="'+MK[s]+'"></i>':'')+'</span>'+
          '<span class="pt-card__n"><b>'+esc(p.nama)+'</b><small>'+esc(p.ulp?"ULP "+p.ulp:"ULP belum diisi")+(p.jabatan?" · "+esc(p.jabatan):"")+'</small>'+
          (wa?'<small class="pt-st pt-st--'+s+'">'+ST[s]+' · '+esc(ago(p.kontak))+(p.baterai!=null?' · 🔋 '+Math.round(p.baterai)+'%':'')+'</small>':'<small>Link berbagi lokasi Google Maps</small>')+'</span></button>'+
        '<span class="pt-card__a">'+(p.link?'<a class="pt-live" href="'+esc(p.link)+'" target="_blank" rel="noopener" aria-label="Pantau lokasi live '+esc(p.nama)+' di Google Maps">Pantau live ↗</a>':'')+
          (hasPos(p)?'<a class="pt-loc" href="'+gmRoute(p)+'" target="_blank" rel="noopener" aria-label="Rute ke lokasi '+esc(p.nama)+'">Rute ↗</a>':'')+'</span></li>'; }).join("")
      : '<li class="pt-empty">'+(!kode()?"Masukkan kode akses untuk menampilkan petugas.":(all.length?"Tidak ada petugas sesuai filter.":"Belum ada petugas terdaftar. Bagikan tautan pendaftaran melalui ⚙ Kelola."))+'</li>';
  }
  function fitAll(arr){ arr=arr||visible(people()).filter(hasPos); if(!map||!arr.length) return; map.fitBounds(L.latLngBounds(arr.map(function(p){ return [p.lat,p.lng]; })).pad(0.25),{maxZoom:15}); }
  function select(id, fly){ sel=id; var p=people().filter(function(x){ return x.id===id; })[0];
    if(p && hasPos(p) && map){ if(fly!==false) map.flyTo([p.lat,p.lng], Math.max(map.getZoom(),14),{duration:.6}); var m=layer.getLayers().filter(function(l){ return l.options && l.options.title===p.nama; })[0]; if(m) m.openPopup(); }
    Array.prototype.forEach.call(document.querySelectorAll("#pt-list .pt-card"), function(li){ li.classList.toggle("on", li.dataset.id===sel); }); }

  /* ---------- Kelola ---------- */
  function renderLinks(){
    var loc=lsGet(LS.links,[]), rows=(onGithub()?BUILTIN_LINKS:[]).map(function(p){ return {p:p,s:"bawaan"}; }).concat(loc.map(function(p,i){ return {p:p,s:"lokal",i:i}; }));
    $("pt-links").innerHTML=rows.length ? rows.map(function(r){ var p=r.p;
      return '<tr><td><b>'+esc(p.nama)+'</b>'+(p.jabatan?'<small>'+esc(p.jabatan)+'</small>':'')+'</td><td>'+esc(p.ulp?"ULP "+p.ulp:"—")+'</td><td class="pt-url" title="'+esc(p.link)+'">'+esc(p.link)+'</td>'+
        '<td><span class="pt-src pt-src--'+r.s+'">'+(r.s==="bawaan"?"Bawaan (situs GitHub)":"Browser ini")+'</span></td><td class="pt-act"><a href="'+esc(p.link)+'" target="_blank" rel="noopener" class="pt-btn-s">Buka</a>'+(r.s==="lokal"?'<button type="button" class="pt-x" data-act="dellink" data-i="'+r.i+'" aria-label="Hapus link '+esc(p.nama)+'">×</button>':'')+'</td></tr>'; }).join("")
      : '<tr><td colspan="5" class="pt-empty">Belum ada link.</td></tr>';
    $("pt-tautan").value=api.tautan||""; $("pt-tautan-copy").disabled=!api.tautan;
    $("pt-tautan-note").textContent=api.tautan?"":"Tautan muncul setelah dashboard terhubung dengan kode akses.";
  }
  function addLink(){
    var n=$("pt-l-nama").value.trim(), u=$("pt-l-ulp").value, j=$("pt-l-jab").value.trim(), l=$("pt-l-link").value.trim(), m=$("pt-l-msg");
    if(!n){ m.textContent="Isi nama petugas."; return; }
    if(!/^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?google\.[a-z.]+\/maps)\//i.test(l)){ m.textContent="Link harus link Google Maps (https://maps.app.goo.gl/…)."; return; }
    var a=lsGet(LS.links,[]); a.push({id:"gm-"+slug(n), nama:n, ulp:u, jabatan:j, link:l}); lsSet(LS.links,a);
    $("pt-l-nama").value=""; $("pt-l-jab").value=""; $("pt-l-link").value=""; m.textContent="Tersimpan di browser ini."; renderLinks(); render();
  }

  /* ---------- init ---------- */
  function fillSelect(el, withAll){ el.innerHTML=(withAll?'<option value="all">Semua ULP</option>':'<option value="">— pilih ULP —</option>')+ULPS.map(function(u){ return '<option value="'+u+'">ULP '+u+'</option>'; }).join(""); }
  async function init(){
    if(inited){ setTimeout(function(){ if(map) map.invalidateSize(); },60); fetchData(); return; }
    inited=true;
    var c=cfg();
    fillSelect($("pt-f-ulp"),true); fillSelect($("pt-l-ulp"),false);
    $("pt-f-ulp").value=c.ulp; $("pt-f-every").value=String(c.every);
    $("pt-webapp").href=WEB_APP_UI;
    $("pt-f-ulp").onchange=function(){ setCfg({ulp:this.value}); firstFit=true; render(); fitAll(); };
    $("pt-f-q").oninput=function(){ Q=this.value.trim(); render(); };
    $("pt-st").onclick=function(e){ var b=e.target.closest("[data-s]"); if(!b) return; setCfg({st:cfg().st===b.dataset.s?"all":b.dataset.s}); render(); fitAll(); };
    $("pt-refresh").onclick=fetchData;
    $("pt-fit").onclick=function(){ fitAll(); };
    $("pt-f-every").onchange=function(){ setCfg({every:+this.value}); schedule(); };
    $("pt-login-form").onsubmit=function(e){ e.preventDefault(); var k=$("pt-kode").value.trim(); if(!k) return; lsSet(LS.kode,k); $("pt-login-msg").textContent="Memeriksa…"; firstFit=true; fetchData(); };
    $("pt-logout").onclick=function(){ lsSet(LS.kode,null); api.petugas=[]; api.tautan=""; if(dlg.close) dlg.close(); setStatus("off",""); showLogin(""); render(); };
    var dlg=$("pt-dlg");
    $("pt-manage").onclick=function(){ renderLinks(); if(dlg.showModal) dlg.showModal(); else dlg.setAttribute("open",""); };
    $("pt-dlg-close").onclick=function(){ if(dlg.close) dlg.close(); else dlg.removeAttribute("open"); };
    dlg.addEventListener("click", function(e){ if(e.target===dlg && dlg.close) dlg.close(); });
    $("pt-l-add").onclick=addLink;
    $("pt-tautan-copy").onclick=function(){ var b=this, t=$("pt-tautan").value; (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){ b.textContent="✓ Tersalin"; setTimeout(function(){ b.textContent="Salin tautan"; },1800); }, function(){ $("pt-tautan").select(); }); };
    $("view-peta").addEventListener("click", function(e){ if(e.target.closest("a")) return; var b=e.target.closest("[data-act]"); if(!b) return;
      if(b.dataset.act==="sel") select(b.dataset.id, true);
      if(b.dataset.act==="dellink"){ var a=lsGet(LS.links,[]); a.splice(+b.dataset.i,1); lsSet(LS.links,a); renderLinks(); render(); } });
    try{ await loadLeaflet(); initMap(); }catch(e){ $("pt-map").insertAdjacentHTML("afterbegin",'<div class="pt-map-err">'+esc(e.message||e)+'</div>'); }
    render(); fetchData(); schedule();
  }
  window.PetaLive = { init:init, refresh:fetchData };
})();
