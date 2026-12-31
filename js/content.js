/* ==========================================================================
   STORY CONTENT CONFIGURATION
   --------------------------------------------------------------------------
   Semua teks, foto, tanggal, cerita, dan lagu bisa kamu ubah dengan mudah
   hanya dari file ini — tanpa perlu menyentuh index.html atau style.css.

   Tips mengganti foto:
   1. Taruh foto pribadimu di folder: assets/images/
   2. Samakan nama filenya (misal: hero.jpg, memory-01.jpg, dst.),
      ATAU ubah nilai `src` di bawah sesuai nama file fotomu.
   3. Untuk musik pribadi, taruh file .mp3 di assets/audio/
      lalu isi `music.src` dengan "assets/audio/nama-lagu.mp3".
      Jika dibiarkan kosong, website otomatis memutar komposisi piano
      lembut bawaan ("Nocturne in Cream & Rose") saat tombol Play ditekan.
   ========================================================================== */

window.STORY_CONTENT = {
  meta: {
    siteTitle: "For Someone Special — A Little Universe Made for You",
    editionLabel: "Edition of One · 2026",
    recipientName: "Someone Special",
    senderName: "Someone Who Adores You",
    year: "2026",
  },

  loading: {
    monogram: "✦",
    text: "Opening a little universe…",
  },

  hero: {
    eyebrow: "A Little Universe Made for You",
    title: "For Someone Special",
    subtitle: "A little place where all my favorite memories live.",
    buttonLabel: "Open Our Little World",
    image: {
      src: "assets/images/hero.jpg",
      alt: "Rangkaian mawar blush, ranunculus krem, dan baby's breath kering di meja linen diterpa cahaya jendela sore",
      width: 810,
      height: 1080,
      hasModernFormats: true,
    },
    frameNote: "No. 01 — Kept with warmth",
    cornerStamp: "Always a little magic",
  },

  interlude: {
    quote: "Di antara begitu banyak hari biasa, kehadiranmu selalu tahu cara membuatnya terasa layak untuk diingat.",
    attribution: "A quiet note before you begin",
  },

  memories: {
    eyebrow: "Chapter I · Digital Scrapbook",
    title: "Our Memories",
    description: "Potongan kecil cahaya, tawa, dan hari-hari tenang yang diam-diam ingin aku simpan lebih lama.",
    filters: ["All", "Quiet Days", "Golden Hour", "Little Joys"],
    items: [
      {
        id: "mem-01",
        src: "assets/images/memory-01.jpg",
        hasModernFormats: true,
        alt: "Dua cangkir latte keramik krem, croissant hangat, dan sekuntum ranunculus blush di meja kafe",
        width: 750,
        height: 1000,
        ratio: "3 / 4",
        category: "Quiet Days",
        date: "Spring · 09:14 AM",
        caption: "Pagi yang pelan, kopi yang hangat, dan obrolan yang tak pernah terburu-buru.",
        note: "Ada kenyamanan sederhana saat waktu berhenti sejenak hanya untuk secangkir kopi dan cerita tanpa arah.",
        tape: "top-left",
        tilt: -1.1,
      },
      {
        id: "mem-02",
        src: "assets/images/memory-02.jpg",
        hasModernFormats: true,
        alt: "Bayangan dedaunan dan cahaya matahari sore melewati tirai linen putih di dinding plester krem",
        width: 860,
        height: 860,
        ratio: "1 / 1",
        category: "Golden Hour",
        date: "Afternoon · 16:40 PM",
        caption: "Cahaya sore di dinding krem yang selalu mengingatkan pada ketenanganmu.",
        note: "Beberapa hal indah memang tidak pernah bersuara keras—ia hanya hadir diam-diam, lalu menetap.",
        tape: "none",
        tilt: 0.8,
      },
      {
        id: "mem-03",
        src: "assets/images/memory-03.jpg",
        hasModernFormats: true,
        alt: "Amplop surat katun krem diikat pita sutra dusty rose dengan segel lilin burgundy dan bunga kering",
        width: 750,
        height: 1000,
        ratio: "3 / 4",
        category: "Little Joys",
        date: "Kept Note · Anytime",
        caption: "Kalimat-kalimat kecil yang sempat tertahan, kini disimpan rapi.",
        note: "Setiap kata di halaman ini terasa seperti melipat kertas terbaik lalu menyelipkannya di antara bunga kering.",
        tape: "top-right",
        tilt: -0.7,
      },
      {
        id: "mem-04",
        src: "assets/images/memory-04.jpg",
        hasModernFormats: true,
        alt: "Cakrawala pantai tenang saat senja dengan langit dusty rose dan krem aprikot",
        width: 860,
        height: 645,
        ratio: "4 / 3",
        category: "Golden Hour",
        date: "Dusk · 18:02 PM",
        caption: "Langit senja yang berubah merah muda terlalu cepat untuk diabadikan.",
        note: "Kalau bisa mengulang satu jenis sore berkali-kali, aku akan memilih langit seperti ini bersamamu.",
        tape: "none",
        tilt: 1.0,
      },
      {
        id: "mem-05",
        src: "assets/images/memory-05.jpg",
        hasModernFormats: true,
        alt: "Jendela kayu klasik terbuka diterpa sinar matahari dengan mawar merambat merah muda pucat",
        width: 666,
        height: 1000,
        ratio: "2 / 3",
        category: "Little Joys",
        date: "Sunday · 11:25 AM",
        caption: "Sudut kecil yang terasa seperti potongan film favorit.",
        note: "Hal yang paling menenangkan dari mengenalmu adalah caramu membuat tempat sederhana terasa istimewa.",
        tape: "top-center",
        tilt: -0.9,
      },
      {
        id: "mem-06",
        src: "assets/images/memory-06.jpg",
        hasModernFormats: true,
        alt: "Piknik sore di atas kain linen krem dengan dua gelas kaca, stroberi segar, dan buket kamomil",
        width: 860,
        height: 645,
        ratio: "4 / 3",
        category: "Quiet Days",
        date: "Weekend · 17:38 PM",
        caption: "Tawa pelan sebelum lampu-lampu kecil mulai menyala.",
        note: "Momen terbaik jarang membutuhkan rencana besar—cukup ruang untuk duduk, bercerita, dan merasa cukup.",
        tape: "top-left",
        tilt: -0.6,
      },
    ],
  },

  letter: {
    eyebrow: "Chapter II · Personal Correspondence",
    title: "A Letter for You",
    subtitle: "Ketuk segel lilinnya untuk membuka halaman surat kecil ini.",
    envelopeLabel: "For You, Only You",
    stampLabel: "POST · 2026",
    date: "Written on a quiet evening, 2026",
    salutation: "Untuk kamu yang diam-diam membuat banyak hari terasa lebih lembut,",
    paragraphs: [
      "Aku tidak pernah benar-benar pandai merangkai kata yang megah, jadi aku membuat ruang kecil ini—tempat di mana perhatian, rasa syukur, dan semua hal baik tentangmu bisa tinggal dengan rapi.",
      "Terima kasih karena selalu menjadi dirimu sendiri: hangat tanpa dibuat-buat, tenang saat dunia sedang riuh, dan penuh hal-hal kecil yang tanpa kamu sadari selalu berhasil menghidupkan suasana.",
      "Di antara banyak hal yang datang dan pergi, aku hanya ingin kamu tahu bahwa keberadaanmu benar-benar berarti—dan setiap tawa, cerita ringan, serta waktu yang kita lewati selalu punya tempat khusus dalam ingatanku.",
      "Semoga halaman sederhana ini bisa sedikit menghangatkan harimu, persis seperti caramu menghangatkan banyak hari di sekitarku.",
    ],
    closing: "Dengan hangat, selalu,",
    signature: "Someone who keeps your smile in mind",
  },

  littleThings: {
    eyebrow: "Chapter III · Notes I Keep",
    title: "Little Things About You",
    description: "Beberapa hal sederhana yang mungkin terlihat kecil, tapi selalu jadi alasan mengapa halaman ini terasa begitu mudah untuk dibuat.",
    items: [
      {
        numeral: "01",
        title: "Your Smile",
        summary: "Senyummu punya cara yang lembut untuk mengubah suasana—seperti cahaya pagi yang tiba-tiba masuk melewati tirai.",
        whisper: "Bahkan di hari yang berat, melihatmu tersenyum sebentar saja rasanya sudah cukup menenangkan.",
        motif: "sun",
      },
      {
        numeral: "02",
        title: "Your Laugh",
        summary: "Tawamu jujur, ringan, dan entah bagaimana selalu menular. Bukan jenis suara yang ingin buru-buru berlalu.",
        whisper: "Kalau boleh menyimpan satu jenis suara di dalam botol kaca, mungkin itulah yang paling dulu kupilih.",
        motif: "sparkle",
      },
      {
        numeral: "03",
        title: "Your Kindness",
        summary: "Kebaikanmu tidak pernah berisik. Ia terasa dari caramu mendengarkan, peduli pada detail, dan memperlakukan orang dengan lembut.",
        whisper: "Hal-hal baik yang kamu lakukan diam-diam selalu lebih besar daripada yang kamu kira.",
        motif: "blossom",
      },
      {
        numeral: "04",
        title: "Your Little Habits",
        summary: "Cara kecilmu bercerita dengan antusias, memilih hal-hal aesthetic tanpa sadar, atau terdiam sebentar saat memikirkan sesuatu yang lucu.",
        whisper: "Justru kebiasaan kecil yang tidak direncanakan itulah yang paling sering teringat saat hari mulai sepi.",
        motif: "ribbon",
      },
      {
        numeral: "05",
        title: "The Way You See The World",
        summary: "Kamu selalu menemukan keindahan di tempat yang sering dilewati orang lain—warna langit, lagu tenang, atau sudut kecil di sebuah kafe. Melihat dunia lewat sudut pandangmu selalu membuat segalanya terasa sedikit lebih puitis dan layak dirayakan.",
        whisper: "Terima kasih sudah mengajarkan bahwa kebahagiaan sering kali bersembunyi dalam hal-hal paling sederhana.",
        motif: "constellation",
      },
    ],
  },

  timeline: {
    eyebrow: "Chapter IV · How It Unfolded",
    title: "Our Timeline",
    description: "Perjalanan tidak selalu dihitung dari seberapa jauh langkahnya, melainkan dari seberapa hangat setiap bab yang dilalui.",
    milestones: [
      {
        index: "01",
        title: "First Meeting",
        date: "The Beginning · Ubah Tanggalmu",
        story: "Momen pertama yang pada awalnya terasa sederhana—hanya sebuah pertemuan biasa yang waktu itu belum terasa akan berarti sebesar ini.",
        image: "assets/images/timeline-01.jpg",
        hasModernFormats: true,
        alt: "Dua cangkir latte keramik krem, croissant, dan sekuntum ranunculus blush bermandikan cahaya pagi",
        width: 800,
        height: 600,
      },
      {
        index: "02",
        title: "First Conversation",
        date: "A Quiet Spark · Ubah Tanggalmu",
        story: "Obrolan pertama yang mengalir jauh lebih lama dari perkiraan. Dari hal-hal kecil, tiba-tiba waktu terasa berlalu tanpa disadari.",
        image: "assets/images/timeline-02.jpg",
        hasModernFormats: true,
        alt: "Detail pita sutra dusty rose, segel lilin burgundy, dan bunga kering di atas amplop katun krem",
        width: 800,
        height: 600,
      },
      {
        index: "03",
        title: "Favorite Memories",
        date: "Collected Days · Ubah Tanggalmu",
        story: "Tawa di waktu yang tidak direncanakan, cerita ringan, serta hari-hari biasa yang justru berubah menjadi bagian paling manis untuk diingat.",
        image: "assets/images/timeline-03.jpg",
        hasModernFormats: true,
        alt: "Dua gelas kaca jernih, mangkuk stroberi segar, dan buket kamomil kecil di atas kain linen sore",
        width: 800,
        height: 600,
      },
      {
        index: "04",
        title: "Special Moments",
        date: "Kept Forever · Ubah Tanggalmu",
        story: "Beberapa momen terasa seperti adegan film yang tenang—penuh syukur, hangat, dan diam-diam membuatku berharap detik berjalan lebih pelan.",
        image: "assets/images/timeline-04.jpg",
        hasModernFormats: true,
        alt: "Jendela kayu klasik berhias mawar merah muda pucat merambat diterpa cahaya sore hangat",
        width: 800,
        height: 600,
      },
      {
        index: "05",
        title: "Today",
        date: "Right Here · 2026",
        story: "Dan hari ini, aku masih bersyukur bisa mengenalmu. Halaman ini mungkin sederhana, tapi setiap bagiannya dibuat dengan penuh perhatian untukmu.",
        image: "assets/images/timeline-05.jpg",
        hasModernFormats: true,
        alt: "Langit senja dusty rose dan pantulan laut tenang di tepi pantai yang hening",
        width: 800,
        height: 600,
      },
    ],
  },

  music: {
    eyebrow: "Chapter V · Ambient Soundtrack",
    title: "A Song for This Page",
    description: "Tekan play ketika kamu sudah nyaman membaca. Musik tidak diputar otomatis agar suasana tetap sepenuhnya milikmu.",
    trackTitle: "Nocturne in Cream & Rose",
    artist: "Felt Piano Ambient · Original for this story",
    cover: {
      src: "assets/images/album-cover.jpg",
      alt: "Langit senja bertabur bintang lembut dengan gradasi dusty rose dan siluet dahan willow",
      width: 720,
      height: 720,
      hasModernFormats: true,
    },
    /* Isi dengan path MP3 pribadimu jika ingin memakai lagu sendiri.
       Contoh: src: "assets/audio/our-song.mp3"
       Kosongkan ("") untuk memutar melodi piano lembut bawaan. */
    src: "",
    note: "Ingin memutar lagu favorit kalian? Kamu bisa memilih file audio lokal langsung lewat tombol di bawah, atau mengisi music.src di file js/content.js.",
  },

  final: {
    eyebrow: "Epilogue · Always Worth Keeping",
    title: "And If I Could Make One More Thing...",
    message: "Aku hanya ingin menciptakan lebih banyak hari tenang, lebih banyak alasan untuk membuatmu tersenyum, dan lebih banyak kenangan kecil yang kelak masih hangat saat kita ingat kembali.",
    subnote: "Thank you for being a genuinely lovely part of this world.",
    image: {
      src: "assets/images/finale.jpg",
      alt: "Detail buket mawar blush dan ranunculus krem bermandikan cahaya lembut sore",
      width: 600,
      height: 800,
      hasModernFormats: true,
    },
    buttonLabel: "Replay Our Story",
  },
};
