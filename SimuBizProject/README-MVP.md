# SimuBiz MVP — chat dan simulasi terintegrasi

Workspace menyatukan percakapan dan formulir simulasi dalam satu proyek. Pilihan “sudah/belum punya ide” mengarah ke pemilihan kategori lalu satu chat. Pengguna berpindah ke mode simulasi di proyek yang sama; draf, percakapan, hasil hitung, dan progres game disimpan bersama di localStorage browser.

Data minimum perhitungan: nama/ide, modal, biaya awal, harga jual, biaya variabel, biaya tetap bulanan, hari operasi, dan kapasitas harian. Rata-rata penjualan saat sepi, normal, dan ramai opsional, tetapi harus diisi lengkap bersama. Tanpa data penjualan, kalkulator menampilkan titik impas harian dan target perencanaan dengan buffer 20%; buffer itu bukan prediksi pasar. Deskripsi usaha opsional hanya memberi konteks untuk penjelasan AI.

Game memakai harga, kapasitas, dan biaya operasi harian dari input simulasi. Jika tersedia, target penjualan normal pengguna dipakai sebagai skenario game. Jika tidak, target perencanaan hasil kalkulator yang dipakai. Data tetap merupakan skenario, bukan ramalan atau jaminan.

Katalog awal berisi tiga pola untuk masing-masing enam kategori. Sumbernya KBLI 2025 untuk klasifikasi aktivitas dan Profil IMK BPS 2024 sebagai konteks terbatas industri pengolahan. Katalog tidak menetapkan harga, modal, margin, atau permintaan nasional. Tanpa API key, fitur pencocokan dan kalkulator tetap bekerja dalam mode lokal dan antarmuka memberi label bahwa Gemini belum dikonfigurasi.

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
6. Buat proyek baru, pilih kategori, lalu lanjutkan percakapan atau buka Mode simulasi untuk memasukkan asumsi.

Jangan memasukkan API key ke file HTML, JavaScript frontend, commit, atau repositori publik. Untuk deployment Vercel, masukkan `GEMINI_API_KEY` dan `GEMINI_MODEL` melalui pengaturan Environment Variables proyek, bukan ke source code.

## Endpoint

- `POST /api/agent` dengan `action: "match"` meminta Gemini memanggil tool pencocokan (atau menjalankan pencocokan lokal tanpa key).
- `POST /api/agent` dengan `action: "simulate"` dan `approved: true` meminta Gemini memanggil tool kalkulasi setelah persetujuan (atau menjalankan kalkulator lokal tanpa key).
- `POST /api/agent` dengan `action: "chat"` memberi jawaban konsultasi melalui backend.
- `POST /api/match` dan `POST /api/simulate` menyediakan endpoint lokal langsung untuk fungsi katalog/kalkulator.

Data proyek disimpan di browser yang sedang dipakai dan belum disinkronkan lintas perangkat. Formulir simulasi baru dibuka dalam keadaan kosong. Hasil memakai asumsi pengguna dan bukan proyeksi pasar atau jaminan keuntungan. AI membatasi klarifikasi, lalu mengarahkan pengguna ke Mode simulasi untuk melengkapi data yang belum diketahui.
