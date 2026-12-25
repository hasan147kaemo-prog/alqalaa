/* ============================================================
   القلعة — بيانات اللعبة (غرف، صفات، أغراض، أسماء، أحداث)
   ============================================================ */

export const SAVE_KEY = 'alqalaa_save_v1';
export const GAME_VER = 1;

export const SPECIAL = [
  { k: 'S', name: 'القوة', color: '#e2705c', desc: 'قتال الحرائق والغزاة، وإنتاج الطاقة' },
  { k: 'P', name: 'الإدراك', color: '#7fb2e5', desc: 'تنقية المياه وحرفية الورشة' },
  { k: 'E', name: 'التحمّل', color: '#8ed08a', desc: 'الصحة والبقاء في الخارج' },
  { k: 'C', name: 'الجاذبية', color: '#e5a1c8', desc: 'السعادة وجذب الوافدين' },
  { k: 'I', name: 'الذكاء', color: '#b9a1e5', desc: 'العيادة والمختبر' },
  { k: 'A', name: 'الرشاقة', color: '#e5cf7f', desc: 'سرعة الطبخ والاستكشاف' },
  { k: 'L', name: 'الحظ', color: '#8ad6b4', desc: 'الغنائم ونجاح التسريع' },
];
export const SPECIAL_MAP = Object.fromEntries(SPECIAL.map((s) => [s.k, s]));

/* ------------------------------------------------------------------
   الغرف — كل غرفة تشغل فتحة واحدة، ثلاث فتحات في كل طابق
   ------------------------------------------------------------------ */
export const ROOMS = {
  power: {
    key: 'power', name: 'مولّد الطاقة', short: 'الطاقة', icon: 'bolt',
    color: '#f0c34a', cost: 130, maxLevel: 3, unlockPop: 0,
    produces: 'power', base: 6, cycle: 40, stat: 'S',
    desc: 'مولّدات تعمل بوقود قديم، تنتج الطاقة التي تشغّل كل غرفة في القلعة.',
    perk: '+70% إنتاج لكل مستوى',
  },
  diner: {
    key: 'diner', name: 'المطبخ', short: 'الطعام', icon: 'pot',
    color: '#e08a4a', cost: 130, maxLevel: 3, unlockPop: 0,
    produces: 'food', base: 4.2, cycle: 44, stat: 'A',
    desc: 'مطبخ صناعي يحوّل المعلّبات القديمة إلى وجبات تبقى على قيد الحياة.',
    perk: '+70% إنتاج لكل مستوى',
  },
  water: {
    key: 'water', name: 'محطة التنقية', short: 'الماء', icon: 'drop',
    color: '#54b6e6', cost: 140, maxLevel: 3, unlockPop: 0,
    produces: 'water', base: 4.2, cycle: 44, stat: 'P',
    desc: 'مضخّات ومرشّحات تستخرج الماء النقي من خزانات المدينة الغارقة.',
    perk: '+70% إنتاج لكل مستوى',
  },
  living: {
    key: 'living', name: 'غرف السكن', short: 'السكن', icon: 'bed',
    color: '#c98f5e', cost: 120, maxLevel: 3, unlockPop: 0,
    produces: null, base: 0, cycle: 0, stat: 'C',
    desc: 'أسرّة وأضواء دافئة. ترفع سعة المأوى وتزيد فرص وصول الوافدين.',
    perk: '+2 سعة سكان لكل مستوى',
  },
  storage: {
    key: 'storage', name: 'المستودع', short: 'التخزين', icon: 'crate',
    color: '#a89a7a', cost: 170, maxLevel: 3, unlockPop: 5,
    produces: null, base: 0, cycle: 0, stat: 'E',
    desc: 'رفوف وبراميل تزيد سعة تخزين الطاقة والطعام والماء.',
    perk: '+60 سعة لكل مستوى',
  },
  medbay: {
    key: 'medbay', name: 'العيادة', short: 'العيادة', icon: 'cross',
    color: '#e07070', cost: 230, maxLevel: 3, unlockPop: 7,
    produces: 'stim', base: 1, cycle: 90, stat: 'I',
    desc: 'تصنع الحقن العلاجية التي تعيد الصحة للسكان بعد الإصابات.',
    perk: 'حقنة إضافية لكل مستوى',
  },
  radio: {
    key: 'radio', name: 'غرفة الراديو', short: 'الراديو', icon: 'radio',
    color: '#b48ce0', cost: 210, maxLevel: 3, unlockPop: 4,
    produces: 'recruit', base: 1, cycle: 150, stat: 'C',
    desc: 'بثّ مستمرّ في الأثير يجذب الناجين من الأنقاض إلى بوابة القلعة.',
    perk: 'ترفع السعادة وتسرّع الوصول',
  },
  lab: {
    key: 'lab', name: 'المختبر', short: 'المختبر', icon: 'flask',
    color: '#8fd18a', cost: 250, maxLevel: 3, unlockPop: 9,
    produces: 'rad', base: 1, cycle: 105, stat: 'I',
    desc: 'يصنع مضاد الإشعاع الذي يعالج التلوّث بعد الرحلات الخطرة.',
    perk: 'جرعة إضافية لكل مستوى',
  },
  gym: {
    key: 'gym', name: 'قاعة التدريب', short: 'التدريب', icon: 'weight',
    color: '#7fb7a8', cost: 270, maxLevel: 3, unlockPop: 11,
    produces: null, base: 0, cycle: 70, stat: 'E',
    desc: 'أثقال وآلات قديمة. السكان هنا يرفعون إحدى صفاتهم تدريجيًا.',
    perk: 'تدريب أسرع لكل مستوى',
  },
  workshop: {
    key: 'workshop', name: 'الورشة', short: 'الورشة', icon: 'tools',
    color: '#c9a15c', cost: 300, maxLevel: 3, unlockPop: 13,
    produces: 'item', base: 1, cycle: 160, stat: 'P',
    desc: 'تصنع أسلحة وأزياء من الخردة، وتزيد قوة سكانك في المواجهات.',
    perk: 'أغراض أسرع وأعلى جودة',
  },
};

