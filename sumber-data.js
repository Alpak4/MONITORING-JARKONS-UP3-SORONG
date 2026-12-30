/* Keterangan "Sumber data" di bagian bawah setiap menu: menampilkan link spreadsheet asal data yang ditampilkan.
   Link = link "Publikasikan ke web" yang benar-benar dibaca modul data (lihat LIVE_URL/BASE di tiap file js).
   Bila link di modul diubah, ubah juga di daftar SRC di bawah. */
(function () {
  "use strict";
  var P = "https://docs.google.com/spreadsheets/d/e/";
  var K = {
    gangguan: "2PACX-1vRQuHnmXGnuvlKIlj3LsjesuN_Ihvfy3weMWVeg2ogYJJ-CQ62lf6MvUvautqLDU0DkxyTzytOwix0T",
    fgtm:     "2PACX-1vS3U0PZpBySh-ycTwgZQyH5nrTJHXBJW2jIJWyxzoEQNX3GT7HHZizm-7j2ZxP-yzTVrnuyf-WeEIbk",
    fdx:      "2PACX-1vQox8LABZOKmoHGTInV8l_YDceAJg1gPrHQumeFjFQOnUaJcJVnKS0ky7m8A-3sqXSFppMjdCCCljfE",
    wig:      "2PACX-1vR6SbB8P0JAjleEjSfuiYYJ8PCL7IZdVf37CF0BmVpWwhIoBE0sYrAWm9dr988hkMPgG1_W_VGTOcS0",
    ao:       "2PACX-1vRiWw9rjj1lP-4KIeb_t1z8Ol7JfJIRRogFkhBcrXzzt55fgR4gy0GMJSCLn4y0Xg",
    har:      "2PACX-1vS5tUFzCDx7tWCAFGU4V-WK05jqLzhf6mljZpEoW010H2BP_Jv4rzQVKN2kco_QsopIfEJ_O9Ihqewv",
    wp:       "2PACX-1vSj3GxboKjS6HO1P3DUMAQYKy8gE6rd0W9F14JX8IAtDedB8vVKxMWT1tQZsee6uRB4nzozqj5L1xOc",
    susut:    "2PACX-1vTBfJGgvJtOrp6P8U1I_UXpVn9wMz5a6u8KrVi0XAusl4rJibj3_LMq-5aIAVrtsjxWYQU6QJ3fCWJf"
  };
  function st(name){ return function(){ var o=window[name]; return o && o.source ? o.source : null; }; }
  // s = spreadsheet, t = tab, g = gid (null = tab pertama), u = dipakai untuk, f = status live/cadangan
  var D = {
    gangguan:  {s:"Data Gangguan JTM", k:"gangguan", t:"Data gangguan", g:"442041781", f:st("GangguanData")},
    row:       {s:"Monitoring FGTM", k:"fgtm", t:"ROW (realisasi rabas & tebang)", g:"737603112", f:st("Rabas")},
    aset:      {s:"Monitoring FGTM", k:"fgtm", t:"Aset (penyulang, panjang JTM, gardu)", g:"1191520837", f:st("AsetJaringan")},
    fdx:       {s:"Target 4DX / Lead Measure 2026", k:"fdx", t:"Tab pertama", g:null},
    wig:       {s:"Realisasi Harian WIG Keandalan", k:"wig", t:"SOR", g:"1313963891"},
    aoRekap:   {s:"Monitoring Pekerjaan AO 2026", k:"ao", t:"Rekap AO", g:"248142828", f:st("AO")},
    aoKontrak: {s:"Monitoring Pekerjaan AO 2026", k:"ao", t:"Detail Kontrak", g:"1960741060", f:st("AO")},
    aoStatus:  {s:"Monitoring Pekerjaan AO 2026", k:"ao", t:"Status Pekerjaan", g:"1356414429", f:st("AO")},
    harSkt:    {s:"Data Pemeliharaan", k:"har", t:"ULP Sorong Kota", g:"0"},
    harAim:    {s:"Data Pemeliharaan", k:"har", t:"ULP Aimas", g:"492717364"},
    harTem:    {s:"Data Pemeliharaan", k:"har", t:"ULP Teminabuan", g:"563582205"},
    harWai:    {s:"Data Pemeliharaan", k:"har", t:"ULP Waisai", g:"728289132"},
    wpTarget:  {s:"Workplan Pemeliharaan 2026", k:"wp", t:"Target tahunan", g:"0"},
    wpReal:    {s:"Workplan Pemeliharaan 2026", k:"wp", t:"Realisasi harian", g:"869651897"},
    ssTarget:  {s:"Workplan Susut 2026", k:"susut", t:"WP UIW Target 2026", g:"0"},
    petaWeb:   {s:"Peta Lokasi Petugas UP3 Sorong (Google Apps Script)", k:null, t:"Web App · lokasi petugas", url:"https://script.google.com/macros/s/AKfycbzUrvnUYknJY-17hWFcq4FMd5KaCAGZFDbZoZ8hHc77lkJzHpxbCsDCyDOll3bRcTDJaA/exec"},
    ssReal:    {s:"Workplan Susut 2026", k:"susut", t:"SOR (realisasi harian)", g:"1169472843"}
  };
  var VIEWS = {
    gangguan:     {src:["gangguan"]},
    fgtmppt:      {src:["gangguan","row"], note:"Slide ROW pada PPT memakai data menu ROW."},
    pemeliharaan: {src:["harSkt","harAim","harTem","harWai"]},
    row:          {src:["row","aset"]},
    ao:           {src:["aoRekap","aoKontrak","aoStatus"]},
    fdx:          {src:["fdx","wig"], note:"Target dari spreadsheet 4DX; realisasi WIG Keandalan dari sheet SOR. Realisasi lead measure 4DX diisi manual di menu ini."},
    workplan:     {src:["wpTarget","wpReal"]},
    susut:        {src:["ssTarget","ssReal","wpReal"], note:"Rekap susut dari Realisasi Workplan memakai tab Realisasi harian spreadsheet Workplan."},
    peta:         {src:["petaWeb"], note:"Data diminta dengan kode akses (perintah ambilLokasi). Link Berbagi Lokasi Google Maps tambahan dibuka langsung di Google Maps."},
    kondisi:      {src:[], note:"Tidak memakai spreadsheet: data diisi manual di menu ini dan tersimpan di browser perangkat yang dipakai (termasuk backup per jam)."}
  };
  function csv(d){ if(d.url) return d.url; return P+K[d.k]+"/pub?"+(d.g!=null?"gid="+d.g+"&single=true&":"")+"output=csv"; }
  function view(d){ if(d.url) return d.url; return P+K[d.k]+"/pubhtml"+(d.g!=null?"?gid="+d.g+"&single=true":""); }
  function esc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
  function css(){
    if(document.getElementById("src-foot-css")) return;
    var s=document.createElement("style"); s.id="src-foot-css";
    s.textContent=
      ".src-foot{margin:22px 0 8px;padding:12px 16px 14px;border:1px solid var(--line,#E3E9F0);border-left:4px solid #0067AC;border-radius:10px;background:#F7FAFD;font-size:12px;color:#41556B}"+
      ".src-foot__h{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:#0B3C6E;margin-bottom:8px}"+
      ".src-foot__h svg{width:14px;height:14px;flex:none}"+
      ".src-foot__row{display:grid;grid-template-columns:250px minmax(0,1fr) auto;gap:4px 12px;align-items:center;padding:6px 0;border-top:1px dashed #DCE5EF}"+
      ".src-foot__row:first-of-type{border-top:0}"+
      ".src-foot__name b{color:#0B3C6E;display:block}"+
      ".src-foot__name span{font-size:11px;color:#5B6573}"+
      ".src-foot__url{font:11px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#0B3C6E;background:#fff;border:1px solid #DCE5EF;border-radius:6px;padding:5px 8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}"+
      ".src-foot__act{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}"+
      ".src-foot__act a,.src-foot__act button{font:inherit;font-size:11px;font-weight:700;color:#0067AC;background:#EEF4FB;border:1px solid #C9DCF0;border-radius:6px;padding:4px 9px;cursor:pointer;text-decoration:none;white-space:nowrap}"+
      ".src-foot__act a:hover,.src-foot__act button:hover{background:#DDEBF8}"+
      ".src-foot__st{display:inline-block;font-size:10px;font-weight:800;border-radius:999px;padding:1px 7px;margin-left:6px;vertical-align:1px}"+
      ".src-foot__st--live{background:#E6F5EC;color:#0F7A3D}.src-foot__st--snapshot{background:#FFF4E5;color:#8A5300}"+
      ".src-foot__note{margin-top:8px;font-size:11.5px;color:#5B6573}"+
      "@media(max-width:760px){.src-foot__row{grid-template-columns:1fr}.src-foot__act{justify-content:flex-start}}";
    document.head.appendChild(s);
  }
  var ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/></svg>';
  function render(id){
    var cfg=VIEWS[id], v=document.getElementById("view-"+id); if(!cfg||!v) return;
    var host=v.querySelector("main")||v, box=host.querySelector(":scope > .src-foot");
    if(!box){ box=document.createElement("section"); box.className="src-foot"; box.setAttribute("aria-label","Sumber data"); host.appendChild(box); }
    var rows=cfg.src.map(function(key){ var d=D[key], u=csv(d), s=d.f?d.f():null;
      var badge=s==="live"?'<span class="src-foot__st src-foot__st--live" title="Data terbaru berhasil dibaca dari spreadsheet">● live</span>':(s==="snapshot"?'<span class="src-foot__st src-foot__st--snapshot" title="Spreadsheet belum/tidak terbaca; yang tampil data cadangan di dashboard">○ data cadangan</span>':"");
      return '<div class="src-foot__row"><div class="src-foot__name"><b>'+esc(d.s)+badge+'</b><span>Tab: '+esc(d.t)+(d.g!=null?" · gid "+d.g:"")+'</span></div>'+
        '<div class="src-foot__url" title="'+esc(u)+'">'+esc(u)+'</div>'+
        '<div class="src-foot__act">'+(d.url?'':'<a href="'+esc(view(d))+'" target="_blank" rel="noopener">Lihat data</a>')+'<a href="'+esc(u)+'" target="_blank" rel="noopener">'+(d.url?"Buka aplikasi":"Unduh CSV")+'</a><button type="button" data-copy="'+esc(u)+'">Salin link</button></div></div>'; }).join("");
    box.innerHTML='<div class="src-foot__h">'+ICON+'Sumber data menu ini</div>'+rows+(cfg.note?'<div class="src-foot__note">'+esc(cfg.note)+'</div>':"");
  }
  function renderAll(){ Object.keys(VIEWS).forEach(render); }
  function activeId(){ var v=document.querySelector('[id^="view-"].on'); return v?v.id.slice(5):null; }
  function init(){
    css(); renderAll();
    document.addEventListener("click", function(e){
      var b=e.target.closest&&e.target.closest(".src-foot [data-copy]");
      if(b){ var t=b.getAttribute("data-copy"), ok=function(){ b.textContent="✓ Tersalin"; setTimeout(function(){ b.textContent="Salin link"; },1800); };
        if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok,function(){ window.prompt("Salin link:",t); }); else window.prompt("Salin link:",t); return; }
      if(e.target.closest&&e.target.closest("[data-tab]")) setTimeout(function(){ var id=activeId(); if(id) render(id); }, 1500);
    });
    // perbarui status live/cadangan setelah data selesai dimuat
    [3000, 8000, 20000].forEach(function(ms){ setTimeout(renderAll, ms); });
    setInterval(function(){ var id=activeId(); if(id) render(id); }, 60000);
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", init); else init();
  window.SumberData = { render: render, renderAll: renderAll, sources: D, views: VIEWS };
})();
