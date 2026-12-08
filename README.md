# LOCUS

Aplikasi web timestamp & geotag camera bertema Espresso & Champagne yang fleksibel dan bebas diedit.

## Fitur Utama
- **Jam Otomatis Waktu Upload**: Foto yang di-upload otomatis memakai jam & tanggal saat upload (bukan jam lama galeri), tetap bisa diganti ke jam sekarang, EXIF asli foto, atau diedit manual hingga detik.
- **3 Mode Lokasi**:
  - **Kosongkan** (hanya tampilkan tanggal & jam)
  - **Alamat Manual** (ketik nama tempat, alamat, koordinat, dan catatan bebas)
  - **Link Google Maps** (tempel link Google Maps atau koordinat untuk mengambil nama tempat, koordinat, dan alamat)
- **Kustomisasi Watermark**: Pilihan template (`Timemark Classic`, `Modern Card`, `Minimalist Clean`), posisi sudut, ukuran, transparansi, warna aksen, badge label, dan logo kustom.
- **Export Resolusi Penuh**: Simpan ke JPEG (dengan metadata EXIF tanggal & GPS) atau PNG.

## Cara Menjalankan
Untuk hasil terbaik (termasuk kamera, GPS, dan auto-resolve short link `maps.app.goo.gl`):

```bash
node server.js
```

Lalu buka `http://localhost:8080` di browser.