export const ROOM_ORDER = ['power', 'diner', 'water', 'living', 'storage', 'medbay', 'radio', 'lab', 'gym', 'workshop'];

export function arCount(n, one, two, few, many) {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}

export const LEVEL_MULT = [0, 1, 1.7, 2.6];
export const LEVEL_CYCLE = [0, 1, 0.92, 0.84];

/* سعة العمال لكل مستوى */
export function workersFor(level) {
  return level + 1;
}
export function batchFor(type, level) {
  const def = ROOMS[type];
  return def.base * LEVEL_MULT[level];
}
export function cycleFor(type, level) {
  const def = ROOMS[type];
  return def.cycle * LEVEL_CYCLE[level];
}
export function upgradeCost(type, level) {
  const def = ROOMS[type];
  return Math.round(def.cost * (level === 1 ? 1.7 : 2.5));
}
export function buildTime(cost) {
  return Math.round(14 + cost / 12);
}
export function upgradeTime(level) {
  return level === 1 ? 35 : 65;
}

/* ------------------------------------------------------------------
   الأسلحة والأزياء
   ------------------------------------------------------------------ */
export const WEAPONS = {
  pipe: { key: 'pipe', name: 'مسدس أنابيب', dmg: 4, tier: 1, desc: 'خردة ملحومة… لكنها تطلق النار.' },
  bat: { key: 'bat', name: 'مضرب معزّز', dmg: 6, tier: 1, desc: 'مسامير وحديد. قريب المدى ومؤلم.' },
  rifle: { key: 'rifle', name: 'بندقية صدئة', dmg: 8, tier: 1, desc: 'بندقية صيد قديمة ما زالت تعمل.' },
  smg: { key: 'smg', name: 'رشاش خردة', dmg: 13, tier: 2, desc: 'يطلق رصاصًا أكثر مما ينبغي.' },
  laser: { key: 'laser', name: 'بندقية ليزر', dmg: 17, tier: 2, desc: 'شعاع أزرق يقطع المعدن.' },
  plasma: { key: 'plasma', name: 'بندقية بلازما', dmg: 23, tier: 3, desc: 'كتلة متوهّجة تذيب كل شيء.' },
  gatling: { key: 'gatling', name: 'رشاش دوّار', dmg: 29, tier: 3, desc: 'ثقيل، صاخب، وفعّال جدًا.' },
  railgun: { key: 'railgun', name: 'بندقية مغناطيسية', dmg: 38, tier: 4, desc: 'قطعة قبل الحرب. لا أحد يعرف كيف تعمل.' },
};

