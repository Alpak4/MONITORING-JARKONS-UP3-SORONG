/** Penerima & penyaji lokasi petugas — dashboard PLN UP3 Sorong (menu Peta Live Location).
 *  Pasang: buka spreadsheet baru > Ekstensi > Apps Script > tempel kode ini > ganti KUNCI >
 *  Terapkan > Deployment baru > Jenis: Aplikasi web > Jalankan sebagai: Saya >
 *  Yang memiliki akses: Siapa saja > Terapkan > salin URL (…/exec) ke Pengaturan menu Peta. */
const KUNCI = 'GANTI-DENGAN-KUNCI-RAHASIA';   // kunci yang sama diisi di Pengaturan menu Peta
const SHEET_LOK = 'Lokasi', SHEET_PTG = 'Petugas', MAX_BARIS = 6000;

function sheet_(name, header) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(header); sh.setFrozenRows(1); }
  return sh;
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.key !== KUNCI) return out_({ ok: false, error: 'Kunci akses salah' });
    const lat = Number(d.lat), lng = Number(d.lng);
    if (!isFinite(lat) || !isFinite(lng)) return out_({ ok: false, error: 'Koordinat tidak valid' });
    const sh = sheet_(SHEET_LOK, ['Waktu', 'ID', 'Nama', 'ULP', 'Jabatan', 'Lat', 'Lng', 'Akurasi (m)', 'Kecepatan (km/jam)', 'Baterai (%)', 'Catatan']);
    const lock = LockService.getScriptLock(); lock.waitLock(10000);
    sh.appendRow([d.t ? new Date(d.t) : new Date(), String(d.id || ''), String(d.nama || ''), String(d.ulp || ''), String(d.jabatan || ''),
                  lat, lng, d.acc || '', d.spd === '' ? '' : d.spd, d.bat === '' ? '' : d.bat, String(d.ket || '').slice(0, 200)]);
    lock.releaseLock();
    return out_({ ok: true });
  } catch (err) { return out_({ ok: false, error: String(err) }); }
}

function doGet(e) {
  const p = e.parameter || {};
  if (p.key !== KUNCI) return out_({ ok: false, error: 'Kunci akses salah' });
  const hours = Math.min(Math.max(Number(p.hours) || 6, 1), 72), since = Date.now() - hours * 3600e3;
  const sh = sheet_(SHEET_LOK, ['Waktu', 'ID', 'Nama', 'ULP', 'Jabatan', 'Lat', 'Lng', 'Akurasi (m)', 'Kecepatan (km/jam)', 'Baterai (%)', 'Catatan']);
  const n = sh.getLastRow() - 1, latest = {}, track = {};
  if (n > 0) {
    const start = Math.max(2, sh.getLastRow() - MAX_BARIS + 1);
    sh.getRange(start, 1, sh.getLastRow() - start + 1, 11).getValues().forEach(function (r) {
      const t = r[0] instanceof Date ? r[0].getTime() : new Date(r[0]).getTime();
      if (!t || t < since || !r[1]) return;
      const id = String(r[1]);
      (track[id] = track[id] || []).push([new Date(t).toISOString(), r[5], r[6]]);
      if (!latest[id] || latest[id].tm <= t) latest[id] = { tm: t, id: id, nama: r[2], ulp: r[3], jabatan: r[4], lat: r[5], lng: r[6], acc: r[7], spd: r[8], bat: r[9], ket: r[10] };
    });
  }
  const ptg = sheet_(SHEET_PTG, ['ID', 'Nama', 'ULP', 'Jabatan', 'Link Berbagi Lokasi Google Maps']);
  const petugas = ptg.getLastRow() > 1 ? ptg.getRange(2, 1, ptg.getLastRow() - 1, 5).getValues()
    .filter(function (r) { return r[1]; })
    .map(function (r) { return { id: String(r[0] || ''), nama: r[1], ulp: r[2], jabatan: r[3], link: r[4] }; }) : [];
  return out_({ ok: true, now: new Date().toISOString(), hours: hours, petugas: petugas,
    latest: Object.keys(latest).map(function (k) { const o = latest[k]; o.t = new Date(o.tm).toISOString(); delete o.tm; return o; }), track: track });
}

/** Opsional: pasang pemicu harian (Pemicu > Tambah > hapusLama_ > Berbasis waktu > Harian) agar sheet tetap ringan. */
function hapusLama_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_LOK); if (!sh || sh.getLastRow() < 2) return;
  const batas = Date.now() - 30 * 864e5, v = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
  let k = 0; while (k < v.length && new Date(v[k][0]).getTime() < batas) k++;
  if (k) sh.deleteRows(2, k);
}
