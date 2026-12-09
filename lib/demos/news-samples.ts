/**
 * Sample articles for the AI News Detector demo, from the held-out test split of the team's dataset
 * (the model never trained on them). The human-written one is the opening of a Kompas article, linked.
 */
export type NewsSample = { id: string; label: "AI" | "Human"; title: string; text: string; source?: { name: string; url: string } };

export const NEWS_SAMPLES: NewsSample[] = [
  {
    "id": "ai-health",
    "label": "AI",
    "title": "8 Larangan Krusial untuk Penderita Batu Ginjal: Hindari Agar Tak Kambuh",
    "text": "8 Larangan Krusial untuk Penderita Batu Ginjal: Hindari Agar Tak Kambuh\r\nBatu ginjal serang 1 dari 10 orang dewasa, picu nyeri hebat seperti disayat pisau. Dokter urologi dari RSCM ingatkan 8 pantangan wajib hindari agar batu tak numpuk lagi, bantu ginjal sehat optimal.\r\nKurangi garam berlebih: Natrium tingkatkan kalsium urine, batu oksalat naik 50%. Batasi <2.300 mg/hari; hindari mie instan, keripik, abon—ganti rempah alami.\r\nJauhi minuman manis bersoda: Asam fosfat kolakan batu; cola sehari tingkatkan risiko 23%. Ganti air putih 3 liter/hari, tambah lemon encer (citrat larut batu).\r\nBatasi protein hewani merah: Daging sapi/kambing tinggi purin picu asam urat kristal. Maksimal 100g/hari; pilih ayam/telur, tambah tahu-tempe.\r\nHindari sayur oksalat tinggi: Bayam, kangkung, coklat kumpul kalsium urine. Rebus dulu kurangi 30-50%, atau ganti brokoli/kolplay.\r\nStop alkohol dan kopi berlebih: Alkohol dehidrasi, kopi >3 gelas/hari tingkatkan kalsium ekskresi. Batasi 1-2 cangkir, alkohol nol.\r\nJangan tahan pipis: Urine mengendap picu kristal. Buang air kecil tiap 3 jam, bahkan malam hari.\r\nKurangi suplemen kalsium tak diresep: Kalsium berlebih dari pil susu batu oksalat. Ambil makanan alami seperti yogurt rendah lemak.\r\nHindari puasa ekstrem/diet yo-yo: Dehidrasi dan asam urine naik. Makan teratur, sahur berbuka seimbang.\r\nPantangan ini dasar pencegahan; tipe batu (kalsium, asam urat, struvit) butuh tes urine/analisis batu. Minum air jahe hangat atau jus cranberry bantu larut. Olahraga ringan 30 menit/hari kurangi risiko 40%.\r\nKasus sukses: pasien 45 tahun turun berat 10kg, patuh pantang, bebas batu 2 tahun. Konsultasi dokter rutin, USG tahunan wajib.\r\nPatuhi 8 ini, ginjal aman—hidup bebas nyeri. Bagikan info, cegah silent killer!"
  },
  {
    "id": "kompas",
    "label": "Human",
    "title": "Setelah 3 Tahun Dinantikan, Yumi's Cells 3 Dipastikan Tayang April 2026",
    "text": "Setelah 3 Tahun Dinantikan, Yumi's Cells 3 Dipastikan Tayang April 2026\r\nSerial original TVING Yumi's Cells 3 telah merilis poster teaser pertamanya! Yumi's Cells 3 kembali setelah tiga tahun sejak penayangan musim sebelumnya.  Poster teaser tersebut langsung menarik perhatian dengan senyum Yumi yang menggemaskan dan berseri-seri. \"Sudah lama—perasaan lembut dan luluh di hatiku ini,\" tertulis di poster menandai dimulainya kisah baru yang sekali lagi akan mengguncang desa tempat sel-sel Yumi berada.\r\nDalam poster terlihat Sel Cinta, yang memainkan peran utama musim lalu, hingga Sel Penulis serta sel-sel lain yang menggemaskan.",
    "source": {
      "name": "Kompas",
      "url": "https://www.kompas.com/hype/read/2026/03/11/110037866/setelah-3-tahun-dinantikan-yumis-cells-3-dipastikan-tayang-april-2026"
    }
  },
  {
    "id": "ai-food",
    "label": "AI",
    "title": "Kolang-Kaling: Manfaat Luar Biasa untuk Tulang dan Kesehatan, Bukan Hanya Camilan Lebaran!",
    "text": "Kolang-Kaling: Manfaat Luar Biasa untuk Tulang dan Kesehatan, Bukan Hanya Camilan Lebaran!\r\nKolang-kaling—buah kolang kaling dari pohon aren—sering jadi pelengkap es cendol atau rujak Lebaran, tapi benarkah bagus tulang? Ahli gizi IPB konfirmasi: iya! Kaya kalsium 50mg/100g (10% AKG harian), magnesium 20mg, dan fosfor 40mg yang sinergi kuatkan tulang rapuh, cegah osteoporosis. Satu porsi 150g beri 75mg kalsium, setara segelas susu rendah lemak.\r\nNutrisi lengkap: serat 2g/100g bantu cerna lancar pasca berbuka berat; kalori rendah 60kcal, cocok diet; antioksidan polifenol lawan radikal bebas. Rendah gula alami (5g), tak picu diabetes. Studi Journal of Food Science temukan ekstrak kolang-kaling tingkatkan densitas tulang tikus 15%.\r\nManfaat lain: hidrasi 80% air, redakan sembelit puasa; kalium 200mg stabilkan tekanan darah; vitamin C 5mg boost imun. Lansia untung cegah patah tulang pinggul; remaja dukung pertumbuhan.\r\nCara konsumsi: rebus segar 30 menit hingga kenyal, siram sirup gula merah + es batu. Variasi: salad rujak, puding, atau campur yogurt. Pilih kolang mentah putih bersih, hindari kaleng tinggi gula/natrium.\r\nHati-hati: diabetes batasi porsi karena manis alami; alergi aren jarang tapi waspadai gatal. Cuci bersih cegah kontaminasi.\r\nKolang-kaling lokal murah (Rp15.000/kg) saingi suplemen kalsium mahal. Tradisi Nusantara terbukti ilmiah—nikmati Lebaran sehat!"
  }
];