export const OUTFITS = {
  vault: { key: 'vault', name: 'بذلة القلعة', stats: { E: 1 }, tier: 1, desc: 'زيّنا الرسمي. متين ومريح.' },
  mechanic: { key: 'mechanic', name: 'بذلة الميكانيكي', stats: { S: 2 }, tier: 1, desc: 'قفازات ثقيلة وحزام أدوات.' },
  labcoat: { key: 'labcoat', name: 'معطف المختبر', stats: { I: 2 }, tier: 1, desc: 'نظيف نسبيًا. نسبيًا فقط.' },
  scout: { key: 'scout', name: 'درع الاستطلاع', stats: { A: 2, P: 1 }, tier: 2, desc: 'خفيف، يسمح بالحركة السريعة.' },
  medic: { key: 'medic', name: 'زي الطبيب', stats: { I: 2, C: 1 }, tier: 2, desc: 'يبدو مطمئنًا أكثر من اللازم.' },
  combat: { key: 'combat', name: 'درع القتال', stats: { S: 2, E: 1 }, tier: 2, desc: 'صفائح معدنية مخيطة على القماش.' },
  ranger: { key: 'ranger', name: 'درع الرينجر', stats: { P: 2, A: 2 }, tier: 3, desc: 'للبقاء أسابيع في الخارج.' },
  powersuit: { key: 'powersuit', name: 'بدلة القوة', stats: { S: 3, E: 2 }, tier: 3, desc: 'خطواتك تُسمع من بعيد.' },
  lucky: { key: 'lucky', name: 'بذلة الحظ', stats: { L: 3, C: 1 }, tier: 3, desc: 'فيها جيب سري لا تجده إلا مرة واحدة.' },
};

export const TIER_COLORS = ['', '#9aa6a6', '#59a8d8', '#b48ce0', '#f0b64a'];

/* ------------------------------------------------------------------
   أسماء وأشكال السكان
   ------------------------------------------------------------------ */
export const FIRST_M = ['أحمد', 'خالد', 'عمر', 'يوسف', 'سامي', 'طارق', 'زياد', 'باسل', 'ماجد', 'رامي', 'فادي', 'سليم', 'كريم', 'نبيل', 'هاشم', 'مروان', 'عادل', 'فهد', 'قصي', 'أنس', 'بلال', 'مؤمن'];
export const FIRST_F = ['ليلى', 'سارة', 'مريم', 'نور', 'رنا', 'هدى', 'ملك', 'لينا', 'دانة', 'ريم', 'أمل', 'هند', 'شهد', 'ياسمين', 'سلمى', 'غادة', 'عبير', 'لمى', 'جمانة', 'رغد', 'تالا', 'سهى'];
export const LAST = ['القحطاني', 'الحلبي', 'النجار', 'الخطيب', 'شاهين', 'الجابري', 'العلي', 'حمدان', 'السيد', 'الراوي', 'الديري', 'التميمي', 'الزهراني', 'الخالدي', 'المصري', 'الحداد', 'الشمري', 'العمري'];

export const SKINS = ['#f3cdac', '#e6b186', '#cf9a6c', '#b07a4e', '#8a5a37', '#68401f'];
export const HAIRS = ['#241f1b', '#3a2a1e', '#573a24', '#141414', '#73513a', '#a5a5a5', '#c49a5c'];
export const HAIRSTYLES = ['short', 'buzz', 'bun', 'long', 'pony', 'curly'];
export const SUITS = ['#3c4a55', '#4a3f36', '#44503f', '#3d4358', '#4d3a3f', '#3a4a48'];
export const ACCENTS = ['#e8b04b', '#5fb6c9', '#d97a5a', '#8fbf7a', '#c48fd9'];

