// Product categories the offline engine recognises, with scenes and stock-footage search terms
// in English, Arabic and Moroccan Darija. Used by the template engine only.

export const CATEGORIES = {
  skincare: {
    match: /skin|serum|cream|moistur|face|acne|glow|spf|sunscreen|wrinkle|spot|cleanser|toner|argan|soin|peau|visage|crème|بشرة|كريم|وجه/i,
    noun: { English: 'skin', French: 'peau', 'Moroccan Darija': 'البشرة' },
    problem: { English: 'dull, tired-looking skin', French: 'une peau terne et fatiguée', 'Moroccan Darija': 'بشرة عيانة وما فيهاش الضو' },
    scenes: ['bathroom mirror morning routine', 'applying serum with fingertips, close-up', 'soft daylight by a window', 'before-and-after style mirror check (no claims on screen)'],
    keywords: {
      English: ['skincare routine close up', 'woman applying face cream', 'bathroom mirror morning', 'glowing skin natural light', 'serum dropper macro', 'washing face slow motion'],
      Arabic: ['روتين العناية بالبشرة', 'امرأة تضع كريم الوجه', 'مرآة الحمام صباحا', 'بشرة نضرة', 'قطارة سيروم'],
      'Moroccan Darija': ['روتين ديال البشرة', 'بنت كتحط الكريم', 'المرايا ديال الحمام فالصباح', 'بشرة كتشعل'],
    },
  },
  hair: {
    match: /hair|shampoo|scalp|curl|frizz|keratin|cheveu|capillaire|شعر|شامبوان/i,
    noun: { English: 'hair', French: 'cheveux', 'Moroccan Darija': 'الشعر' },
    problem: { English: 'dry, frizzy hair that won\'t behave', French: 'des cheveux secs et rebelles', 'Moroccan Darija': 'شعر ناشف وما كيتجمعش' },
    scenes: ['brushing hair in front of a mirror', 'oil drops on fingertips, close-up', 'hair flip in slow motion', 'bathroom shelf with the product'],
    keywords: {
      English: ['woman brushing hair', 'hair oil close up', 'shiny hair slow motion', 'frizzy hair problem', 'hair care routine bathroom'],
      Arabic: ['تمشيط الشعر', 'زيت الشعر عن قرب', 'شعر لامع', 'شعر مجعد', 'العناية بالشعر'],
      'Moroccan Darija': ['كتمشط شعرها', 'زيت ديال الشعر', 'شعر كيلمع', 'شعر ناشف'],
    },
  },
  food: {
    match: /food|snack|coffee|tea|honey|chocolate|juice|meal|spice|olive|dates|cook|recipe|café|thé|miel|repas|أكل|عسل|قهوة|أتاي|زيت/i,
    noun: { English: 'taste', French: 'goût', 'Moroccan Darija': 'المذاق' },
    problem: { English: 'boring, rushed meals', French: 'des repas pressés et sans saveur', 'Moroccan Darija': 'ماكلة بلا بنة ودايما مزروب' },
    scenes: ['kitchen counter in warm morning light', 'pouring or plating close-up', 'family table sharing a moment', 'first bite reaction'],
    keywords: {
      English: ['pouring coffee slow motion', 'family breakfast table', 'cooking in kitchen close up', 'honey dripping macro', 'first bite reaction'],
      Arabic: ['صب القهوة', 'فطور عائلي', 'الطبخ في المطبخ', 'عسل يتقطر', 'أول قضمة'],
      'Moroccan Darija': ['كيصب القهوة', 'الفطور مع العائلة', 'كتطيب فالكوزينة', 'العسل كيقطر'],
    },
  },
  fitness: {
    match: /fitness|gym|workout|protein|sport|yoga|running|muscle|weight|training|musculation|رياضة|بروتين|جيم/i,
    noun: { English: 'energy', French: 'énergie', 'Moroccan Darija': 'الطاقة' },
    problem: { English: 'no energy and no time to train', French: 'pas d\'énergie et pas le temps de s\'entraîner', 'Moroccan Darija': 'ما كاينش الجهد وما كاينش الوقت للرياضة' },
    scenes: ['early-morning workout at home', 'shaker bottle close-up', 'running outdoors at sunrise', 'post-workout smile'],
    keywords: {
      English: ['home workout morning', 'protein shake close up', 'running at sunrise', 'gym training motivation', 'tired after workout'],
      Arabic: ['تمارين منزلية', 'مشروب بروتين', 'الجري عند الشروق', 'تدريب في النادي'],
      'Moroccan Darija': ['الرياضة فالدار', 'شيكر ديال البروتين', 'كيجري فالصباح'],
    },
  },
  tech: {
    match: /phone|app|software|headphone|earbud|charger|laptop|gadget|smart|watch|camera|bluetooth|téléphone|تطبيق|تيليفون|سماعات/i,
    noun: { English: 'day', French: 'quotidien', 'Moroccan Darija': 'النهار' },
    problem: { English: 'gadgets that slow you down', French: 'des appareils qui vous ralentissent', 'Moroccan Darija': 'أجهزة كيعطلوك' },
    scenes: ['desk setup with natural light', 'hands using the device, close-up', 'commute or café use', 'unboxing on a clean table'],
    keywords: {
      English: ['unboxing gadget close up', 'hands using smartphone', 'modern desk setup', 'person with earbuds commute', 'charging phone close up'],
      Arabic: ['فتح علبة جهاز', 'يد تستعمل الهاتف', 'مكتب عصري', 'سماعات في الطريق'],
      'Moroccan Darija': ['كيحل الكارطون ديال التيليفون', 'كيستعمل التيليفون', 'البيرو ديال الخدمة'],
    },
  },
  home: {
    match: /home|kitchen|clean|decor|furniture|rug|lamp|bed|pillow|storage|candle|maison|cuisine|déco|دار|كوزينة|تنظيف|زربية/i,
    noun: { English: 'home', French: 'intérieur', 'Moroccan Darija': 'الدار' },
    problem: { English: 'a home that feels cluttered and tiring', French: 'un intérieur encombré et fatigant', 'Moroccan Darija': 'دار مخربقة وكتعيي' },
    scenes: ['tidy living room in soft light', 'hands arranging the product', 'cosy evening at home', 'before / after room tidy-up'],
    keywords: {
      English: ['cosy living room evening', 'cleaning kitchen close up', 'home decor styling', 'organised shelves', 'family relaxing at home'],
      Arabic: ['غرفة جلوس مريحة', 'تنظيف المطبخ', 'ديكور المنزل', 'رفوف مرتبة'],
      'Moroccan Darija': ['الصالون فالليل', 'كتنقي الكوزينة', 'الديكور ديال الدار'],
    },
  },
  fashion: {
    match: /dress|shirt|shoe|sneaker|bag|jewel|fashion|wear|outfit|abaya|caftan|djellaba|hijab|watch strap|vêtement|robe|chaussure|sac|لبسة|قفطان|جلابة|صباط/i,
    noun: { English: 'style', French: 'style', 'Moroccan Darija': 'الستيل' },
    problem: { English: 'a full wardrobe and nothing to wear', French: 'une armoire pleine sans rien à se mettre', 'Moroccan Darija': 'الماريو عامر وما لقيتي ما تلبس' },
    scenes: ['getting ready in front of a mirror', 'street walk, outfit in motion', 'fabric and detail close-up', 'compliment moment with a friend'],
    keywords: {
      English: ['getting ready mirror outfit', 'street style walking', 'fabric texture close up', 'trying on clothes', 'friends compliment outfit'],
      Arabic: ['التحضير أمام المرآة', 'أزياء الشارع', 'تفاصيل القماش', 'تجربة الملابس'],
      'Moroccan Darija': ['كتوجد قدام المرايا', 'كتمشي فالزنقة باللبسة', 'كتجرب الحوايج'],
    },
  },
  kids: {
    match: /baby|kid|child|toy|diaper|school|bébé|enfant|jouet|طفل|درية|بيبي|لعب/i,
    noun: { English: 'little ones', French: 'enfants', 'Moroccan Darija': 'الدراري' },
    problem: { English: 'busy days with little ones', French: 'des journées chargées avec les enfants', 'Moroccan Darija': 'نهار عامر مع الدراري' },
    scenes: ['parent and child playing on the floor', 'morning routine before school', 'close-up of small hands with the product', 'bedtime calm'],
    keywords: {
      English: ['parent playing with child', 'kids morning routine', 'baby smiling close up', 'family at home laughing'],
      Arabic: ['أم تلعب مع طفلها', 'روتين الأطفال صباحا', 'طفل يبتسم'],
      'Moroccan Darija': ['ماما كتلعب مع ولدها', 'الدراري فالصباح قبل المدرسة'],
    },
  },
}

const GENERIC = {
  noun: { English: 'everyday life', French: 'quotidien', 'Moroccan Darija': 'الحياة ديال كل نهار' },
  problem: { English: 'the same everyday frustration', French: 'la même frustration au quotidien', 'Moroccan Darija': 'نفس المشكل كل نهار' },
  scenes: ['everyday home setting in natural light', 'hands holding the product, close-up', 'person reacting with relief', 'product on a clean surface, hero shot'],
  keywords: {
    English: ['happy customer close up', 'hands holding product', 'everyday life home', 'relief smile reaction', 'product on table hero shot'],
    Arabic: ['زبون سعيد', 'يد تحمل المنتج', 'الحياة اليومية', 'ابتسامة ارتياح'],
    'Moroccan Darija': ['كليان فرحان', 'شادة البرودوي فيدها', 'الحياة ديال كل نهار'],
  },
}

export function detectCategory(text) {
  for (const [id, cat] of Object.entries(CATEGORIES)) if (cat.match.test(text || '')) return { id, ...cat }
  return { id: 'general', ...GENERIC }
}
