
/*
 * AI STUDIO - MASTER FASHION DATABASE
 * 10 kategori, 116 jenis pakaian.
 * Digunakan bersama oleh Image Studio dan Video Studio.
 */

const FASHION_DATABASE = {
  "Atasan": [
    "Kaos basic",
    "Kaos oversized",
    "Crop top",
    "Blus ruffle",
    "Blus peplum",
    "Blus off-shoulder",
    "Blus puff sleeve",
    "Kemeja formal",
    "Kemeja oversized",
    "Kemeja flanel",
    "Tunik",
    "Sweater",
    "Turtleneck",
    "Tank top",
    "Camisole",
    "Kemben (tube top)"
  ],

  "Bawahan": [
    "Celana skinny jeans",
    "Celana straight jeans",
    "Celana boyfriend jeans",
    "Celana baggy jeans",
    "Celana kulot",
    "Celana palazzo",
    "Celana bahan (trousers)",
    "Celana chinos",
    "Celana cargo",
    "Celana pendek",
    "Skort",
    "Rok mini",
    "Rok midi",
    "Rok maxi",
    "Rok A-line",
    "Rok span / pensil",
    "Rok plisket",
    "Rok lilit",
    "Legging",
    "Celana jogger"
  ],

  "Dress & Setelan": [
    "Mini dress",
    "Midi dress",
    "Maxi dress",
    "Shirt dress",
    "Wrap dress",
    "Bodycon dress",
    "Gamis",
    "Abaya",
    "Kaftan",
    "Cocktail dress",
    "Evening gown",
    "Jumpsuit",
    "Playsuit (romper)",
    "Overall",
    "One set (setelan atasan dan bawahan)"
  ],

  "Outer / Luaran": [
    "Blazer formal",
    "Blazer oversized",
    "Crop blazer",
    "Cardigan rajut",
    "Crop cardigan",
    "Long cardigan",
    "Jaket denim",
    "Jaket bomber",
    "Jaket kulit",
    "Jaket varsity",
    "Jaket puffer",
    "Hoodie",
    "Crewneck",
    "Trench coat",
    "Wool coat",
    "Vest (rompi)",
    "Bolero",
    "Kimono outer"
  ],

  "Kategori Khusus": [
    "Kebaya",
    "Baju kurung",
    "Sports bra",
    "Yoga pants",
    "Running shorts",
    "Daster",
    "Piyama",
    "Loungewear"
  ],

  "Bra & Atasan Dalam": [
    "T-shirt bra",
    "Push-up bra",
    "Wireless bra",
    "Bralette",
    "Strapless bra",
    "Nursing bra",
    "Minimizer bra",
    "Adhesive bra / nipple cover",
    "Kamisol dalaman",
    "Tank top dalaman",
    "Manset"
  ],

  "Celana Dalam / Panties": [
    "Briefs",
    "Hipster",
    "Bikini panties",
    "Boyshorts",
    "Seamless panties",
    "High-waist panties",
    "Thong",
    "G-string",
    "Period panties"
  ],

  "Pembentuk Tubuh & Pelengkap": [
    "Bodysuit",
    "Korset (corset)",
    "Waist trainer",
    "Shapewear / celana pelangsing (control shorts)",
    "Slip dress / rok dalaman (petticoat)",
    "Legging dalaman",
    "Celana pendek dalaman (safety shorts / cycling shorts)"
  ],

  "Baju Renang / Kolam Renang": [
    "Baju renang one-piece",
    "Baju renang two-piece",
    "Tankini",
    "Swim dress",
    "Baju renang lengan panjang",
    "Rash guard dan celana renang",
    "Setelan renang muslimah"
  ],

  "Pakaian Tidur & Lingerie": [
    "Babydoll",
    "Chemise",
    "Teddy",
    "Negligee",
    "Kimono tidur"
  ]
};

// Memastikan jumlah database sesuai spesifikasi.
const TOTAL_FASHION_ITEMS = Object.values(FASHION_DATABASE)
  .reduce((total, items) => total + items.length, 0);

// Mengekspos database agar dapat digunakan lintas halaman dan repositori.
if (typeof window !== "undefined") {
  window.FASHION_DATABASE = FASHION_DATABASE;
  window.TOTAL_FASHION_ITEMS = TOTAL_FASHION_ITEMS;
}

if (TOTAL_FASHION_ITEMS !== 116) {
  throw new Error(
    `Database pakaian tidak sesuai. Ditemukan ${TOTAL_FASHION_ITEMS} item.`
  );
}
