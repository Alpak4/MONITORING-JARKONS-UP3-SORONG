# Paket Update GitHub — Dashboard Gangguan PLN UP3 Sorong
Tanggal: 30 Desember 2026 · Versi cache terbaru: ?v=20261230d

## Pembaruan 30 Desember 2026 (rev. d) — Peta Live Location memakai Web App "Peta Lokasi Petugas"
- Sumber data peta: Web App Apps Script UP3 Sorong
  https://script.google.com/macros/s/AKfycbzUrvnUYknJY-17hWFcq4FMd5KaCAGZFDbZoZ8hHc77lkJzHpxbCsDCyDOll3bRcTDJaA/exec
  (perintah ambilLokasi). Saat pertama dibuka, dashboard meminta **kode akses** yang sama dengan aplikasi tersebut (disimpan di browser).
- Tampilan: filter (cari, ULP, status Aktif / Tertunda / Tidak aktif sesuai batas waktu dari Web App), peta, daftar petugas
  (baterai, kontak terakhir, tombol Rute ke lokasi). Perbarui otomatis tiap 1 menit (dapat diubah di ⚙ Kelola).
- ⚙ Kelola: tautan pendaftaran petugas (salin untuk grup WhatsApp), keluar/ganti kode akses, link Berbagi Lokasi Google Maps tambahan.
- Kode Apps Script lama (peta-apps-script.gs) tidak dipakai lagi.
- File: index.html, peta.js, sumber-data.js (TIMPA).

## Pembaruan 30 Desember 2026 (rev. c) — Tampilan Peta Live Location disederhanakan
- Menu Peta kini hanya berisi **filter** (cari petugas, ULP), **peta**, dan **daftar petugas** yang membagikan lokasi live
  dari akun Google Maps; tiap petugas punya tombol **Pantau live ↗** (membuka lokasi live di Google Maps).
- Pengelolaan (tambah petugas & link berbagi lokasi, koneksi spreadsheet GPS opsional, mode petugas) dipindah ke tombol **⚙ Kelola**.
- File: index.html, peta.js, sumber-data.js (TIMPA).

## Pembaruan 30 Desember 2026 (rev. b) — Link berbagi lokasi bawaan
- Link Berbagi Lokasi Google Maps "Lokasi Live 1" (maps.app.goo.gl/PFmM3XKsyHffR5z4A) dipasang permanen di menu Peta
  (BUILTIN_LINKS di peta.js) dan HANYA tampil bila dashboard dibuka dari https://alpak4.github.io/MONITORING-JARKONS-UP3-SORONG/.
- File: index.html, peta.js (TIMPA).

## Pembaruan 30 Desember 2026 — Menu **Peta Live Location**
- Menu baru di menu samping: peta (OpenStreetMap / citra satelit) posisi petugas lapangan, warna penanda per ULP, status
  Live ≤ 5 mnt / ≤ 30 mnt / > 30 mnt, filter ULP, jejak 2–24 jam, perbarui otomatis tiap 15 dtk – 5 mnt.
- **Kirim Lokasi Saya**: petugas membuka menu ini di HP → Mulai berbagi lokasi → posisi GPS dikirim berkala (dengan antrean saat sinyal hilang).
- **Link Berbagi Lokasi Google Maps**: daftar link maps.app.goo.gl tiap petugas → tombol Buka live (dibuka di Google Maps).
  Google tidak menyediakan API untuk fitur Berbagi Lokasi, sehingga titiknya tidak dapat ditarik otomatis ke peta dashboard.
- Penyimpanan posisi memakai spreadsheet Google + Apps Script (file **peta-apps-script.gs**, juga ada di menu: Pengaturan › Panduan pemasangan):
  1. Buat spreadsheet baru › Ekstensi › Apps Script › tempel kode › ganti KUNCI.
  2. Terapkan › Deployment baru › Aplikasi web › Jalankan sebagai: Saya · Akses: Siapa saja › salin URL …/exec.
  3. Di menu Peta › Pengaturan: isi URL & kunci › Simpan & hubungkan (atau isi DEFAULT_URL di peta.js agar otomatis untuk semua).
