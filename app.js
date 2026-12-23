
/* =====================================================
   AI IMAGE STUDIO - APPLICATION ENGINE
   Tanpa API Key. Seluruh prompt disusun di browser.
===================================================== */

(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);

  const state = {
    fashionCategory: "Atasan",
    selectedFashion: [],
    selectedAccessories: [],
    selectedPoses: [],
    selectedExpressions: [],
    selectedLocationCategory: "Indoor",
    selectedLocations: [],
    selectedEnvironment: [],
    camera: {},
    instructions: [],
    negatives: [],
    generatedPrompts: [],
    storySlides: [],
    references: []
  };

  const STORAGE_KEY = "image_studio_settings_v2";
  let pendingCycleActivity = "";

  const FORM_FIELD_IDS = [
    "custom-pose", "custom-expression", "custom-location",
    "variation-count", "photorealism-enhance", "custom-instructions",
    "custom-negative", "image-cycle-phase", "image-cycle-activity", "image-daily-activity"
  ];

  function saveStudioState() {
    if (typeof AIStudioStorage === "undefined") return;
    const fields = {};
    FORM_FIELD_IDS.forEach(id => {
      const element = document.getElementById(id);
      if (element) fields[id] = element.type === "checkbox" ? element.checked : element.value;
    });
    AIStudioStorage.save(STORAGE_KEY, { state, fields, savedAt: new Date().toISOString() });
  }

  function restoreStudioState() {
    if (typeof AIStudioStorage === "undefined") return;
    const saved = AIStudioStorage.load(STORAGE_KEY, null);
    if (!saved || typeof saved !== "object") return;
    if (saved.state && typeof saved.state === "object") {
      Object.keys(state).forEach(key => {
        if (Object.prototype.hasOwnProperty.call(saved.state, key)) state[key] = saved.state[key];
      });
    }
    const fields = saved.fields || {};
    pendingCycleActivity = fields["image-cycle-activity"] || "";
    Object.entries(fields).forEach(([id, value]) => {
      const element = document.getElementById(id);
      if (!element) return;
      if (element.type === "checkbox") element.checked = Boolean(value);
      else element.value = value ?? "";
    });
  }

  const IMAGE_CYCLE_PHASES = {
    "Menstruasi": { description:"Karakter mungkin merasa kurang nyaman, lebih lesu, dan membutuhkan istirahat. Kondisi tiap individu dapat berbeda.", mood:"calm, possibly lower-energy, comfort-seeking mood with gentle facial expression", activities:["Beristirahat di sofa","Membaca buku sambil bersantai","Menonton film di rumah","Menikmati minuman hangat","Melakukan peregangan ringan"] },
    "Folikuler": { description:"Suasana hati mungkin membaik; karakter terasa lebih segar, optimis, dan bersemangat.", mood:"refreshed, optimistic and energetic mood", activities:["Jogging pagi","Bersepeda","Belajar atau bekerja","Berbelanja","Menjelajahi tempat baru"] },
    "Ovulasi": { description:"Karakter mungkin merasa lebih percaya diri, ekspresif, dan mudah bergaul.", mood:"confident, expressive and sociable mood", activities:["Bertemu teman","Mengobrol di kafe","Berfoto","Menghadiri acara sosial","Berolahraga"] },
    "Luteal": { description:"Karakter mungkin lebih sensitif, mengalami perubahan suasana hati, atau membutuhkan suasana yang nyaman. Gejala pramenstruasi tidak dialami semua orang dengan cara yang sama.", mood:"potentially more sensitive mood, preferring a calm and comfortable setting", activities:["Menulis jurnal","Merawat diri di rumah","Memasak","Mendengarkan musik","Melakukan yoga ringan"] }
  };
  function renderImageCycleOptions() {
    const phase = $("#image-cycle-phase")?.value || "", description = $("#image-cycle-description"), activity = $("#image-cycle-activity"), data = IMAGE_CYCLE_PHASES[phase];
    if (description) description.textContent = data ? data.description : "Pilih fase untuk melihat deskripsi kondisi karakter.";
    if (!activity) return;
    activity.innerHTML = data ? '<option value="">Tidak memilih aktivitas</option>' + data.activities.map(item => '<option value="' + item.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;") + '">' + item + '</option>').join("") : '<option value="">Pilih fase terlebih dahulu</option>';
    if (data && pendingCycleActivity && data.activities.includes(pendingCycleActivity)) activity.value = pendingCycleActivity;
    pendingCycleActivity = "";
    activity.disabled = !data;
  }

  const ACCESSORIES = [
    "Kalung", "Choker", "Anting stud", "Anting hoop",
    "Anting gantung", "Gelang", "Jam tangan", "Cincin",
    "Kacamata", "Kacamata hitam", "Tas tangan",
    "Sling bag", "Shoulder bag", "Backpack",
    "Ikat pinggang", "Topi", "Beanie", "Jepit rambut",
    "Headband", "Scrunchie", "Hair clip", "Bros",
    "Gelang kaki", "Sarung tangan", "Syal / Scarf"
  ];

  const POSES = [
    "Berdiri tegak", "Berdiri santai", "Berdiri menyamping",
    "Menyilangkan kaki", "Bertumpu pada satu kaki",
    "Berjalan", "Duduk di kursi", "Duduk di sofa",
    "Duduk di lantai", "Duduk bersila",
    "Duduk dengan kaki menyilang", "Bersandar pada dinding",
    "Bersandar pada meja", "Berlutut", "Berjongkok",
    "Membungkuk", "Tangan di pinggang",
    "Tangan menyilang", "Tangan di belakang",
    "Tangan menyentuh rambut", "Memegang tas",
    "Memegang ponsel", "Menoleh", "Membelakangi kamera",
    "Candid", "Fashion editorial", "Runway"
  ];

  const EXPRESSIONS = [
    "Netral natural", "Senyum natural", "Senyum tipis",
    "Senyum lebar", "Tertawa", "Serius", "Percaya diri",
    "Malu", "Terkejut", "Bingung", "Sedih", "Melamun",
    "Bahagia", "Mengantuk", "Memejamkan mata",
    "Dahi sedikit berkerut", "Mengangkat alis",
    "Tatapan lembut", "Tatapan tajam",
    "Menatap kamera", "Menatap ke samping",
    "Menatap ke bawah", "Bibir sedikit terbuka"
  ];

  const LOCATIONS = {
    "Indoor": [
      "Studio foto", "Kamar tidur", "Ruang tamu",
      "Ruang keluarga", "Dapur", "Kamar mandi",
      "Ruang kerja", "Perkantoran", "Hotel",
      "Apartemen", "Rumah minimalis", "Rumah mewah",
      "Ruang ganti", "Perpustakaan", "Gym"
    ],
    "Outdoor": [
      "Taman", "Pantai", "Pegunungan", "Hutan",
      "Danau", "Air terjun", "Jalan perkotaan",
      "Trotoar", "Lapangan", "Taman bunga",
      "Pedestrian", "Pedesaan", "Halaman rumah"
    ],
    "Tempat umum": [
      "Kafe", "Restoran", "Pusat perbelanjaan",
      "Supermarket", "Bioskop", "Stasiun",
      "Bandara", "Halte bus", "Museum",
      "Galeri seni", "Kampus", "Sekolah",
      "Perpustakaan umum"
    ],
    "Tempat khusus": [
      "Kolam renang", "Rooftop", "Balkon",
      "Teras", "Studio fashion profesional",
      "Panggung acara", "Resort", "Villa",
      "Kapal pesiar"
    ]
  };

  const ENVIRONMENTS = [
    "Minimalis modern", "Mewah elegan", "Natural",
    "Industrial", "Vintage", "Klasik", "Futuristik",
    "Romantis", "Hangat", "Urban", "Tropis"
  ];

  const CAMERA_SETTINGS = {
    "Jenis Kamera": [
      "DSLR", "Kamera mirrorless", "Ponsel pintar",
      "Kamera format menengah", "Kamera sinema",
      "Kamera film analog", "Kamera studio profesional"
    ],
    "Sudut Kamera": [
      "Sejajar mata", "Sudut rendah", "Sudut tinggi",
      "Tampak dari atas", "Tampak dari bawah", "Sudut miring artistik",
      "Dari balik bahu", "Sudut samping", "Sudut depan",
      "Sudut tiga perempat", "Sudut belakang"
    ],
    "Jarak Pengambilan": [
      "Sangat dekat (detail ekstrem)", "Close-up (wajah)", "Setengah dekat (dada ke atas)",
      "Sedang (pinggang ke atas)", "Sedang lebar (paha ke atas)", "Seluruh badan",
      "Jarak jauh (seluruh badan)", "Jarak sangat jauh (lingkungan luas)", "Bidikan detail"
    ],
    "Lensa": [
      "14mm (sangat lebar)", "16mm (sangat lebar)", "24mm (lebar)", "28mm (lebar)", "35mm (lebar natural)",
      "50mm (standar)", "85mm (potret)", "105mm (potret)", "135mm (tele)", "200mm (tele jauh)",
      "Makro", "Telefoto", "Sudut lebar", "Lensa potret"
    ],
    "Pencahayaan": [
      "Cahaya alami", "Softbox (cahaya lembut)", "Pencahayaan studio",
      "Cahaya senja keemasan", "Cahaya senja kebiruan", "Pencahayaan Rembrandt",
      "Pencahayaan kupu-kupu", "Pencahayaan loop", "Pencahayaan terbelah",
      "Cahaya tepi", "Cahaya dari belakang", "Cahaya dari samping",
      "Pencahayaan terang merata", "Pencahayaan gelap dramatis",
      "Pencahayaan sinematik", "Cahaya dari jendela",
      "Lampu cincin", "Pencahayaan neon"
    ],
    "Kualitas Visual": [
      "Fotorealistis", "Sangat realistis", "Hiperrealistis",
      "Detail sangat tinggi", "Tekstur kulit alami",
      "Fotografi profesional", "Editorial fesyen",
      "Fotografi sinematik", "Fokus tajam", "HDR",
      "4K", "8K"
    ]
  };

  const INSTRUCTIONS = [
    "Pertahankan identitas karakter yang sama persis",
    "Pertahankan ciri-ciri wajah asli",
    "Jaga proporsi tubuh tetap konsisten",
    "Pertahankan warna kulit alami",
    "Pertahankan tekstur dan pori-pori kulit yang realistis",
    "Pertahankan detail helaian rambut alami",
    "Gunakan komposisi fotografi profesional",
    "Hasilkan tampilan fotografis yang realistis",
    "Jangan mengubah pakaian yang sudah dipilih",
    "Pertahankan anatomi tubuh yang alami",
    "Jaga penampilan karakter tetap konsisten"
  ];

  const PHOTOGRAPHIC_REALISM_PROMPT = [
    "Photographic realism: create a believable professional photograph with natural human appearance and authentic real-world detail.",
    "Preserve natural skin texture with subtle pores, fine skin detail and realistic tonal variation; avoid excessive smoothing or waxy skin.",
    "Render individual hair strands and natural hair volume, with realistic flyaway hairs and believable highlights.",
    "Maintain anatomically accurate facial and body proportions, natural eye reflections, realistic hands, and relaxed believable posture.",
    "Use physically consistent lighting, natural shadows, coherent reflections, realistic depth of field, and a camera-appropriate perspective.",
    "Render clothing and accessories with believable fabric weave, stitching, folds, weight, and material response.",
    "Keep environmental details coherent and naturally imperfect, like a carefully captured lifestyle or fashion photograph."
  ].join(" ");

  const NEGATIVES = [
    "Wajah berbeda", "Identitas wajah berubah",
    "Bentuk mata salah", "Warna kulit salah",
    "Anatomi cacat", "Proporsi tubuh tidak alami",
    "Jari berlebih", "Jari hilang", "Anggota tubuh berlebih",
    "Bentuk tangan rusak", "Bentuk kaki rusak",
    "Wajah terdistorsi", "Mata tidak simetris",
    "Kulit seperti plastik", "Kulit terlalu halus",
    "Gambar buram", "Resolusi rendah", "Piksel pecah",
    "Fokus tidak tajam", "Pencahayaan buruk",
    "Terlalu terang", "Terlalu gelap",
    "Tanda air", "Teks acak", "Logo yang tidak diinginkan",
    "Orang kembar atau duplikat", "Bayangan ganda", "Pose tidak alami",
    "Pakaian berubah bentuk", "Warna pakaian tidak sesuai",
    "Motif pakaian tidak sesuai"
  ];

  const COLORS = [
    "Hitam", "Putih", "Abu-abu", "Merah", "Marun",
    "Merah muda", "Dusty pink", "Biru", "Navy",
    "Biru muda", "Hijau", "Sage green", "Olive",
    "Kuning", "Mustard", "Oranye", "Cokelat",
    "Cream", "Beige", "Ivory", "Ungu", "Lavender",
    "Lilac", "Turquoise", "Gold", "Silver"
  ];

  const MATERIALS = [
    "Katun", "Katun premium", "Poliester", "Linen",
    "Denim", "Twill", "Satin", "Sutra", "Sifon",
    "Rayon", "Viskosa", "Jersey", "Rajut rib",
    "Wol", "Kasmir", "Kulit asli", "Suede (kulit beludru)",
    "Renda", "Organza", "Tulle", "Beludru",
    "Spandeks", "Nilon", "Kanvas"
  ];

  const ACCESSORY_MATERIALS = {
    jewelry: ["Emas", "Perak", "Baja tahan karat", "Titanium", "Platina", "Mutiara", "Batu permata", "Akrilik", "Resin"],
    earrings: ["Emas", "Perak", "Baja tahan karat", "Titanium", "Akrilik", "Resin", "Mutiara", "Batu permata"],
    bag: ["Kulit asli", "Kulit sintetis", "Suede (kulit beludru)", "Kanvas", "Nilon", "Poliester", "Rafia", "Anyaman rotan"],
    eyewear: ["Logam", "Titanium", "Asetat", "Akrilik", "Plastik", "TR90"],
    watch: ["Baja tahan karat", "Titanium", "Kulit asli", "Kulit sintetis", "Silikon", "Karet", "Keramik", "Nilon"],
    belt: ["Kulit asli", "Kulit sintetis", "Suede (kulit beludru)", "Kanvas", "Nilon", "Anyaman"],
    headwear: ["Katun", "Denim", "Wol", "Kanvas", "Akrilik", "Poliester", "Rajut"],
    hair: ["Akrilik", "Resin", "Logam", "Baja tahan karat", "Kain", "Satin", "Plastik", "Beludru"],
    brooch: ["Emas", "Perak", "Logam campuran", "Mutiara", "Batu permata", "Akrilik", "Resin"],
    gloves: ["Kulit asli", "Kulit sintetis", "Wol", "Rajut", "Katun", "Nilon", "Silikon"],
    scarf: ["Sutra", "Wol", "Kasmir", "Katun", "Linen", "Poliester", "Viskosa"]
  };

  const ACCESSORY_MATERIAL_OVERRIDES = {
    "Kalung": ["Emas", "Perak", "Baja tahan karat", "Titanium", "Mutiara", "Batu permata", "Manik-manik", "Resin"],
    "Choker": ["Beludru", "Satin", "Kulit sintetis", "Kulit asli", "Renda", "Rantai logam", "Mutiara"],
    "Anting stud": ["Emas", "Perak", "Baja tahan karat", "Titanium", "Mutiara", "Batu permata", "Akrilik"],
    "Anting hoop": ["Emas", "Perak", "Baja tahan karat", "Titanium", "Akrilik"],
    "Anting gantung": ["Emas", "Perak", "Baja tahan karat", "Mutiara", "Batu permata", "Manik-manik", "Resin"],
    "Gelang": ["Emas", "Perak", "Baja tahan karat", "Kulit", "Tali", "Manik-manik", "Batu alam", "Silikon"],
    "Jam tangan": ["Baja tahan karat", "Titanium", "Kulit asli", "Kulit sintetis", "Silikon", "Karet", "Keramik", "Nilon"],
    "Cincin": ["Emas", "Perak", "Platina", "Baja tahan karat", "Titanium", "Tungsten", "Keramik", "Resin"],
    "Kacamata": ["Asetat", "Logam", "Titanium", "Baja tahan karat", "Plastik", "TR90"],
    "Kacamata hitam": ["Asetat", "Logam", "Titanium", "Plastik", "TR90", "Polikarbonat"],
    "Tas tangan": ["Kulit asli", "Kulit sintetis", "Suede", "Kanvas", "Nilon", "Poliester", "Anyaman rotan"],
    "Sling bag": ["Kulit asli", "Kulit sintetis", "Kanvas", "Nilon", "Poliester", "Denim"],
    "Shoulder bag": ["Kulit asli", "Kulit sintetis", "Suede", "Kanvas", "Nilon", "Poliester"],
    "Backpack": ["Nilon", "Poliester", "Kanvas", "Kulit sintetis", "Denim"],
    "Ikat pinggang": ["Kulit asli", "Kulit sintetis", "Suede", "Kanvas", "Anyaman", "Rantai logam"],
    "Topi": ["Katun", "Kanvas", "Denim", "Wol", "Poliester", "Kulit sintetis", "Jerami"],
    "Beanie": ["Wol", "Katun", "Akrilik", "Benang rajut", "Kasmir"],
    "Jepit rambut": ["Logam", "Baja tahan karat", "Akrilik", "Resin", "Plastik", "Mutiara"],
    "Headband": ["Katun", "Satin", "Sutra", "Beludru", "Plastik", "Akrilik", "Logam"],
    "Scrunchie": ["Katun", "Satin", "Sutra", "Beludru", "Organza", "Poliester"],
    "Hair clip": ["Logam", "Baja tahan karat", "Akrilik", "Resin", "Plastik", "Asetat"],
    "Bros": ["Emas", "Perak", "Logam campuran", "Mutiara", "Batu permata", "Akrilik", "Resin"],
    "Gelang kaki": ["Emas", "Perak", "Baja tahan karat", "Tali", "Manik-manik", "Kerang"],
    "Sarung tangan": ["Kulit asli", "Kulit sintetis", "Wol", "Rajut", "Katun", "Nilon"],
    "Syal / Scarf": ["Sutra", "Wol", "Kasmir", "Katun", "Linen", "Poliester", "Viskosa"]
  };

  function getAccessoryMaterials(name) {
    if (ACCESSORY_MATERIAL_OVERRIDES[name]) return ACCESSORY_MATERIAL_OVERRIDES[name];
    if (["Kalung", "Choker", "Gelang", "Cincin", "Gelang kaki"].includes(name)) return ACCESSORY_MATERIALS.jewelry;
    if (name.startsWith("Anting")) return ACCESSORY_MATERIALS.earrings;
    if (["Tas tangan", "Sling bag", "Shoulder bag", "Backpack"].includes(name)) return ACCESSORY_MATERIALS.bag;
    if (["Kacamata", "Kacamata hitam"].includes(name)) return ACCESSORY_MATERIALS.eyewear;
    if (name === "Jam tangan") return ACCESSORY_MATERIALS.watch;
    if (name === "Ikat pinggang") return ACCESSORY_MATERIALS.belt;
    if (name === "Topi" || name === "Beanie") return ACCESSORY_MATERIALS.headwear;
    if (name === "Bros") return ACCESSORY_MATERIALS.brooch;
    if (name === "Sarung tangan") return ACCESSORY_MATERIALS.gloves;
    if (name === "Syal / Scarf") return ACCESSORY_MATERIALS.scarf;
    return ACCESSORY_MATERIALS.jewelry;
  }

  const PATTERNS = [
    "Polos", "Garis-garis", "Kotak-kotak",
    "Floral", "Polkadot", "Geometris",
    "Abstrak", "Animal print", "Camouflage",
    "Paisley", "Tie-dye", "Batik",
    "Logo kecil", "Motif bordir"
  ];

  const CUTS = [
    "Potongan standar", "Potongan ramping", "Potongan longgar",
    "Potongan santai", "Potongan kebesaran", "Potongan pendek",
    "Pinggang tinggi", "Pinggang sedang", "Pinggang rendah",
    "Kaki celana lurus", "Kaki celana lebar", "Kaki celana mengecil",
    "Potongan pensil", "Potongan A-line", "Potongan mengikuti tubuh",
    "Potongan melebar", "Potongan bertumpuk", "Potongan asimetris",
    "Lengan pendek", "Lengan panjang", "Tanpa lengan",
    "Bahu terbuka", "Kerah tinggi", "Kerah V", "Kerah bulat",
    "Bukaan depan", "Bukaan belakang", "Model lilit",
    "Model berlapis", "Model berpinggang", "Model lurus"
  ];

  function getFashionCuts(name) {
    const n = String(name || "").toLowerCase();

    // Celana dalam: pilihan khusus berdasarkan konstruksi dan cakupan model.
    const underwearCuts = {
      "briefs": [
        "Pinggang tinggi", "Pinggang sedang", "Pinggang rendah",
        "Cakupan penuh", "Cakupan sedang", "Potongan kaki tinggi",
        "Potongan kaki standar", "Sisi samping lebar", "Sisi samping sedang",
        "Karet pinggang lebar", "Karet pinggang tipis"
      ],
      "hipster": [
        "Pinggang rendah", "Pinggang sedang", "Cakupan penuh",
        "Cakupan sedang", "Potongan kaki rendah", "Potongan kaki standar",
        "Sisi samping lebar", "Sisi samping sedang", "Pinggiran renda",
        "Karet pinggang datar"
      ],
      "bikini panties": [
        "Pinggang rendah", "Pinggang sedang", "Cakupan sedang",
        "Cakupan minimal", "Potongan kaki tinggi", "Potongan kaki standar",
        "Sisi samping tipis", "Sisi samping sedang", "Tali samping",
        "Pinggiran renda"
      ],
      "boyshorts": [
        "Pinggang rendah", "Pinggang sedang", "Cakupan penuh",
        "Potongan kaki pendek", "Potongan kaki lebih panjang",
        "Sisi samping lebar", "Model pas badan", "Model sedikit longgar",
        "Karet pinggang lebar", "Karet pinggang datar"
      ],
      "seamless panties": [
        "Pinggang tinggi", "Pinggang sedang", "Pinggang rendah",
        "Cakupan penuh", "Cakupan sedang", "Potongan kaki tinggi",
        "Potongan kaki standar", "Tanpa jahitan terlihat",
        "Tepi potongan laser", "Sambungan rekat datar"
      ],
      "high-waist panties": [
        "Pinggang sangat tinggi", "Pinggang tinggi",
        "Cakupan penuh", "Cakupan sedang",
        "Potongan kaki tinggi", "Potongan kaki standar",
        "Panel perut ganda", "Panel perut halus",
        "Karet pinggang lebar", "Pinggiran renda"
      ],
      "thong": [
        "Pinggang tinggi", "Pinggang sedang", "Pinggang rendah",
        "Bagian belakang minimal", "Sisi samping tipis",
        "Sisi samping sedang", "Tali samping",
        "Karet pinggang tipis", "Karet pinggang lebar",
        "Pinggiran renda"
      ],
      "g-string": [
        "Pinggang tinggi", "Pinggang sedang", "Pinggang rendah",
        "Tali samping sangat tipis", "Tali samping dapat disesuaikan",
        "Bagian belakang tali tipis", "Karet pinggang tipis",
        "Pinggiran renda"
      ],
      "period panties": [
        "Pinggang tinggi", "Pinggang sedang", "Pinggang rendah",
        "Cakupan penuh", "Cakupan sedang",
        "Panel penyerap penuh", "Panel penyerap bagian tengah",
        "Lapisan penyerap bertingkat", "Karet pinggang lembut",
        "Potongan kaki standar"
      ]
    };

    const underwearKey = Object.keys(underwearCuts).find(key => n.includes(key));
    if (underwearKey) return underwearCuts[underwearKey];

    // Model khusus untuk jenis pakaian yang sebelumnya memakai pilihan umum.
    if (/kebaya/.test(n)) return [
      "Kebaya kutubaru", "Kebaya encim", "Kebaya kartini",
      "Kebaya modern", "Kebaya peplum", "Kebaya panjang",
      "Kebaya pendek", "Potongan pas badan", "Potongan longgar",
      "Lengan panjang", "Lengan tiga perempat", "Lengan pendek"
    ];
    if (/baju kurung/.test(n)) return [
      "Potongan lurus longgar", "Potongan moden", "Potongan pesak",
      "Panjang selutut", "Panjang midi", "Panjang maxi",
      "Lengan panjang", "Lengan tiga perempat", "Kerah bulat",
      "Kerah tinggi", "Belahan samping"
    ];
    if (/sports bra/.test(n)) return [
      "Low support", "Medium support", "High support",
      "Racerback", "Crossback", "U-back", "Compression fit",
      "Encapsulation fit", "Tali lebar", "Tali silang"
    ];
    if (/yoga pants/.test(n)) return [
      "Pinggang tinggi", "Pinggang sangat tinggi", "Full length",
      "7/8 length", "Capri length", "Flare leg", "Bootcut",
      "Kaki lurus", "Compression fit", "Potongan seamless"
    ];
    if (/running shorts/.test(n)) return [
      "Split shorts", "2-in-1 shorts", "Compression liner",
      "Potongan longgar", "Potongan ramping", "Panjang pendek",
      "Panjang sedang", "Pinggang elastis", "Belahan samping"
    ];
    if (/daster|piyama|loungewear/.test(n)) return [
      "Potongan santai longgar", "Potongan lurus", "Potongan oversized",
      "Model kancing depan", "Model tanpa kancing", "Lengan pendek",
      "Lengan panjang", "Celana pendek", "Celana panjang",
      "Pinggang elastis", "Model setelan"
    ];
    if (/jumpsuit|playsuit|romper|overall|one set/.test(n)) return [
      "Potongan one-piece", "Potongan pinggang tinggi",
      "Potongan pinggang natural", "Potongan wide-leg",
      "Potongan straight-leg", "Potongan tapered",
      "Celana pendek", "Celana panjang", "Tali bahu",
      "Lengan pendek", "Lengan panjang", "Model berpinggang"
    ];
    if (/kimono tidur/.test(n)) return [
      "Model lilit", "Ikat pinggang kain", "Panjang pendek",
      "Panjang selutut", "Panjang midi", "Panjang maxi",
      "Lengan lebar", "Lengan tiga perempat"
    ];
    if (/bodysuit|korset|waist trainer|shapewear|slip dress|petticoat|safety shorts/.test(n)) return [
      "Potongan mengikuti tubuh", "Compression fit",
      "Pinggang tinggi", "Pinggang sedang", "Tanpa jahitan terlihat",
      "Tali tipis", "Tali lebar", "Tanpa tali",
      "Cakupan penuh", "Panjang pendek", "Panjang penuh"
    ];

    if (/celana|legging|shorts|pants|jeans|jogger/.test(n)) return [
      "Pinggang tinggi", "Pinggang sedang", "Pinggang rendah",
      "Kaki celana lurus", "Kaki celana lebar", "Kaki celana mengecil",
      "Potongan ramping", "Potongan longgar", "Potongan kebesaran",
      "Potongan standar", "Potongan pendek"
    ];
    if (/rok|skort/.test(n)) return [
      "Potongan mini", "Potongan midi", "Potongan maxi",
      "Potongan A-line", "Potongan pensil", "Potongan lurus",
      "Potongan berlipit", "Potongan lilit", "Potongan melebar"
    ];
    if (/dress|gamis|abaya|kaftan|babydoll|chemise|teddy|negligee/.test(n)) return [
      "Potongan mini", "Potongan midi", "Potongan maxi",
      "Potongan mengikuti tubuh", "Potongan lurus", "Potongan A-line",
      "Model lilit", "Model berpinggang", "Model longgar", "Model berlapis"
    ];
    if (/bra|bralette|kemben|tank top|camisole|manset/.test(n)) return [
      "Tanpa tali", "Tali tipis", "Tali lebar", "Potongan mengikuti tubuh",
      "Potongan standar", "Potongan pendek", "Kerah V", "Kerah bulat"
    ];
    if (/blus|kemeja|kaos|sweater|hoodie|cardigan|turtleneck|crewneck|tunik|crop top/.test(n)) return [
      "Potongan standar", "Potongan ramping", "Potongan longgar",
      "Potongan kebesaran", "Potongan pendek", "Bahu terbuka",
      "Lengan pendek", "Lengan panjang", "Tanpa lengan",
      "Kerah tinggi", "Kerah V", "Kerah bulat"
    ];
    if (/jaket|blazer|coat|rompi|vest|bolero|kimono/.test(n)) return [
      "Potongan standar", "Potongan ramping", "Potongan longgar",
      "Potongan kebesaran", "Potongan pendek", "Potongan panjang",
      "Model lurus", "Model berpinggang", "Model berlapis"
    ];
    return CUTS;
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;",
      '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function renderChoices(container, items, selected, onToggle) {
    const element = $(container);
    if (!element) return;

    element.innerHTML = items.map(item => {
      const active = selected.includes(item);
      return `
        <button type="button"
          class="choice-card ${active ? "selected" : ""}"
          data-choice="${escapeHTML(item)}"
          aria-pressed="${active}">
          ${escapeHTML(item)}
        </button>`;
    }).join("");

    element.querySelectorAll("[data-choice]").forEach(button => {
      button.addEventListener("click", () => {
        onToggle(button.dataset.choice);
      });
    });
  }

  function toggleArray(array, value) {
    const index = array.indexOf(value);
    if (index >= 0) array.splice(index, 1);
    else array.push(value);
  }

  function renderCharacter() {
    const summary = $("#character-summary");
    if (summary && typeof getCharacterDescription === "function") {
      summary.textContent = getCharacterDescription();
    }
  }

  // FASHION DATABASE
  function renderFashionCategories() {
    const container = $("#fashion-categories");
    if (!container) return;

    container.innerHTML = Object.keys(FASHION_DATABASE).map(category => `
      <button type="button"
        class="category-card ${state.fashionCategory === category ? "active" : ""}"
        data-category="${escapeHTML(category)}">
        ${escapeHTML(category)}
        <small>(${FASHION_DATABASE[category].length} jenis)</small>
      </button>
    `).join("");

    container.querySelectorAll("[data-category]").forEach(button => {
      button.addEventListener("click", () => {
        state.fashionCategory = button.dataset.category;
        renderFashionCategories();
        renderFashionItems();
      });
    });
  }

  function renderFashionItems() {
    const container = $("#fashion-items");
    if (!container) return;

    const items = FASHION_DATABASE[state.fashionCategory] || [];

    container.innerHTML = items.map(item => {
      const exists = state.selectedFashion.some(x => x.name === item);
      return `
        <button type="button"
          class="choice-card ${exists ? "selected" : ""}"
          data-fashion="${escapeHTML(item)}">
          ${escapeHTML(item)}
          ${exists ? " ✓" : ""}
        </button>`;
    }).join("");

    container.querySelectorAll("[data-fashion]").forEach(button => {
      button.addEventListener("click", () => {
        const name = button.dataset.fashion;
        const index = state.selectedFashion.findIndex(x => x.name === name);

        if (index >= 0) {
          state.selectedFashion.splice(index, 1);
        } else {
          state.selectedFashion.push({
            name,
            color: "",
            material: "",
            pattern: "",
            cut: "",
            custom: ""
          });
        }

        renderFashionItems();
        renderSelectedFashion();
      });
    });
  }

  function optionHTML(options, value) {
    return `<option value="">Pilih atau biarkan kosong</option><option value="__custom__">Bebas / Tulis sendiri</option>` +
      options.map(item =>
        `<option value="${escapeHTML(item)}"
          ${value === item ? "selected" : ""}>
          ${escapeHTML(item)}
        </option>`
      ).join("");
  }

  function renderSelectedFashion() {
    const container = $("#selected-fashion");
    if (!container) return;

    if (!state.selectedFashion.length) {
      container.innerHTML = '<p class="muted">Belum ada pakaian dipilih.</p>';
      return;
    }

    container.innerHTML = state.selectedFashion.map((item, index) => `
      <div class="selected-item">
        <button class="remove-btn" type="button"
          data-remove-fashion="${index}">Hapus ×</button>
        <h4>${escapeHTML(item.name)}</h4>

        <label class="field-label">Warna</label>
        <select data-fashion-field="color" data-index="${index}">
          ${optionHTML(COLORS, item.color)}
        </select>
        <input type="text" data-fashion-custom-field="color" data-index="${index}"
          value="${escapeHTML(item.colorCustom || "")}" placeholder="Bebas / Tulis warna sendiri...">

        <label class="field-label">Bahan</label>
        <select data-fashion-field="material" data-index="${index}">
          ${optionHTML(MATERIALS, item.material)}
        </select>
        <input type="text" data-fashion-custom-field="material" data-index="${index}"
          value="${escapeHTML(item.materialCustom || "")}" placeholder="Bebas / Tulis bahan sendiri...">

        <label class="field-label">Motif</label>
        <select data-fashion-field="pattern" data-index="${index}">
          ${optionHTML(PATTERNS, item.pattern)}
        </select>
        <input type="text" data-fashion-custom-field="pattern" data-index="${index}"
          value="${escapeHTML(item.patternCustom || "")}" placeholder="Bebas / Tulis motif sendiri...">

        <label class="field-label">Potongan / Model</label>
        <select data-fashion-field="cut" data-index="${index}">
          ${optionHTML(getFashionCuts(item.name), item.cut)}
        </select>
        <input type="text" data-fashion-custom-field="cut" data-index="${index}"
          value="${escapeHTML(item.cutCustom || "")}" placeholder="Bebas / Tulis potongan atau model sendiri...">

        <label class="field-label">Detail tambahan pakaian ini</label>
        <input type="text"
          data-fashion-field="custom"
          data-index="${index}"
          value="${escapeHTML(item.custom)}"
          placeholder="Contoh: kancing depan, lengan panjang...">
      </div>
    `).join("");

    container.querySelectorAll("[data-remove-fashion]").forEach(button => {
      button.addEventListener("click", () => {
        state.selectedFashion.splice(Number(button.dataset.removeFashion), 1);
        renderFashionItems();
        renderSelectedFashion();
      });
    });

    container.querySelectorAll("[data-fashion-field]").forEach(field => {
      const update = () => {
        const item = state.selectedFashion[Number(field.dataset.index)];
        if (item) item[field.dataset.fashionField] = field.value === "__custom__" ? "" : field.value;
      };
      field.addEventListener("change", update);
    });
    container.querySelectorAll("[data-fashion-custom-field]").forEach(field => {
      field.addEventListener("input", () => {
        const item = state.selectedFashion[Number(field.dataset.index)];
        if (item) item[field.dataset.fashionCustomField + "Custom"] = field.value;
      });
    });
  }

  // ACCESSORIES
  function renderAccessories() {
    renderChoices(
      "#accessory-options",
      ACCESSORIES,
      state.selectedAccessories.map(x => x.name),
      name => {
        const index = state.selectedAccessories.findIndex(x => x.name === name);
        if (index >= 0) state.selectedAccessories.splice(index, 1);
        else state.selectedAccessories.push({
          name, color: "", material: "", detail: ""
        });
        renderAccessories();
        renderSelectedAccessories();
      }
    );
  }

  function renderSelectedAccessories() {
    const container = $("#selected-accessories");
    if (!container) return;

    if (!state.selectedAccessories.length) {
      container.innerHTML = '<p class="muted">Belum ada aksesori dipilih.</p>';
      return;
    }

    container.innerHTML = state.selectedAccessories.map((item, index) => `
      <div class="selected-item">
        <button class="remove-btn" data-remove-accessory="${index}"
          type="button">Hapus ×</button>
        <h4>${escapeHTML(item.name)}</h4>
        <label class="field-label">Warna</label>
        <select data-accessory-field="color" data-index="${index}">
          ${optionHTML(COLORS, item.color)}
        </select>
        <input type="text" data-accessory-custom-field="color" data-index="${index}"
          value="${escapeHTML(item.colorCustom || "")}" placeholder="Bebas / Tulis warna sendiri...">
        <label class="field-label">Bahan</label>
        <select data-accessory-field="material" data-index="${index}">
          ${optionHTML(getAccessoryMaterials(item.name), item.material)}
        </select>
        <input type="text" data-accessory-custom-field="material" data-index="${index}"
          value="${escapeHTML(item.materialCustom || "")}" placeholder="Bebas / Tulis bahan sendiri...">
        <label class="field-label">Model / Detail</label>
        <input data-accessory-field="detail" data-index="${index}"
          value="${escapeHTML(item.detail)}"
          placeholder="Contoh: ukuran, bentuk, model...">
      </div>
    `).join("");

    container.querySelectorAll("[data-remove-accessory]").forEach(button => {
      button.addEventListener("click", () => {
        state.selectedAccessories.splice(Number(button.dataset.removeAccessory), 1);
        renderAccessories();
        renderSelectedAccessories();
      });
    });

    container.querySelectorAll("[data-accessory-field]").forEach(field => {
      const update = () => {
        const item = state.selectedAccessories[Number(field.dataset.index)];
        if (item) item[field.dataset.accessoryField] = field.value === "__custom__" ? "" : field.value;
      };
      field.addEventListener("change", update);
    });
    container.querySelectorAll("[data-accessory-custom-field]").forEach(field => {
      field.addEventListener("input", () => {
        const item = state.selectedAccessories[Number(field.dataset.index)];
        if (item) item[field.dataset.accessoryCustomField + "Custom"] = field.value;
      });
    });
  }

  // POSE AND EXPRESSION
  function renderPose() {
    renderChoices("#pose-options", POSES, state.selectedPoses, value => {
      toggleArray(state.selectedPoses, value);
      renderPose();
    });

    renderChoices("#expression-options", EXPRESSIONS,
      state.selectedExpressions, value => {
        toggleArray(state.selectedExpressions, value);
        renderPose();
      });
  }

  // LOCATION
  function renderLocationCategories() {
    const container = $("#location-categories");
    if (!container) return;

    container.innerHTML = Object.keys(LOCATIONS).map(category => `
      <button type="button"
        class="category-card ${state.selectedLocationCategory === category ? "active" : ""}"
        data-location-category="${escapeHTML(category)}">
        ${escapeHTML(category)}
      </button>
    `).join("");

    container.querySelectorAll("[data-location-category]").forEach(button => {
      button.addEventListener("click", () => {
        state.selectedLocationCategory = button.dataset.locationCategory;
        state.selectedLocations = [];
        renderLocationCategories();
        renderLocationOptions();
      });
    });
  }

  function renderLocationOptions() {
    renderChoices(
      "#location-options",
      LOCATIONS[state.selectedLocationCategory],
      state.selectedLocations,
      value => {
        toggleArray(state.selectedLocations, value);
        renderLocationOptions();
      }
    );

    renderChoices(
      "#environment-options",
      ENVIRONMENTS,
      state.selectedEnvironment,
      value => {
        toggleArray(state.selectedEnvironment, value);
        renderLocationOptions();
      }
    );
  }

  // CAMERA
  function renderCamera() {
    const container = $("#camera-settings");
    if (!container) return;

    container.innerHTML = Object.entries(CAMERA_SETTINGS).map(([name, options], index) => `
      <div>
        <label class="field-label">${escapeHTML(name)}</label>
        <select data-camera="${index}">
          ${optionHTML(options, state.camera[name] || "")}
        </select>
        <input type="text" data-camera-custom="${index}"
          placeholder="Atau tulis sendiri..."
          style="margin-top:8px">
      </div>
    `).join("");

    container.querySelectorAll("[data-camera]").forEach(select => {
      select.addEventListener("change", () => {
        const name = Object.keys(CAMERA_SETTINGS)[Number(select.dataset.camera)];
        state.camera[name] = select.value;
      });
    });

    container.querySelectorAll("[data-camera-custom]").forEach(input => {
      input.addEventListener("input", () => {
        const name = Object.keys(CAMERA_SETTINGS)[Number(input.dataset.cameraCustom)];
        state.camera[name] = input.value;
      });
    });
  }

  // PROMPT SETTINGS
  function renderPromptSettings() {
    renderChoices("#instruction-options", INSTRUCTIONS, state.instructions, value => {
      toggleArray(state.instructions, value);
      renderPromptSettings();
    });

    renderChoices("#negative-options", NEGATIVES, state.negatives, value => {
      toggleArray(state.negatives, value);
      renderPromptSettings();
    });
  }

  // CHARACTER REFERENCE IMAGES
  function renderReferences() {
    const container = $("#reference-list");
    if (!container) return;

    if (!state.references.length) {
      container.innerHTML = '<p class="muted">Belum ada foto referensi tersimpan.</p>';
      return;
    }

    container.innerHTML = state.references.map((reference, index) => {
      const url = URL.createObjectURL(reference.image);
      return `
        <div class="selected-item">
          <img src="${url}" alt="Foto referensi"
            style="width:100%;max-width:180px;max-height:180px;object-fit:cover;border-radius:10px">
          <p>${escapeHTML(reference.name)}</p>
          <button class="remove-btn" type="button"
            data-delete-reference="${escapeHTML(reference.id)}">
            Hapus foto ×
          </button>
        </div>`;
    }).join("");

    container.querySelectorAll("[data-delete-reference]").forEach(button => {
      button.addEventListener("click", async () => {
        try {
          await AIStudioStorage.deleteReference(button.dataset.deleteReference);
          await loadReferences();
        } catch (error) {
          alert("Gagal menghapus foto: " + error.message);
        }
      });
    });
  }

  async function loadReferences() {
    try {
      state.references = await AIStudioStorage.getReferences();
      renderReferences();
    } catch (error) {
      console.error(error);
    }
  }

  async function handleReferenceUpload(event) {
    const files = Array.from(event.target.files || []);

    for (const file of files) {
      if (!file.type.startsWith("image/")) continue;

      if (file.size > 10 * 1024 * 1024) {
        alert("Ukuran foto maksimal 10 MB: " + file.name);
        continue;
      }

      try {
        await AIStudioStorage.saveReference(file);
      } catch (error) {
        alert("Gagal menyimpan foto: " + error.message);
      }
    }

    event.target.value = "";
    await loadReferences();
  }

  // PROMPT ASSEMBLER
  function buildMainPrompt(variation = 1, continuityNote = "") {
    const identity = getCharacterDescription();
    const identityLock = getIdentityLockPrompt();

    const clothing = state.selectedFashion.map(item => {
      const details = [
        item.color && `${item.color} color`,
        item.colorCustom && `${item.colorCustom} color`,
        item.material && `${item.material} fabric`,
        item.materialCustom && `${item.materialCustom} material`,
        item.pattern && `${item.pattern} pattern`,
        item.patternCustom && `${item.patternCustom} pattern`,
        item.cut && `${item.cut} cut`,
        item.cutCustom && `${item.cutCustom} cut/model`,
        item.custom
      ].filter(Boolean);

      return `${item.name}${details.length ? " with " + details.join(", ") : ""}`;
    });

    const accessories = state.selectedAccessories.map(item => {
      const details = [
        item.color && `${item.color} color`,
        item.colorCustom && `${item.colorCustom} color`,
        item.material && `${item.material} material`,
        item.materialCustom && `${item.materialCustom} material`,
        item.detail
      ].filter(Boolean);

      return `${item.name}${details.length ? " with " + details.join(", ") : ""}`;
    });

    const customPose = $("#custom-pose")?.value.trim();
    const customExpression = $("#custom-expression")?.value.trim();
    const customLocation = $("#custom-location")?.value.trim();
    const dailyActivity = $("#image-daily-activity")?.value.trim();

    const activityPrompt = dailyActivity ? `Daily activity: ${dailyActivity}. Show the character naturally performing this everyday activity in a believable environment.` : "";

    const camera = Object.entries(state.camera)
      .filter(([, value]) => value)
      .map(([name, value]) => `${name}: ${value}`);
    const selectedShot = state.camera["Jarak Pengambilan"] || "";
    const framingInstructions = {
      "Sangat dekat (detail ekstrem)": "EXTREME CLOSE-UP: tampilkan hanya detail wajah atau bagian subjek yang sangat dekat; jangan tampilkan seluruh badan.",
      "Close-up (wajah)": "CLOSE-UP: wajah memenuhi sebagian besar bingkai, dengan sedikit bagian bahu yang terlihat.",
      "Setengah dekat (dada ke atas)": "MEDIUM CLOSE-UP: tampilkan subjek dari dada bagian atas ke atas; wajah tetap menjadi fokus utama.",
      "Sedang (pinggang ke atas)": "MEDIUM SHOT: tampilkan subjek dari pinggang ke atas; kedua bahu dan badan bagian atas terlihat jelas.",
      "Sedang lebar (paha ke atas)": "MEDIUM-FULL SHOT: tampilkan subjek dari sekitar pertengahan paha ke atas dengan ruang yang cukup di sekitar tubuh.",
      "Seluruh badan": "FULL-BODY LONG SHOT: tampilkan seluruh tubuh dari puncak kepala sampai telapak kedua kaki. Jangan potong kepala, tangan, kaki, lutut, pergelangan, atau telapak kaki. Kamera harus cukup jauh dan sisakan ruang di atas kepala serta di bawah kaki.",
      "Jarak jauh (seluruh badan)": "WIDE SHOT: tampilkan seluruh tubuh dari kepala sampai kaki beserta lingkungan sekitar yang cukup luas; ukuran subjek lebih kecil di dalam bingkai.",
      "Jarak sangat jauh (lingkungan luas)": "EXTREME WIDE SHOT: tampilkan lingkungan yang sangat luas dengan seluruh tubuh subjek tetap terlihat dari kepala sampai kaki.",
      "Bidikan detail": "DETAIL SHOT: fokus dekat pada objek, pakaian, atau detail tubuh tertentu; bukan komposisi seluruh badan."
    };
    const cyclePhase = $("#image-cycle-phase")?.value || "";
    const cycleData = IMAGE_CYCLE_PHASES[cyclePhase];
    const cycleActivity = $("#image-cycle-activity")?.value || "";

    const parts = [
      `Create a high-quality photorealistic image of the following fictional adult character: ${identity}.`,
      identityLock,
      continuityNote,
      activityPrompt,
      $("#photorealism-enhance")?.checked ? PHOTOGRAPHIC_REALISM_PROMPT : "",
      cycleData ? `Fictional menstrual-cycle context: ${cyclePhase}. ${cycleData.description} Mood and visual direction: ${cycleData.mood}. This is a creative narrative choice, not a medical prediction; do not assume every person experiences the same symptoms.` : "",
      cycleActivity ? `Suggested character activity: ${cycleActivity}. Depict this activity naturally and consistently with the selected pose, expression and setting.` : "",
      clothing.length ? `Selected outfit: ${clothing.join("; ")}.` : "",
      accessories.length ? `Accessories: ${accessories.join("; ")}.` : "",
      state.selectedPoses.length || customPose
        ? `Body pose: ${[...state.selectedPoses, customPose].filter(Boolean).join(", ")}.` : "",
      state.selectedExpressions.length || customExpression
        ? `Facial expression: ${[...state.selectedExpressions, customExpression].filter(Boolean).join(", ")}.` : "",
      state.selectedLocations.length || customLocation
        ? `Location: ${[...state.selectedLocations, customLocation].filter(Boolean).join(", ")}.` : "",
      state.selectedEnvironment.length
        ? `Environment and atmosphere: ${state.selectedEnvironment.join(", ")}.` : "",
      camera.length ? `Photography settings: ${camera.join("; ")}.` : "",
      selectedShot && framingInstructions[selectedShot]
        ? `MANDATORY CAMERA DISTANCE AND COMPOSITION: ${framingInstructions[selectedShot]} This selected shot size is a strict framing requirement and overrides stylistic composition preferences. Do not substitute a closer or tighter crop.`
        : selectedShot ? `MANDATORY CAMERA DISTANCE: use the user-selected framing "${selectedShot}" exactly; do not crop closer than requested.` : "",
      state.instructions.length
        ? `Additional instructions: ${state.instructions.join("; ")}.` : "",
      $("#custom-instructions")?.value.trim() || "",
      `Variation ${variation}: use a distinct photographic composition while preserving the exact same character identity and all selected outfit details.`
    ];

    return parts.filter(Boolean).join("\n\n");
  }

  function buildNegativePrompt() {
    const custom = $("#custom-negative")?.value.trim();

    const realismNegatives = $("#photorealism-enhance")?.checked
      ? [
          "plastic-looking skin",
          "waxy or excessively smoothed skin",
          "artificial facial symmetry",
          "unnatural eye reflections",
          "stiff mannequin-like pose",
          "overprocessed beauty-filter appearance",
          "inconsistent lighting or shadows",
          "unrealistic fabric texture"
        ]
      : [];

    return [
      ...state.negatives,
      ...realismNegatives,
      custom
    ].filter(Boolean).join(", ");
  }

  function getStoryContinuityNote() {
    const previous = state.storySlides[state.storySlides.length - 1];
    if (!previous) return "";
    return [
      "CONTINUOUS IMAGE STORY — THIS IS THE NEXT STILL IMAGE IN THE SAME STORY.",
      `Previous slide: ${previous.number}. Previous activity: ${previous.activity || "not specified"}.`,
      `Previous scene: ${previous.location || "not specified"}. Previous outfit: ${previous.outfit || "keep the established outfit"}.`,
      "Continue from the exact moment after the previous image. Preserve the same adult character identity, face, hairstyle, body proportions, outfit, accessories, location continuity, time of day, lighting direction, and important props unless the new selected activity clearly requires a plausible transition.",
      "Do not recreate the previous pose or repeat the previous action. Show the newly selected activity as the next chronological moment, with a natural transition in body position and hand placement. Keep all unchanged details consistent."
    ].join(" ");
  }

  function renderStoryTimeline() {
    const container = $("#image-story-timeline");
    if (!container) return;
    if (!state.storySlides.length) {
      container.innerHTML = '<p class="muted">Belum ada slide. Pilih aktivitas, lalu buat prompt pertama.</p>';
      return;
    }
    container.innerHTML = state.storySlides.map(slide => `
      <article class="story-slide">
        <strong>Slide ${slide.number}: ${escapeHTML(slide.activity || "Aktivitas tidak ditentukan")}</strong>
        <p>${escapeHTML([slide.location, slide.outfit].filter(Boolean).join(" · ") || "Detail adegan mengikuti prompt.")}</p>
        <button class="secondary-btn" type="button" data-copy-story="${slide.number}">Salin prompt slide</button>
      </article>
    `).join("");
    container.querySelectorAll("[data-copy-story]").forEach(button => {
      button.addEventListener("click", () => {
        const slide = state.storySlides.find(item => item.number === Number(button.dataset.copyStory));
        if (slide) copyText(slide.prompt);
      });
    });
  }

  function startNewImageStory() {
    if (state.storySlides.length && !confirm("Mulai cerita baru? Riwayat slide cerita saat ini akan dihapus.")) return;
    state.storySlides = [];
    state.generatedPrompts = [];
    renderStoryTimeline();
    renderPromptResults();
    saveStudioState();
  }

  function generatePrompts() {
    const count = Number($("#variation-count")?.value || 1);
    const continuityNote = getStoryContinuityNote();
    state.generatedPrompts = Array.from({ length: count }, (_, index) => ({
      number: index + 1,
      main: buildMainPrompt(index + 1, continuityNote),
      negative: buildNegativePrompt()
    }));

    const activity = $("#image-daily-activity")?.value.trim() || "";
    const location = [state.selectedLocations.join(", "), $("#custom-location")?.value.trim()].filter(Boolean).join(", ");
    const outfit = state.selectedFashion.map(item => item.name).filter(Boolean).join(", ");
    const firstPrompt = state.generatedPrompts[0];
    state.storySlides.push({
      number: state.storySlides.length + 1,
      activity,
      location,
      outfit,
      prompt: firstPrompt.main,
      negative: firstPrompt.negative,
      createdAt: new Date().toISOString()
    });

    renderPromptResults();
    renderStoryTimeline();
    saveStudioState();
  }

  function renderPromptResults() {
    const container = $("#prompt-results");
    if (!container) return;

    container.innerHTML = state.generatedPrompts.map(prompt => `
      <div class="prompt-card">
        <h3>Variasi ${prompt.number} — Prompt Utama</h3>
        <textarea readonly>${escapeHTML(prompt.main)}</textarea>
        <button class="secondary-btn" type="button"
          data-copy-main="${prompt.number}">Salin Prompt Utama</button>

        <h3 style="margin-top:18px">Negative Prompt</h3>
        <textarea readonly>${escapeHTML(prompt.negative)}</textarea>
        <button class="secondary-btn" type="button"
          data-copy-negative="${prompt.number}">Salin Negative Prompt</button>
      </div>
    `).join("");

    container.querySelectorAll("[data-copy-main]").forEach(button => {
      button.addEventListener("click", () => {
        const prompt = state.generatedPrompts[Number(button.dataset.copyMain) - 1];
        copyText(prompt.main);
      });
    });

    container.querySelectorAll("[data-copy-negative]").forEach(button => {
      button.addEventListener("click", () => {
        const prompt = state.generatedPrompts[Number(button.dataset.copyNegative) - 1];
        copyText(prompt.negative);
      });
    });
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      alert("Prompt berhasil disalin.");
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
      alert("Prompt berhasil disalin.");
    }
  }

  function downloadPrompts() {
    if (!state.generatedPrompts.length) {
      alert("Buat prompt terlebih dahulu.");
      return;
    }

    const content = state.generatedPrompts.map(prompt =>
      `VARIASI ${prompt.number}\n\nPROMPT UTAMA\n${prompt.main}\n\nNEGATIVE PROMPT\n${prompt.negative}`
    ).join("\n\n====================================\n\n");

    const blob = new Blob([content], {
      type: "text/plain;charset=utf-8"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "AI-Image-Studio-Prompts.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  // NAVIGATION
  function setupNavigation() {
    document.querySelectorAll(".nav-btn").forEach(button => {
      button.addEventListener("click", () => {
        document.querySelectorAll(".nav-btn").forEach(x =>
          x.classList.remove("active")
        );
        document.querySelectorAll(".workspace-section").forEach(x =>
          x.classList.remove("active")
        );

        button.classList.add("active");
        const target = document.getElementById(button.dataset.target);
        if (target) target.classList.add("active");
      });
    });
  }


  function buildWardrobeTransferPayload() {
    return {
      format: "ai-studio-wardrobe",
      version: 1,
      exportedAt: new Date().toISOString(),
      clothing: [],
      accessories: []
    };
  }

  function downloadWardrobeTransfer(clothing, accessories) {
    const payload = buildWardrobeTransferPayload();
    payload.clothing = clothing.map(item => ({
      name: item.name || item.type || "",
      color: item.color || "", colorCustom: item.colorCustom || "",
      material: item.material || "", materialCustom: item.materialCustom || "",
      pattern: item.pattern || "", patternCustom: item.patternCustom || "",
      cut: item.cut || "", cutCustom: item.cutCustom || "",
      custom: item.custom || ""
    }));
    payload.accessories = accessories.map(item => ({
      name: item.name || item.type || "",
      type: item.type || item.name || "",
      color: item.color || "", colorCustom: item.colorCustom || "",
      material: item.material || "", materialCustom: item.materialCustom || "",
      detail: item.detail || "", shape: item.shape || "", shapeCustom: item.shapeCustom || "",
      size: item.size || "", sizeCustom: item.sizeCustom || "",
      model: item.model || "", modelCustom: item.modelCustom || ""
    }));
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "ai-studio-pengaturan-pakaian.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function readWardrobeTransfer(file, onImport) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result || ""));
        if (data.format !== "ai-studio-wardrobe" || data.version !== 1 ||
            !Array.isArray(data.clothing) || !Array.isArray(data.accessories)) {
          throw new Error("Format file tidak dikenali atau versinya tidak didukung.");
        }
        onImport(data);
      } catch (error) {
        alert("Gagal mengimpor pengaturan: " + error.message);
      }
    };
    reader.onerror = () => alert("File tidak dapat dibaca.");
    reader.readAsText(file);
  }


  function initWardrobeTransfer() {
    $("#export-wardrobe")?.addEventListener("click", () => {
      downloadWardrobeTransfer(state.selectedFashion, state.selectedAccessories);
    });
    $("#import-wardrobe")?.addEventListener("change", event => {
      const file = event.target.files?.[0];
      readWardrobeTransfer(file, data => {
        state.selectedFashion = data.clothing.filter(x => x && x.name).map(x => ({...x}));
        state.selectedAccessories = data.accessories.filter(x => x && (x.name || x.type)).map(x => ({
          ...x, name: x.name || x.type, detail: x.detail || [x.shape, x.size, x.model].filter(Boolean).join(", ")
        }));
        renderFashionItems();
        renderSelectedFashion();
        renderAccessories();
        renderSelectedAccessories();
        saveStudioState();
        alert("Pengaturan pakaian dan aksesori berhasil diimpor.");
      });
      event.target.value = "";
    });
  }

  // START APPLICATION
  function init() {
    if (typeof FASHION_DATABASE === "undefined" ||
        typeof CHARACTER_PROFILE === "undefined" ||
        typeof AIStudioStorage === "undefined") {
      alert("File database bersama belum berhasil dimuat. Periksa lokasi file dan urutan script.");
      return;
    }

    restoreStudioState();
    renderCharacter();
    renderFashionCategories();
    renderFashionItems();
    renderSelectedFashion();

    renderAccessories();
    renderSelectedAccessories();

    renderPose();
    renderLocationCategories();
    renderLocationOptions();
    renderCamera();
    renderPromptSettings();
    renderImageCycleOptions();
    renderStoryTimeline();
    $("#image-cycle-phase")?.addEventListener("change", renderImageCycleOptions);
    $("#new-image-story")?.addEventListener("click", startNewImageStory);

    setupNavigation();
    initWardrobeTransfer();

    $("#reference-upload")?.addEventListener("change", handleReferenceUpload);
    $("#generate-prompt")?.addEventListener("click", generatePrompts);
    $("#download-txt")?.addEventListener("click", downloadPrompts);

    $("#copy-all")?.addEventListener("click", () => {
      if (!state.generatedPrompts.length) {
        alert("Buat prompt terlebih dahulu.");
        return;
      }

      const all = state.generatedPrompts.map(p =>
        `VARIASI ${p.number}\nPROMPT UTAMA\n${p.main}\nNEGATIVE PROMPT\n${p.negative}`
      ).join("\n\n");

      copyText(all);
    });

    // Simpan seluruh perubahan setelah handler komponen selesai berjalan.
    document.addEventListener("input", saveStudioState);
    document.addEventListener("change", saveStudioState);
    document.addEventListener("click", saveStudioState);
    saveStudioState();
    loadReferences();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
