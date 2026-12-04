/**
 * Seeds categories and subcategories that fit Egyptian meme culture.
 *
 *   npm run seed:egypt
 *
 * Safe to run more than once: rows are inserted, or updated in place if the ID
 * already exists. Nothing is deleted. The app's built-in sample categories only
 * get an Arabic name filled in where theirs is still the English text.
 */
import pool, { initializeDatabase } from "../db/mysql.js";

interface SeedSubcategory {
  id: string;
  name: string;
  nameAr: string;
}

interface SeedCategory {
  id: string;
  name: string;
  nameAr: string;
  icon: string;
  subcategories: SeedSubcategory[];
}

export const egyptCategories: SeedCategory[] = [
  {
    id: "eg-cinema",
    name: "Egyptian Movies",
    nameAr: "أفلام مصرية",
    icon: "🎬",
    subcategories: [
      { id: "eg-cinema-adel-imam", name: "Adel Imam", nameAr: "عادل إمام" },
      { id: "eg-cinema-heneidy", name: "Mohamed Heneidy", nameAr: "محمد هنيدي" },
      { id: "eg-cinema-helmy", name: "Ahmed Helmy", nameAr: "أحمد حلمي" },
      { id: "eg-cinema-el-limby", name: "El-Limby (Mohamed Saad)", nameAr: "اللمبي - محمد سعد" },
      { id: "eg-cinema-comedy-2000s", name: "2000s Comedies", nameAr: "كوميديا الألفينات" },
      { id: "eg-cinema-black-white", name: "Black & White Classics", nameAr: "أفلام الأبيض والأسود" },
    ],
  },
  {
    id: "eg-series",
    name: "Series & TV",
    nameAr: "مسلسلات وتلفزيون",
    icon: "📺",
    subcategories: [
      { id: "eg-series-ramadan", name: "Ramadan Series", nameAr: "مسلسلات رمضان" },
      { id: "eg-series-sitcoms", name: "Sitcoms", nameAr: "مسلسلات كوميدي" },
      { id: "eg-series-ads", name: "Ramadan Ads", nameAr: "إعلانات رمضان" },
      { id: "eg-series-talk-shows", name: "Talk Shows", nameAr: "برامج التوك شو" },
      { id: "eg-series-old-cartoons", name: "Old Cartoons & Fawazeer", nameAr: "كرتون وفوازير زمان" },
    ],
  },
  {
    id: "eg-football",
    name: "Egyptian Football",
    nameAr: "الكورة المصرية",
    icon: "⚽",
    subcategories: [
      { id: "eg-football-ahly", name: "Al Ahly", nameAr: "الأهلي" },
      { id: "eg-football-zamalek", name: "Zamalek", nameAr: "الزمالك" },
      { id: "eg-football-derby", name: "Cairo Derby", nameAr: "ماتش القمة" },
      { id: "eg-football-national-team", name: "National Team", nameAr: "المنتخب" },
      { id: "eg-football-salah", name: "Mohamed Salah", nameAr: "محمد صلاح" },
      { id: "eg-football-commentators", name: "Commentators", nameAr: "المعلقين" },
    ],
  },
  {
    id: "eg-daily-life",
    name: "Daily Life",
    nameAr: "الحياة اليومية",
    icon: "🏙️",
    subcategories: [
      { id: "eg-daily-traffic", name: "Traffic & Microbus", nameAr: "الزحمة والميكروباص" },
      { id: "eg-daily-prices", name: "Prices & Salary", nameAr: "الأسعار والمرتب" },
      { id: "eg-daily-work", name: "Work & Government Offices", nameAr: "الشغل والمصالح الحكومية" },
      { id: "eg-daily-family", name: "Family & Egyptian Moms", nameAr: "العيلة والأم المصرية" },
      { id: "eg-daily-weather", name: "Summer Heat & Weather", nameAr: "الحر والجو" },
      { id: "eg-daily-neighbors", name: "Neighbors & the Building", nameAr: "الجيران والعمارة" },
    ],
  },
  {
    id: "eg-school",
    name: "School & University",
    nameAr: "المدرسة والجامعة",
    icon: "📚",
    subcategories: [
      { id: "eg-school-thanaweya", name: "Thanaweya Amma", nameAr: "الثانوية العامة" },
      { id: "eg-school-exams", name: "Exams", nameAr: "الامتحانات" },
      { id: "eg-school-tutoring", name: "Private Lessons", nameAr: "الدروس الخصوصية" },
      { id: "eg-school-results", name: "Results", nameAr: "النتيجة" },
      { id: "eg-school-university", name: "University Life", nameAr: "الحياة الجامعية" },
    ],
  },
  {
    id: "eg-occasions",
    name: "Holidays & Occasions",
    nameAr: "المناسبات والأعياد",
    icon: "🎉",
    subcategories: [
      { id: "eg-occasions-ramadan", name: "Ramadan", nameAr: "رمضان" },
      { id: "eg-occasions-eid", name: "Eid", nameAr: "العيد" },
      { id: "eg-occasions-sham-el-nessim", name: "Sham El-Nessim", nameAr: "شم النسيم" },
      { id: "eg-occasions-weddings", name: "Weddings", nameAr: "الأفراح" },
      { id: "eg-occasions-new-year", name: "New Year", nameAr: "رأس السنة" },
    ],
  },
  {
    id: "eg-reactions",
    name: "Egyptian Reactions",
    nameAr: "ردود أفعال مصرية",
    icon: "😂",
    subcategories: [
      { id: "eg-reactions-laughing", name: "Laughing", nameAr: "ضحك" },
      { id: "eg-reactions-shock", name: "Shock", nameAr: "صدمة" },
      { id: "eg-reactions-sarcasm", name: "Sarcasm", nameAr: "تريقة" },
      { id: "eg-reactions-angry", name: "Angry", nameAr: "عصبية" },
      { id: "eg-reactions-sad", name: "Sad", nameAr: "نكد" },
      { id: "eg-reactions-approval", name: "Approval", nameAr: "تمام وعاش" },
    ],
  },
  {
    id: "eg-stickers",
    name: "WhatsApp Stickers",
    nameAr: "ستيكرات واتساب",
    icon: "💬",
    subcategories: [
      { id: "eg-stickers-good-morning", name: "Good Morning", nameAr: "صباح الخير" },
      { id: "eg-stickers-good-night", name: "Good Night", nameAr: "تصبح على خير" },
      { id: "eg-stickers-friday", name: "Friday Greetings", nameAr: "جمعة مباركة" },
      { id: "eg-stickers-family-group", name: "Family Group", nameAr: "جروب العيلة" },
      { id: "eg-stickers-quick-replies", name: "Quick Replies", nameAr: "ردود سريعة" },
    ],
  },
  {
    id: "eg-food",
    name: "Egyptian Food",
    nameAr: "الأكل المصري",
    icon: "🍲",
    subcategories: [
      { id: "eg-food-koshari", name: "Koshari", nameAr: "كشري" },
      { id: "eg-food-ful-taameya", name: "Ful & Taameya", nameAr: "فول وطعمية" },
      { id: "eg-food-mahshi", name: "Mahshi", nameAr: "محشي" },
      { id: "eg-food-feteer", name: "Feteer", nameAr: "فطير" },
      { id: "eg-food-street", name: "Street Food", nameAr: "أكل الشارع" },
    ],
  },
  {
    id: "eg-music",
    name: "Music & Songs",
    nameAr: "الأغاني والمزيكا",
    icon: "🎤",
    subcategories: [
      { id: "eg-music-mahraganat", name: "Mahraganat", nameAr: "مهرجانات" },
      { id: "eg-music-tarab", name: "Classic Tarab", nameAr: "طرب زمان" },
      { id: "eg-music-pop", name: "Egyptian Pop", nameAr: "بوب مصري" },
      { id: "eg-music-shaabi", name: "Shaabi", nameAr: "شعبي" },
    ],
  },
  {
    id: "eg-trends",
    name: "Social Media Trends",
    nameAr: "ترندات السوشيال",
    icon: "🔥",
    subcategories: [
      { id: "eg-trends-facebook", name: "Facebook", nameAr: "فيسبوك" },
      { id: "eg-trends-tiktok", name: "TikTok", nameAr: "تيك توك" },
      { id: "eg-trends-x", name: "X (Twitter)", nameAr: "إكس - تويتر" },
      { id: "eg-trends-this-week", name: "This Week's Trend", nameAr: "ترند الأسبوع" },
    ],
  },
];