- File: index.html (TIMPA), peta.js (BARU), sumber-data.js (TIMPA), peta-apps-script.gs (untuk Apps Script, tidak perlu diunggah ke repo).

## Pembaruan 28 Desember 2026 (rev. b) — Total gangguan = data gangguan OC + GF
- Total Gangguan kini dihitung sama di seluruh dashboard: **hanya baris berindikasi OC atau GF** (kolom M). Total = GF + OC.
  - Menu Gangguan: KPI Total Gangguan, grafik, tabel, kinerja ULP, dan Rekap Indikasi Proteksi (kini GF · OC · TOTAL; UFR tampil sebagai informasi di luar total).
  - Perbandingan volume gangguan per minggu dan PPT Evaluasi FGTM memakai dasar yang sama.
  - Sebelumnya KPI tidak menghitung baris berkelompok PEMBANGKIT/PADAM GARDU-JTR, sedangkan rekap indikasi ikut menghitung UFR, sehingga angkanya berbeda.
- File: index.html, data.js, app.js, mom-weekly.js, fgtm-ppt.js (TIMPA).

## Pembaruan 28 Desember 2026 — Keterangan **Sumber data** di bawah setiap menu
- Di bagian paling bawah setiap menu kini ada kotak **Sumber data menu ini**: nama spreadsheet, tab & gid, link publikasi (CSV),
  tombol **Lihat data** (tabel di browser), **Unduh CSV**, **Salin link**, serta tanda **● live** / **○ data cadangan**
  (Gangguan, ROW, Aset, AO) bila spreadsheet berhasil/tidak berhasil dibaca.
- Menu: Gangguan, PPT Evaluasi FGTM, Pemeliharaan, ROW, Monitoring AO, Monitoring 4DX, Realisasi Workplan, Workplan Susut;
  menu Kondisi Sistem UP3 diberi keterangan bahwa datanya diisi manual (tanpa spreadsheet).
- Bila link spreadsheet di salah satu modul diganti, ubah juga daftar link di sumber-data.js.
- File: index.html (TIMPA), sumber-data.js (BARU).

## Pembaruan 26 November 2026 (rev. e) — Format PPT baru menu Kondisi Sistem UP3
- **⤓ Unduh PPT** (dan PPT pada backup per jam) kini memakai format "Progres Penormalan Kelistrikan Sistem Sorong - 26-11-2026 1649 WIT"
  (tema gelap, ikon per kartu, MW hijau untuk unit beroperasi, oranye + "!" untuk unit tidak beroperasi, baris TOTAL DAYA MAMPU = DMP,
  4 bingkai foto dokumentasi — foto otomatis dipotong pas bingkai dengan keterangan di bagian bawah).
- File berubah: index.html, kondisi.js, kondisi-template.js.

## Pembaruan 26 November 2026 (rev. d) — **Backup Data per Jam** di menu Kondisi Sistem UP3
- Backup otomatis tiap jam (selama dashboard terbuka, menu apa pun) dan setiap kali data penormalan diubah; isi slot jam = data terakhir pada jam itu.
  Disimpan di browser (IndexedDB), retensi 30 hari; foto disimpan sekali walau dipakai di banyak jam.
- Pilih **Dari jam – Sampai jam** → **⤓ Unduh backup (ZIP)**: Rekap per jam.csv (Excel), JSON tiap jam, dan (opsional) PPT tiap jam.
- Daftar backup per tanggal: tiap jam bisa diunduh **PPT** / **JSON** atau **Pulihkan** (dengan tombol Batalkan pemulihan).
- File berubah: index.html, kondisi.js, ppt-export.js.

## Pembaruan 26 November 2026 (rev. c) — Menu **PPT Evaluasi FGTM** berdiri sendiri
- PPT Evaluasi FGTM kini menu utama di menu samping (sebelumnya sub menu di bawah Gangguan), dengan ikon presentasi. Isi & fungsi tidak berubah.
- File berubah: index.html.

