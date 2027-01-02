# SimuBiz MVP — tahap katalog, kalkulator, dan agen

Tahap ini menyediakan katalog pola usaha awal (tiga pola untuk masing-masing enam kategori), endpoint lokal, tinjau/persetujuan asumsi, kalkulator deterministik, dan koneksi opsional ke Gemini API server-side. Katalog memakai KBLI 2025 untuk klasifikasi aktivitas dan Profil IMK BPS 2024 sebagai konteks terbatas industri pengolahan. Katalog tidak menetapkan harga, modal, margin, atau permintaan nasional. Tanpa API key, fitur pencocokan dan kalkulator tetap bekerja dalam mode lokal dan antarmuka memberi label bahwa Gemini belum dikonfigurasi.

## Menjalankan pratinjau lokal

1. Pastikan Node.js tersedia.
2. Buka PowerShell pada folder proyek ini.
3. Jika ingin mengaktifkan Gemini, atur environment variable untuk sesi terminal:

   ```powershell
   $env:GEMINI_API_KEY = 'isi-key-di-terminal-lokal'
   $env:GEMINI_MODEL = 'gemini-3.5-flash-lite'
   ```

4. Jalankan `node serve-preview.cjs`.
5. Buka `http://127.0.0.1:8766` di browser.
6. Pada halaman formulir, coba pencocokan katalog; setelah memilih asumsi simulasi, tinjau lalu setujui untuk kalkulasi.

Jangan memasukkan API key ke file HTML, JavaScript frontend, commit, atau repositori publik. Untuk deployment Vercel, masukkan `GEMINI_API_KEY` dan `GEMINI_MODEL` melalui pengaturan Environment Variables proyek, bukan ke source code.

## Endpoint

- `POST /api/agent` dengan `action: "match"` meminta Gemini memanggil tool pencocokan (atau menjalankan pencocokan lokal tanpa key).
- `POST /api/agent` dengan `action: "simulate"` dan `approved: true` meminta Gemini memanggil tool kalkulasi setelah persetujuan (atau menjalankan kalkulator lokal tanpa key).
- `POST /api/agent` dengan `action: "chat"` memberi jawaban konsultasi melalui backend.
- `POST /api/match` dan `POST /api/simulate` menyediakan endpoint lokal langsung untuk fungsi katalog/kalkulator.

Formulir simulasi baru dibuka dalam keadaan kosong. Isi angka berdasarkan asumsi yang ingin diuji; hasilnya bukan proyeksi pasar atau jaminan keuntungan. Jumlah penjualan adalah skenario pengguna, bukan prediksi permintaan. AI seharusnya menanyakan informasi yang kurang secara eksplisit dan tidak mengisi angka biaya atau harga tanpa dasar dari pengguna.