/** Arabic names for the app's built-in sample categories (see server.ts). */
const defaultArabicNames: { categories: Record<string, string>; subcategories: Record<string, string> } = {
  categories: {
    "classic": "كلاسيك",
    "reactions": "ردود أفعال",
    "whatsapp": "ستيكرات",
    "videos": "فيديوهات",
    "sports": "رياضة",
    "trending": "الأكثر رواجًا",
  },
  subcategories: {
    "drake": "دريك",
    "distracted": "الحبيب المشتت",
    "expanding-brain": "العقل المتطور",
    "happy": "سعيد",
    "sad": "حزين",
    "angry": "غاضب",
    "shocked": "مصدوم",
    "greetings": "تحيات",
    "celebrations": "احتفالات",
    "daily": "يوميات",
    "short": "مقاطع قصيرة",
    "compilations": "تجميعات",
    "football": "كرة القدم",
    "basketball": "كرة السلة",
    "esports": "الرياضات الإلكترونية",
  },
};

async function seed() {
  await initializeDatabase();

  let categoryCount = 0;
  let subcategoryCount = 0;

  for (const category of egyptCategories) {
    await pool.query(
      `INSERT INTO categories (id, name, nameAr, icon) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name), nameAr = VALUES(nameAr), icon = VALUES(icon)`,
      [category.id, category.name, category.nameAr, category.icon],
    );
    categoryCount++;

    for (const sub of category.subcategories) {
      await pool.query(
        `INSERT INTO subcategories (id, category_id, name, nameAr) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE category_id = VALUES(category_id), name = VALUES(name), nameAr = VALUES(nameAr)`,
        [sub.id, category.id, sub.name, sub.nameAr],
      );
      subcategoryCount++;
    }
  }

  // Translate the built-in sample categories, but only where the Arabic name
  // is still a copy of the English one, so names edited in admin are kept.
  let translated = 0;
  for (const [table, names] of [
    ["categories", defaultArabicNames.categories],
    ["subcategories", defaultArabicNames.subcategories],
  ] as const) {
    for (const [id, nameAr] of Object.entries(names)) {
      const [result] = (await pool.query(`UPDATE ${table} SET nameAr = ? WHERE id = ? AND nameAr = name`, [
        nameAr,
        id,
      ])) as [{ affectedRows: number }, unknown];
      translated += result.affectedRows;
    }
  }

  console.log(`✅ Egypt seed done: ${categoryCount} categories, ${subcategoryCount} subcategories.`);
  console.log(`✅ Arabic names added to ${translated} built-in categories/subcategories.`);
}

seed()
  .catch((error) => {
    console.error("❌ Egypt seed failed:", error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