## Pembaruan 26 November 2026 (rev. b) — Menu **Kondisi Sistem UP3** = Progres Penormalan Kelistrikan Sistem Sorong
- Isi menu diganti (data evaluasi FGTM sebelumnya dihapus dari menu ini) menjadi papan **Progres Penormalan Kelistrikan Sistem Sorong**
  sesuai PPT "Progress_Penormalan_Kelistrikan_Sorong_Editabel_v3_1":
  - 6 kartu: ULP, Penyulang, Beban (kW), Beban Captive (kW), Trafo, Pelanggan — jumlah terdampak, terdampak (masih padam), sudah nyala, % pulih
  - Engine yang beroperasi: PLTMG MPP, Sewatama, Max Power, Klasaman, Klademak — MW & status per unit (Operasi/Gangguan/Pemeliharaan/Standby, × merah)
  - Daerah/wilayah yang masih terdampak per ULP · Catatan/perkembangan (pembuka + baris otomatis DMP & unit tidak beroperasi + penutup)
  - Dokumentasi progres & perbaikan (maks. 4 foto)
- Data diisi langsung di menu (formulir di bawah papan), tersimpan otomatis di browser; **Simpan/Muat data (JSON)** untuk pindah perangkat;
  **Salin ringkasan WA**; **⤓ Unduh PPT** menghasilkan PPT format yang sama ("Progres Penormalan Kelistrikan Sistem Sorong - <tgl> <jam> WIT.pptx").
- File berubah: index.html, kondisi.js, kondisi-template.js (BARU).

## Pembaruan 19 November 2026 — Filter Mitra & Rentang Tanggal di menu ROW
- Baris filter menu **ROW** kini memiliki **Mitra** (dropdown checklist: kotak cari, centang satu/beberapa mitra, "Semua Mitra" / "Pilih semua" = tanpa filter, tombol menampilkan jumlah mitra terpilih) dan **Tanggal** (dari – s/d) beserta tombol **Reset**.
- Filter berlaku untuk KPI, tren bulanan, matriks ULP × bulan, rekap mitra, rincian harian, **Unduh Excel** dan **Unduh PPT** ROW;
  filter aktif tercantum di bawah baris filter, di judul Excel, dan di cover PPT.
- PPT ROW dengan rentang tanggal: target kumulatif dihitung untuk bulan-bulan dalam rentang; bulan di luar rentang tampil abu-abu.
- File berubah: index.html, rabas.js, aset_jaringan.js, row-ppt.js.

## Pembaruan 16 November 2026 — Sub menu **PPT Evaluasi FGTM**
- Menu samping **PPT Evaluasi FGTM**: pilih Bulan, Minggu (M1 = tgl 1–7 · M2 = 8–14 · M3 = 15–21 · M4 = 22–akhir),
  tanggal data, target FGTM s.d. periode, tanggal paparan, serta slide opsional; pratinjau angka utama & susunan slide.
- **⤓ Download PPT Evaluasi FGTM** (format "Evaluasi FGTM M1 November – UP3 Sorong Rev 1", 23 slide + halaman detail otomatis):
  - Dari data gangguan: cover, overview (realisasi vs target, ULP terbesar, tren mingguan, 5 keypoint teratas), realisasi
    (durasi, zonasi, cuaca, indikasi GF/OC), sebaran per ULP & 10 keypoint, tren ULP & keypoint kritis 7 minggu,
    detail gangguan minggu (21 baris/slide), dokumentasi temuan (bingkai foto diisi manual), evaluasi & tindak lanjut ULP.
  - Dari data ROW: 6 slide ROW (ringkasan, matriks bulanan, kinerja ULP, penyulang, mitra, catatan).
  - Tetap dari template (belum ada sumber data di dashboard): realisasi pekerjaan Teminabuan, kebutuhan material cover,
    realisasi cover per material/ULP, dokumentasi checkpoint, penutup.

