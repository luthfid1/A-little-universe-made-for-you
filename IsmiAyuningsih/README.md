# A Little Universe Made for You

Website personal bertema **romantic editorial aesthetic** — sebuah *digital love story* yang dirancang seperti majalah kreatif premium dengan palet *cream, ivory, soft pink, dusty rose, beige, warm brown,* dan sedikit aksen *burgundy*.

## Cara Menjalankan
- **Melalui XAMPP:** Buka `http://localhost/IsmiAyuningsih/` di browser.
- **Tanpa server:** Klik dua kali `index.html` langsung di browser (seluruh skrip dirancang agar kompatibel di `http://` maupun `file://`).

## Cara Mengganti Konten, Foto, Tanggal & Musik

### 1. Teks, Tanggal, Cerita & Judul
Buka file [`js/content.js`](js/content.js). Semua data tersimpan dalam satu objek `window.STORY_CONTENT`:
- `hero` — Judul, subjudul, tombol pembuka, foto utama.
- `memories` — Filter mood, foto, rasio, caption, tanggal, catatan lightbox.
- `letter` — Tanggal, kalimat pembuka (typewriter), paragraf surat, penutup, tanda tangan.
  *(Kamu juga bisa mengedit surat langsung di website lewat tombol **"Edit surat"**; perubahan tersimpan otomatis di `localStorage` dan bisa disalin ke `js/content.js`.)*
- `littleThings` — 5 kartu *Little Things About You* beserta catatan rahasianya.
- `timeline` — 5 milestone perjalanan (*First Meeting* hingga *Today*), lengkap dengan tanggal & cerita yang mudah diedit.
- `music` — Judul lagu, artis, artwork, dan path file audio.
- `final` — Pesan penutup & foto favorit.

### 2. Mengganti Foto Pribadi
Simpan foto pribadimu di folder `assets/images/` lalu ganti file dengan nama yang sama (atau sesuaikan path `src` di `js/content.js`):
- `hero.jpg` (3:4 vertikal — foto utama)
- `memory-01.jpg` – `memory-06.jpg` (beragam rasio untuk masonry grid)
- `timeline-01.jpg` – `timeline-05.jpg` (4:3 lanskap — foto pendukung timeline)
- `album-cover.jpg` (1:1 persegi — cover lagu)
- `finale.jpg` (3:4 vertikal — foto favorit penutup)

> **Catatan:** Untuk kecepatan muat optimal, kompres foto hingga lebar ~800–1200 px sebelum diunggah.

### 3. Mengganti Lagu
- Taruh file `.mp3` / `.m4a` / `.wav` di folder `assets/audio/`.
- Isi properti `music.src` di `js/content.js`, misalnya:
  ```js
  src: "assets/audio/our-song.mp3",
  ```
- Jika `music.src` dibiarkan kosong (`""`), website tetap bisa memutar melodi piano lembut bawaan (**"Nocturne in Cream & Rose"**) yang dihasilkan secara real-time saat tombol **Play** ditekan. Tidak ada *autoplay* agar pengalaman tetap tenang.
- Pengguna juga dapat menguji lagu lokal langsung di browser melalui tombol **"Ganti dengan file audio (.mp3)"** di bagian *Music*.

## Fitur Interaktif
- Loading curtain aesthetic + tombol **Replay Our Story** yang mengulang cerita dari awal.
- Parallax & scroll progress indicator (CSS Scroll-Driven Animations dengan fallback JS).
- Ambient floating petals & stars (dapat dijeda lewat tombol **Pause motion** di header).
- Filter mood galeri + **Lightbox** fullscreen (`<dialog>` native, navigasi panah & keyboard `Esc` / `←` / `→`).
- Amplop surat interaktif dengan **segel lilin burgundy**, efek mengetik, dan editor surat langsung.
- Kartu **Little Things About You** dengan catatan rahasia yang dapat dibuka/tutup.
- Music player minimalis lengkap dengan piringan vinyl berputar, seek bar, restart, volume, serta mini-player saat lagu diputar.
- Hormat penuh terhadap preferensi `prefers-reduced-motion`.