/* ------------------------------------------------------------------
   الاستكشاف
   ------------------------------------------------------------------ */
export const ZONES = [
  { key: 'edge', name: 'الأطراف', time: 120, mult: 1, danger: 0.12, icon: 'map', desc: 'بيوت مهجورة قريبة. غنائم قليلة وخطر منخفض.' },
  { key: 'ruins', name: 'وسط الأنقاض', time: 360, mult: 2.3, danger: 0.3, icon: 'compass', desc: 'مركز المدينة القديم. متاجر ومستودعات ما زالت مليئة.' },
  { key: 'glow', name: 'الحزام المشعّ', time: 720, mult: 4.2, danger: 0.55, icon: 'rad', desc: 'منطقة ملوّثة جدًا. غنائم نادرة… وإشعاع قاتل.' },
];

/* ------------------------------------------------------------------
   الحوادث
   ------------------------------------------------------------------ */
export const INCIDENTS = {
  fire: { key: 'fire', name: 'حريق', icon: 'flame', color: '#ff8a4c', dps: 1.5, stat: 'S', hpBase: 46, hpPerFloor: 9, weight: 4 },
  roach: { key: 'roach', name: 'حشرات متحوّلة', icon: 'bug', color: '#a5d66b', dps: 1.1, stat: 'P', hpBase: 54, hpPerFloor: 11, weight: 3 },
  radleak: { key: 'radleak', name: 'تسرّب إشعاعي', icon: 'rad', color: '#c08ce0', dps: 1.3, stat: 'E', hpBase: 50, hpPerFloor: 10, weight: 2 },
};

/* ------------------------------------------------------------------
   المهام
   ------------------------------------------------------------------ */
export const QUEST_TEMPLATES = [
  { kind: 'collect', weight: 4 },
  { kind: 'build', weight: 3 },
  { kind: 'upgrade', weight: 2 },
  { kind: 'assign', weight: 3 },
  { kind: 'rush', weight: 2 },
  { kind: 'incident', weight: 2 },
  { kind: 'explore', weight: 3 },
  { kind: 'level', weight: 2 },
  { kind: 'pop', weight: 2 },
  { kind: 'stim', weight: 2 },
];

export const TIPS = [
  'نصيحة: ضع السكان ذوي القوة العالية في مولّد الطاقة لزيادة الإنتاج.',
  'نصيحة: اضغط على أيقونة المورد الظاهرة فوق الغرفة لجمع الإنتاج.',
  'نصيحة: لا تدع الطعام أو الماء يصل إلى الصفر — السعادة تنهار بسرعة.',
  'نصيحة: التسريع ينجح غالبًا، لكن فشله يسبّب حريقًا. الحظ يلعب دورًا.',
  'نصيحة: أرسل مستكشفًا إلى الأطراف أولًا قبل المخاطرة بالحزام المشعّ.',
  'نصيحة: غرفة الراديو تجذب ناجين جددًا، لكن لا تتجاوز سعة السكن.',
  'نصيحة: الأسلحة ترفع قوة سكانك في مواجهة الحرائق والغزاة.',
  'نصيحة: كل مستوى للغرفة يزيد الإنتاج ويسمح بعامل إضافي.',
  'نصيحة: راجع سجل الأحداث لتعرف ما حدث أثناء غيابك.',
  'نصيحة: العيادة تنتج الحقن العلاجية — استخدمها قبل أن يموت أحد.',
];

export const HINTS_BUILD = [
  'كل طابق يتّسع لثلاث غرف. احفر طابقًا جديدًا عندما تمتلئ الفتحات.',
  'الغرف الأعلى مستوى تعمل أسرع وتستوعب عمالًا أكثر.',
];

export const RARITY_LABEL = ['', 'عادي', 'جيد', 'نادر', 'أسطوري'];