## Pembaruan sebelumnya (3 November 2026)
1. **Unduh PPT — menu Monitoring 4DX** (format "PPT_Workplan_HAR")
   - Cover (bulan laporan otomatis)
   - Monitoring WIG Keandalan (HAR): tabel Jan–Jun, Jul–Des, rekap 2026 / SMT 1 / SMT 2
   - Monitoring Pelaporan Realisasi Workplan ULP pada WAG (HAR): 2 bulan per slide
     (Sorong Kota, Aimas, Teminabuan, Waisai) dari Januari s/d bulan filter 4DX + tabel Kumulatif
2. **Unduh PPT — menu ROW** (Paparan Realisasi Pekerjaan ROW, 7 slide)
   - Cover · Ringkasan (infografis Pangkas & Tebang + tren bulanan)
   - Matriks realisasi bulanan per ULP (rabas kms & tebang btg, warna = capaian vs target)
   - Kinerja per ULP (panel 2×2) · Top penyulang & kontribusi ULP · Mitra pelaksana
   - Catatan capaian & rekomendasi tindak lanjut otomatis
   - Periode mengikuti filter bulan menu ROW (default: bulan terakhir berdata)
   - Target 2026 (fix) per ULP — Rabas/pangkas: Sorong Kota 380,04 · Aimas 540 · Teminabuan 687 · Waisai 200,04 kms/tahun;
     Penebangan: Sorong Kota 720 · Aimas 960 · Teminabuan 2.700 · Waisai 480 btg/tahun. Target bulanan = tahunan ÷ 12.
     (Ubah di TARGET_RABAS_THN / TARGET_TEBANG_THN pada row-ppt.js)
   - Slide Ringkasan: infografis Pangkas & Tebang (ikon, gauge capaian 2026 dengan penanda ideal, capaian kumulatif,
     sisa target & kebutuhan per bulan, bar per ULP vs target 2026) + tren bulanan dengan garis capaian kumulatif
3. **Unduh PPT — menu Monitoring AO** (format "AO_M1_November"): Cover, Executive Summary, Ikhtisar Anggaran,
   Rincian per Kegiatan, Status Pekerjaan (grafik), Daftar Pekerjaan (14 paket/slide). Daftar kini diurutkan seperti template:
   per tahap (Pelaksanaan → Proses Tagihan → Pengadaan → Terbayar), paket lewat akhir kontrak didahulukan, lalu nilai terbesar.
4. **Unduh PPT — menu Realisasi Workplan** (Paparan Realisasi Workplan, format sama dengan paparan ROW, ±16 slide)
   - Cover · Ringkasan (infografis capaian UP3: gauge capaian rata-rata, LM tuntas, entri pekerjaan, LM belum ada realisasi,
     capaian per kelompok; peringkat capaian per ULP; tren entri & capaian bulanan; komposisi entri per kelompok)
   - Matriks capaian Kelompok × ULP dan capaian bulanan per ULP (warna = capaian)
   - Kinerja per ULP (panel 2×2 + 3 lead measure prioritas) · Rekap lead measure (17 baris/slide, otomatis berhalaman)
   - Realisasi bulanan lead measure per ULP: tabel LM × bulan (Jan s/d bulan laporan) + target/bln, total & capaian;
     warna sel = realisasi bulan ÷ target bulanan ULP (18 baris/slide, otomatis berhalaman per ULP)
   - 10 lead measure capaian terendah & entri per mitra · Catatan capaian & rekomendasi tindak lanjut otomatis
   - Periode mengikuti filter Bulan menu Realisasi Workplan (default: bulan terakhir berdata); target bulanan = target tahunan ÷ 12
5. Menu lain tetap memakai format ringkas.

## File dalam paket (paket DATAR — semua di ROOT repo, sejajar index.html)
| File | Status | Keterangan |
|---|---|---|
| index.html | TIMPA | memuat skrip baru + cache-busting |
| ppt-export.js | TIMPA | pengarah tombol Unduh PPT (AO / 4DX / ROW / Workplan / FGTM / lainnya) |
| fdx.js | TIMPA | menyediakan bulan filter 4DX untuk PPT |
| wig.js | TIMPA | menyediakan data WIG Keandalan untuk PPT |
| workplan.js | TIMPA | menyediakan data & filter Workplan untuk PPT |
| ao-ppt.js | TIMPA | ekspor PPT Monitoring AO (urutan daftar pekerjaan) |
| ao-template.pptx | PASTIKAN ADA | template PPT AO_M1_November (sama dengan versi 2 Nov) |
| fdx-ppt.js | BARU | ekspor PPT Monitoring 4DX |
| rabas.js | TIMPA | data ROW + filter mitra & rentang tanggal |
| aset_jaringan.js | TIMPA | tampilan filter mitra & tanggal di menu ROW |
| row-ppt.js | TIMPA | ekspor PPT Paparan ROW + kerangka paparan bersama (dipakai juga slide ROW di PPT FGTM) |
| fgtm-ppt.js | TIMPA | sub menu & ekspor PPT Evaluasi FGTM mingguan (+ fungsi hitung untuk menu Kondisi Sistem) |
| kondisi.js | TIMPA | menu Kondisi Sistem UP3 Sorong (progres penormalan) |
| kondisi-template.js | BARU | template PPT Progres Penormalan (base64), dimuat saat unduh |
| fgtm-template.js | BARU | template PPT Evaluasi FGTM (base64), dimuat hanya saat unduh |
| wp-ppt.js | BARU | ekspor PPT Paparan Realisasi Workplan (perlu row-ppt.js) |
| fdx-template.js | BARU | template PPT (cover & header) dikemas base64, dimuat hanya saat Unduh PPT |

File lain di repo (ppt-template.pptx, rabas.js, aset_jaringan.js, dll.) TIDAK perlu diubah.

## Cara upload
1. Ekstrak ZIP ini.
2. GitHub → buka repo → **Add file → Upload files** → seret 18 file di atas (tanpa folder) ke ROOT repo.
3. Isi pesan commit, mis. "Progres Penormalan Sistem Sorong 26 Nov 2026" → **Commit changes** ke branch main.
4. Tunggu ±1–2 menit hingga GitHub Pages selesai deploy, lalu buka situs dengan **Ctrl+F5**.

## Uji setelah deploy
- Menu **Kondisi Sistem UP3** → Backup Data per Jam → pilih rentang jam → **⤓ Unduh backup (ZIP)**.
- Menu **Kondisi Sistem UP3** → ubah angka/status unit → papan berubah → **⤓ Unduh PPT** → file "Progres Penormalan Kelistrikan Sistem Sorong - <tgl> <jam> WIT.pptx".
- Menu **ROW** → pilih **Mitra** dan/atau **Tanggal** → angka KPI, grafik, matriks & rekap mitra berubah sesuai filter → **Reset** mengembalikan semua.
- Menu **PPT Evaluasi FGTM** → pilih Bulan & Minggu → **⤓ Download PPT Evaluasi FGTM** → file "Evaluasi FGTM M<minggu> <Bulan> 2026 - UP3 Sorong.pptx".
- Menu **Realisasi Workplan** → (opsional) pilih Bulan → **⤓ Unduh PPT** → file "Paparan Realisasi Workplan UP3 Sorong s.d <Bulan> 2026.pptx".
- Menu **Monitoring AO** → **⤓ Unduh PPT** → file "AO_M<minggu>_<Bulan>_2026.pptx".
- Menu **Monitoring 4DX** → pilih Bulan → **⤓ Unduh PPT** → file "Monitoring 4DX - WIG & Workplan HAR UP3 Sorong s.d <Bulan> 2026.pptx".
- Menu **ROW** → (opsional) pilih bulan → **⤓ Unduh PPT** → file "Paparan Realisasi ROW UP3 Sorong s.d <Bulan> 2026.pptx".

Catatan: fitur Unduh PPT memerlukan koneksi internet (memuat JSZip dari CDN dan data dari Google Spreadsheet).
