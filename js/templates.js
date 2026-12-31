// Post types, colour themes and the sticker catalog.
// Every post is drawn on a 1080 × 1080 canvas by renderer.js from these definitions.

export const BRAND_DEFAULTS = {
  name: 'JNV Sitamarhi Alumni Association',
  tagline: 'https://jnvsitamarhi.org · @JNVSAlumni',
  logo: 'https://cdn.jnvsitamarhi.org/static/images/logo.webp',
  showLogo: true,
};

// Used when the logo address can't be reached (offline, CDN down). Same file as the CDN logo.
export const BUNDLED_LOGO = 'assets/logo.webp';

// Gradient end stops keep at least 3:1 contrast on the post background (large text).
// nameColor is the person's name colour: a different hue from the headline gradient, at least 5:1 contrast.
export const THEMES = [
  {
    id: 'sunrise', name: 'Sunrise',
    base: '#FBF9F7',
    blobs: ['#F6B3A3', '#B8E2C1', '#FBD7A1', '#EBA4B2'],
    blobAlpha: [0.75, 0.85, 0.75, 0.55],
    gradient: ['#7A2E1C', '#B23A1F', '#D9661A'],
    accent: '#7A2E1C',
    nameColor: '#1F6B3A',
    shadow: [90, 30, 15],
  },
  {
    id: 'gold', name: 'Gold',
    base: '#FCFAF4',
    blobs: ['#F7D774', '#C9E4B4', '#F6C08A', '#FBE3A8'],
    blobAlpha: [0.7, 0.8, 0.7, 0.6],
    gradient: ['#6E4105', '#995A09', '#B87410'],
    accent: '#7A4A06',
    nameColor: '#1D4E89',
    shadow: [110, 70, 10],
  },
  {
    id: 'blossom', name: 'Blossom',
    base: '#FCF8FA',
    blobs: ['#F5B0C8', '#BFE0F2', '#FFD2B8', '#D6C3F0'],
    blobAlpha: [0.72, 0.8, 0.72, 0.6],
    gradient: ['#7C1F4E', '#B02A62', '#D2466F'],
    accent: '#7C1F4E',
    nameColor: '#0F6E8C',
    shadow: [110, 30, 70],
  },
  {
    id: 'lagoon', name: 'Lagoon',
    base: '#F7FAF9',
    blobs: ['#A6DCCF', '#F2DBB4', '#B8D6F4', '#D5EDC2'],
    blobAlpha: [0.75, 0.75, 0.7, 0.65],
    gradient: ['#0B4F4F', '#0D6B6B', '#178A72'],
    accent: '#0B4F4F',
    nameColor: '#B4472A',
    shadow: [10, 60, 60],
  },
  {
    id: 'ocean', name: 'Ocean',
    base: '#F7F8FC',
    blobs: ['#B3CBF4', '#B6E4D9', '#CBBDF1', '#F3D0BF'],
    blobAlpha: [0.78, 0.8, 0.7, 0.55],
    gradient: ['#0F3577', '#1F55C4', '#5B4FD0'],
    accent: '#1A4096',
    nameColor: '#B04A16',
    shadow: [20, 40, 100],
  },
  {
    id: 'marigold', name: 'Marigold',
    base: '#FDF9F3',
    blobs: ['#FFC55A', '#F6B1C3', '#FF9E6A', '#FFE29E'],
    blobAlpha: [0.7, 0.7, 0.6, 0.7],
    gradient: ['#8A2C0C', '#C2410C', '#DE6A07'],
    accent: '#8A2C0C',
    nameColor: '#1F6B3A',
    shadow: [120, 50, 10],
  },
  {
    id: 'tiranga', name: 'Tiranga',
    base: '#FBFAF7',
    blobs: ['#FFC48A', '#B5E2BE', '#FFDDB8', '#CDECD5'],
    blobAlpha: [0.75, 0.85, 0.6, 0.65],
    gradient: ['#9A3A05', '#C2410C', '#D9661A'],
    accent: '#1F3A8A',
    nameColor: '#1F6B3A',
    shadow: [100, 60, 20],
  },
  {
    id: 'lavender', name: 'Lavender',
    base: '#FAF8FC',
    blobs: ['#D5C4F2', '#C6D7F6', '#F2C3D8', '#F5DAC2'],
    blobAlpha: [0.8, 0.8, 0.7, 0.6],
    gradient: ['#3F2475', '#6236A8', '#A0448E'],
    accent: '#4B2A8A',
    nameColor: '#0F6E7C',
    shadow: [60, 30, 100],
  },
  {
    id: 'stone', name: 'Stone',
    base: '#F6F5F3',
    blobs: ['#D9D5CF', '#E4E0DA', '#CEC9C3', '#E2DED8'],
    blobAlpha: [0.7, 0.75, 0.55, 0.6],
    gradient: null,
    accent: '#5C5A58',
    nameColor: '#1B1A19',
    shadow: [40, 38, 36],
    monochrome: true,
  },
];

export const THEME_BY_ID = Object.fromEntries(THEMES.map((t) => [t.id, t]));

export const STICKER_GROUPS = [
  { label: 'Celebrate', items: ['party-popper', 'sparkles', 'glowing-star', 'balloon', 'birthday-cake', 'wrapped-gift', 'fireworks', 'clapping-hands', 'confetti-ball'] },
  { label: 'Achievement', items: ['trophy', 'sports-medal', 'first-place-medal', 'graduation-cap', 'crown', 'hundred-points', 'rocket'] },
  { label: 'Careers', items: ['stethoscope', 'briefcase', 'books', 'laptop', 'scroll', 'classical-building', 'military-medal', 'hammer-and-wrench', 'gear'] },
  { label: 'People', items: ['waving-hand', 'handshake', 'folded-hands', 'red-heart', 'bouquet'] },
  { label: 'Notices', items: ['megaphone', 'loudspeaker', 'bell', 'light-bulb', 'spiral-calendar', 'alarm-clock', 'round-pushpin', 'globe-with-meridians', 'school', 'camera-with-flash'] },
  {
    label: 'Festivals',
    items: [
      'diya-lamp', 'rangoli', 'sparkler', 'firecracker', 'gulal', 'water-pistol', 'rakhi', 'kite',
      'dandiya', 'modak', 'matki', 'chhath-soop', 'sun', 'pongal-pot', 'laddoo', 'marigold-toran', 'puja-thali',
      'kalash', 'gold-coins', 'coin', 'shankh', 'dhunuchi', 'pookalam', 'gudi', 'rath', 'japi', 'long-drum',
      'sheaf-of-rice', 'fire', 'eid-lantern', 'christmas-tree', 'hatching-chick', 'artist-palette',
    ],
  },
  {
    label: 'Sacred symbols',
    items: [
      'om', 'rishi', 'hindu-temple', 'lotus', 'hibiscus', 'trishul-damru', 'gada', 'bow-and-arrow', 'flute', 'peacock',
      'veena', 'khanda', 'wheel-of-dharma', 'star-and-crescent', 'crescent-moon', 'full-moon', 'mosque', 'church',
    ],
  },
  { label: 'National days', items: ['india-flag', 'charkha', 'teacher', 'person-in-lotus-position'] },
  { label: 'Remembrance', items: ['candle', 'white-heart', 'dove'] },
];

export const STICKER_NAMES = {
  'party-popper': 'Party popper', 'confetti-ball': 'Confetti', sparkles: 'Sparkles', 'glowing-star': 'Star',
  balloon: 'Balloon', 'birthday-cake': 'Birthday cake', 'wrapped-gift': 'Gift', fireworks: 'Fireworks',
  'clapping-hands': 'Clapping hands', trophy: 'Trophy', 'sports-medal': 'Medal', 'first-place-medal': 'First place',
  'graduation-cap': 'Graduation cap', crown: 'Crown', 'hundred-points': 'Hundred points', rocket: 'Rocket',
  stethoscope: 'Stethoscope', briefcase: 'Briefcase', books: 'Books', laptop: 'Laptop', scroll: 'Certificate',
  'classical-building': 'Government building', 'military-medal': 'Military medal', 'hammer-and-wrench': 'Tools',
  gear: 'Gear', 'waving-hand': 'Waving hand', handshake: 'Handshake', 'folded-hands': 'Folded hands',
  'red-heart': 'Heart', bouquet: 'Bouquet', megaphone: 'Megaphone', loudspeaker: 'Loudspeaker', bell: 'Bell',
  'light-bulb': 'Light bulb', 'spiral-calendar': 'Calendar', 'alarm-clock': 'Clock', 'round-pushpin': 'Location pin',
  'globe-with-meridians': 'Website', school: 'School', 'camera-with-flash': 'Camera',
  'diya-lamp': 'Diya', rangoli: 'Rangoli', sparkler: 'Sparkler', firecracker: 'Firecracker', gulal: 'Holi colours',
  'water-pistol': 'Pichkari', rakhi: 'Rakhi', kite: 'Kite', dandiya: 'Dandiya', modak: 'Modak', matki: 'Matki',
  'chhath-soop': 'Chhath soop', 'pongal-pot': 'Pongal pot', laddoo: 'Laddoo', 'marigold-toran': 'Marigold toran',
  'puja-thali': 'Puja thali', kalash: 'Kalash', shankh: 'Shankh', dhunuchi: 'Dhunuchi', pookalam: 'Pookalam',
  gudi: 'Gudi', rath: 'Rath', japi: 'Japi', 'long-drum': 'Dhol', 'sheaf-of-rice': 'Harvest', fire: 'Bonfire',
  coin: 'Gold coin', 'gold-coins': 'Gold coins', sun: 'Sun', 'eid-lantern': 'Eid lantern',
  'christmas-tree': 'Christmas tree', 'hatching-chick': 'Easter chick',
  'artist-palette': 'Colours', om: 'Om', 'hindu-temple': 'Temple', lotus: 'Lotus',
  hibiscus: 'Hibiscus', 'trishul-damru': 'Trishul and damru', gada: 'Gada', 'bow-and-arrow': 'Bow and arrow',
  flute: 'Flute', peacock: 'Peacock', veena: 'Veena', khanda: 'Khanda', 'wheel-of-dharma': 'Dharma wheel',
  'star-and-crescent': 'Star and crescent', 'crescent-moon': 'Crescent moon', 'full-moon': 'Full moon',
  mosque: 'Mosque', church: 'Church', 'india-flag': 'Indian flag', charkha: 'Charkha', teacher: 'Teacher',
  'person-in-lotus-position': 'Yoga', rishi: 'Rishi', candle: 'Candle', 'white-heart': 'White heart', dove: 'Dove',
};

export const stickerSrc = (id) => `assets/stickers/${id}.webp`;

const personFields = (overrides = {}) => [
  { id: 'headline', label: 'Headline', kind: 'line', maxLength: 60, ...overrides.headline },
  { id: 'name', label: 'Name', kind: 'line', maxLength: 80, ...overrides.name },
  { id: 'subtitle', label: 'Batch or role', kind: 'line', maxLength: 90, placeholder: 'Batch 2001 – 2008', ...overrides.subtitle },
  { id: 'message', label: 'Message', kind: 'para', maxLength: 240, ...overrides.message },
];

// Festival greetings open to the whole family and sign off with love from the alumni family, on a line of their own.
const GREETING_LEADIN = 'Wishing you and your family a';
const SIGN_OFF = 'With love, your JNV Sitamarhi alumni family';
const signed = (message) => `${message}\n${SIGN_OFF}`;

// New Year greetings name the year being welcomed: in December that is the next one.
const today = new Date();
const NEW_YEAR = today.getMonth() === 11 ? today.getFullYear() + 1 : today.getFullYear();
const NEW_YEAR_MESSAGE = 'May the year ahead bring you good health, happy moments at home and many joyful reunions with old friends.';
const NEW_YEAR_GREETING = {
  leadin: GREETING_LEADIN,
  headline: `Happy New Year ${NEW_YEAR}`,
  body: signed(NEW_YEAR_MESSAGE),
};

// layout: person and greeting (glass seal + centred text), text (left-aligned notice + medallion on the right).
// photoSlot: posts in the same slot share one photo; events and greetings keep theirs apart from people's photos.
// photoOptional posts work without a photo; photoHint suggests what to add.
export const TEMPLATES = [
  {
    id: 'congratulations', label: 'Congratulations', layout: 'person', theme: 'sunrise', photo: true,
    stickers: ['party-popper', 'graduation-cap', 'sparkles'], maxStickers: 3, slots: 'orbit',
    fields: personFields({ message: { hint: 'What are you congratulating them for?' } }),
    defaults: {
      headline: 'Congratulations!',
      name: 'Person Name',
      subtitle: 'Batch 2001 – 2008',
      message: 'on being selected as a Scientist at the Indian Space Research Organisation (ISRO)',
    },
  },
  {
    id: 'achievement', label: 'Achievement', layout: 'person', theme: 'gold', photo: true,
    stickers: ['trophy', 'glowing-star', 'sports-medal'], maxStickers: 3, slots: 'orbit',
    fields: personFields({ message: { label: 'Achievement' } }),
    defaults: {
      headline: 'Proud Moment',
      name: 'Person Name',
      subtitle: 'Batch 2001 – 2008',
      message: 'Secured All India Rank 112 in the UPSC Civil Services Examination',
    },
  },
  {
    id: 'birthday', label: 'Birthday', layout: 'person', theme: 'blossom', photo: true,
    stickers: ['birthday-cake', 'balloon', 'wrapped-gift'], maxStickers: 3, slots: 'orbit',
    fields: personFields({ message: { label: 'Wish' } }),
    defaults: {
      headline: 'Happy Birthday',
      name: 'Person Name',
      subtitle: 'Batch 2001 – 2008',
      message: 'Wishing you a year full of joy, good health and success.',
    },
  },
  {
    id: 'welcome', label: 'Welcome', layout: 'person', theme: 'lagoon', photo: true,
    stickers: ['waving-hand', 'handshake', 'sparkles'], maxStickers: 3, slots: 'orbit',
    fields: personFields(),
    defaults: {
      headline: 'Welcome Aboard',
      name: 'Person Name',
      subtitle: 'Batch 2001 – 2008',
      message: 'joins the Alumni Association core team as Batch Coordinator.',
    },
  },
  {
    id: 'thank-you', label: 'Thank you', layout: 'person', theme: 'lavender', photo: true,
    stickers: ['folded-hands', 'red-heart', 'bouquet'], maxStickers: 3, slots: 'orbit',
    fields: personFields({ message: { hint: 'What are you thanking them for?' } }),
    defaults: {
      headline: 'Thank You',
      name: 'Person Name',
      subtitle: 'Batch 2001 – 2008',
      message: 'for generously supporting the Alumni Meet 2026.',
    },
  },
  {
    id: 'tribute', label: 'Tribute', layout: 'person', theme: 'stone', photo: true, blackAndWhite: true, solemn: true,
    stickers: ['diya-lamp'], maxStickers: 3, slots: 'base',
    fields: personFields({ subtitle: { label: 'Batch or years', placeholder: '1990 – 2026 · Batch 2001 – 2008' } }),
    defaults: {
      headline: 'In Loving Memory',
      name: 'Person Name',
      subtitle: 'Batch 2001 – 2008',
      message: 'We mourn the loss of our dear alumnus. May the departed soul rest in peace.',
    },
  },
  {
    id: 'announcement', label: 'Announcement', layout: 'text', theme: 'ocean', photo: false,
    stickers: ['megaphone', 'bell', 'sparkles'], maxStickers: 3,
    facts: { cta: 'globe-with-meridians' },
    fields: [
      { id: 'headline', label: 'Title', kind: 'line', maxLength: 70 },
      { id: 'highlight', label: 'Highlight', kind: 'line', maxLength: 50, hint: 'Shown in colour right after the title.' },
      { id: 'body', label: 'Details', kind: 'para', maxLength: 300 },
      { id: 'cta', label: 'Link or contact', kind: 'line', maxLength: 60, placeholder: 'Register at https://jnvsitamarhi.org', hint: 'Optional. Shown with a globe icon below the details.' },
    ],
    defaults: {
      headline: 'Alumni membership',
      highlight: 'is now open',
      body: 'Register as a member to reconnect with your batchmates and get updates on every alumni event.',
      cta: 'Register at https://jnvsitamarhi.org',
    },
  },
  {
    id: 'event', label: 'Event', layout: 'text', theme: 'sunrise',
    photo: true, photoOptional: true, photoSlot: 'event', photoHint: 'For example, the chief guest or the venue.',
    stickers: ['party-popper', 'graduation-cap', 'red-heart'], maxStickers: 3,
    facts: { date: 'spiral-calendar', time: 'alarm-clock', venue: 'round-pushpin' },
    fields: [
      { id: 'leadin', label: 'Opening line', kind: 'line', maxLength: 60, hint: 'Leads into the event name.' },
      { id: 'headline', label: 'Event name', kind: 'line', maxLength: 60 },
      { id: 'highlight', label: 'Highlight', kind: 'line', maxLength: 30, hint: 'Shown in colour, e.g. the year.' },
      { id: 'date', label: 'Date', kind: 'line', maxLength: 60, placeholder: 'Sunday, 20 December 2026' },
      { id: 'time', label: 'Time', kind: 'line', maxLength: 60, placeholder: '9:00 AM onwards' },
      { id: 'venue', label: 'Venue', kind: 'line', maxLength: 80, placeholder: 'JNV Sitamarhi Campus' },
      { id: 'body', label: 'Note', kind: 'para', maxLength: 200, hint: 'Optional.' },
    ],
    defaults: {
      leadin: 'You’re invited to the',
      headline: 'Alumni Meet',
      highlight: '2026',
      date: 'Sunday, 20 December 2026',
      time: '9:00 AM onwards',
      venue: 'JNV Sitamarhi Campus',
      body: '',
    },
  },
  {
    id: 'greetings', label: 'Festival greetings', layout: 'greeting', theme: 'marigold',
    photo: true, photoOptional: true, photoSlot: 'greeting', photoHint: 'For example, a Ganpati photo for Ganesh Chaturthi.',
    stickers: ['party-popper', 'fireworks', 'sparkles'], maxStickers: 3, slots: 'orbit',
    presets: 'festivals',
    fields: [
      { id: 'leadin', label: 'Opening line', kind: 'line', maxLength: 60, hint: 'Leads into the greeting.' },
      { id: 'headline', label: 'Greeting', kind: 'line', maxLength: 50 },
      { id: 'body', label: 'Message', kind: 'para', maxLength: 240 },
    ],
    defaults: { ...NEW_YEAR_GREETING },
  },
];

// Each greeting is written for its own festival: warm, personal and short enough to stay at full size.
const festival = (id, label, headline, message, stickers, theme, leadin = GREETING_LEADIN) => ({
  id, label, theme, stickers, values: { leadin, headline, body: signed(message) },
});

// Festival presets for greetings: picking one fills the text, stickers and colours.
// No dates: most festivals move every year, so volunteers add one only when they need it.
export const FESTIVALS = [
  festival('bhai-dooj', 'Bhai Dooj', 'Happy Bhai Dooj', 'May the love between brothers and sisters, sealed with a tilak and a prayer, keep growing sweeter every year.', ['puja-thali', 'laddoo', 'wrapped-gift'], 'blossom'),
  festival('baisakhi', 'Baisakhi', 'Happy Baisakhi', 'As the golden harvest comes home and the dhol rings out, may your home overflow with love, laughter and plenty.', ['sheaf-of-rice', 'long-drum', 'khanda'], 'gold'),
  festival('bihu', 'Bihu', 'Happy Bihu', 'May the beat of the dhol, the joy of shared feasts and the warmth of loved ones fill your days with happiness.', ['japi', 'long-drum', 'sheaf-of-rice'], 'sunrise'),
  festival('buddha-purnima', 'Buddha Purnima', 'Happy Buddha Purnima', 'May the peace the Buddha found at Bodh Gaya fill your heart, and may kindness and compassion guide you always.', ['lotus', 'wheel-of-dharma', 'full-moon'], 'lavender'),
  festival('chhath-puja', 'Chhath Puja', 'Happy Chhath Puja', 'Wherever you are, as we offer arghya to the setting and rising sun, may Chhathi Maiya bless your loved ones with health and happiness.', ['chhath-soop', 'sun', 'diya-lamp'], 'marigold'),
  festival('childrens-day', 'Children’s Day', 'Happy Children’s Day', 'Here’s to the curiosity, laughter and big dreams of every child, and to the child who still lives in each of us.', ['balloon', 'kite', 'school'], 'lagoon', 'Wishing everyone a'),
  festival('christmas', 'Christmas', 'Merry Christmas', 'May the season fill your heart with peace, your home with laughter and your days with the love of those you hold dear.', ['christmas-tree', 'wrapped-gift', 'bell'], 'sunrise'),
  festival('dhanteras', 'Dhanteras', 'Happy Dhanteras', 'May Maa Lakshmi and Lord Dhanvantari bless you and your loved ones with good health, happiness and prosperity.', ['gold-coins', 'diya-lamp', 'kalash'], 'gold'),
  festival('diwali', 'Diwali', 'Happy Diwali', 'May every diya you light fill your home with warmth, your heart with joy and your year with good health and prosperity.', ['diya-lamp', 'rangoli', 'sparkler'], 'marigold'),
  festival('durga-puja', 'Durga Puja', 'Happy Durga Puja', 'As the pandals glow and the dhak beats, may Maa Durga bless you and your loved ones with strength, joy and togetherness.', ['dhunuchi', 'shankh', 'hibiscus'], 'sunrise'),
  festival('dussehra', 'Dussehra', 'Happy Dussehra', 'As good triumphs over evil, may this Vijayadashami bring courage to your heart and happiness to your home.', ['bow-and-arrow', 'fire', 'fireworks'], 'marigold'),
  festival('easter', 'Easter', 'Happy Easter', 'May the hope and new life of this season fill your heart with peace and your home with love and joy.', ['hatching-chick', 'bouquet', 'sun'], 'lagoon'),
  festival('eid-al-adha', 'Eid al-Adha (Bakrid)', 'Eid Mubarak', 'May Allah accept your prayers and sacrifices, and fill your home with peace, love and the joy of sharing.', ['eid-lantern', 'star-and-crescent', 'mosque'], 'lagoon', 'On the blessed occasion of Eid al-Adha'),
  festival('eid-al-fitr', 'Eid al-Fitr', 'Eid Mubarak', 'May the blessings of Ramadan stay with you, and may this day bring sweet moments with your family and friends.', ['eid-lantern', 'crescent-moon', 'mosque'], 'lagoon', 'On the joyous occasion of Eid al-Fitr'),
  festival('gandhi-jayanti', 'Gandhi Jayanti', 'Gandhi Jayanti', 'Let us honour his life by living his ideals of truth, kindness and service, in small ways, every single day.', ['charkha', 'india-flag', 'dove'], 'tiranga', 'Remembering Bapu on'),
  festival('ganesh-chaturthi', 'Ganesh Chaturthi', 'Happy Ganesh Chaturthi', 'May Bappa clear every obstacle from your path and fill your home with joy, wisdom and the sweetness of modaks.', ['modak', 'hibiscus', 'marigold-toran'], 'marigold', 'Ganpati Bappa Morya!'),
  festival('gudi-padwa', 'Gudi Padwa', 'Happy Gudi Padwa', 'May the gudi raised today bring love, laughter and fresh beginnings to your home in the year ahead.', ['gudi', 'marigold-toran', 'sun'], 'marigold'),
  festival('guru-nanak-jayanti', 'Guru Nanak Jayanti', 'Happy Gurpurab', 'May Guru Nanak Dev Ji’s message of love, oneness and selfless service light up your heart and your home.', ['khanda', 'diya-lamp', 'folded-hands'], 'gold'),
  festival('guru-purnima', 'Guru Purnima', 'Guru Purnima', 'To the teachers who shaped us in our Vidyalaya days, and to every guide since: thank you, from the bottom of our hearts.', ['rishi', 'full-moon', 'folded-hands'], 'gold', 'With gratitude to our gurus on'),
  festival('hanuman-jayanti', 'Hanuman Jayanti', 'Happy Hanuman Jayanti', 'May Lord Hanuman fill your heart with courage and devotion, and keep you and your loved ones safe always.', ['gada', 'folded-hands', 'om'], 'marigold'),
  festival('holi', 'Holi', 'Happy Holi', 'May every splash of colour bring you closer to the people you love, and fill your days with laughter and joy.', ['gulal', 'water-pistol', 'balloon'], 'blossom'),
  festival('independence-day', 'Independence Day', 'Happy Independence Day', 'Let us honour those who gave us our freedom, and together build an India they would be proud of.', ['india-flag', 'kite', 'sparkles'], 'tiranga'),
  festival('janaki-navami', 'Janaki Navami (Sita Navami)', 'Happy Janaki Navami', 'From Sitamarhi, the land of Maa Janaki, may her grace fill every home with love, devotion and happiness.', ['lotus', 'diya-lamp', 'marigold-toran'], 'blossom'),
  festival('janmashtami', 'Janmashtami', 'Happy Janmashtami', 'May the flute of Lord Krishna fill your home with joy, and his love and wisdom stay with you always.', ['matki', 'flute', 'peacock'], 'ocean'),
  festival('lohri', 'Lohri', 'Happy Lohri', 'May the warmth of the bonfire, the sweetness of rewri and gajak and the joy of loved ones stay with you all year.', ['fire', 'long-drum', 'sheaf-of-rice'], 'sunrise'),
  festival('maha-shivratri', 'Maha Shivratri', 'Happy Maha Shivratri', 'On this sacred night, may Lord Shiva remove all darkness from your life and fill your heart with peace and joy.', ['trishul-damru', 'om', 'diya-lamp'], 'ocean'),
  festival('mahavir-jayanti', 'Mahavir Jayanti', 'Happy Mahavir Jayanti', 'May Lord Mahavir’s message of non-violence and compassion fill our hearts with kindness for every living being.', ['lotus', 'folded-hands', 'diya-lamp'], 'gold'),
  festival('makar-sankranti', 'Makar Sankranti', 'Happy Makar Sankranti', 'As the sun turns north, may dahi-chura, tilkut and soaring kites fill your day with warmth, sweetness and smiles.', ['kite', 'laddoo', 'sun'], 'gold'),
  festival('navratri', 'Navratri', 'Happy Navratri', 'May the nine forms of Maa Durga bless your home, and fill these nine nights with devotion, music and joy.', ['dandiya', 'kalash', 'diya-lamp'], 'sunrise'),
  festival('navroz', 'Navroz (Parsi New Year)', 'Navroz Mubarak', 'May good thoughts, good words and good deeds fill your year with love, laughter and the warmth of family.', ['fire', 'sparkles', 'bouquet'], 'lavender', 'Wishing you a joyous Parsi New Year'),
  festival('new-year', 'New Year', NEW_YEAR_GREETING.headline, NEW_YEAR_MESSAGE, ['party-popper', 'fireworks', 'sparkles'], 'marigold'),
  festival('onam', 'Onam', 'Happy Onam', 'As we welcome King Mahabali home, may the colours of the pookalam and a hearty sadya with loved ones fill your days with joy.', ['pookalam', 'sheaf-of-rice', 'hibiscus'], 'gold'),
  festival('pongal', 'Pongal', 'Happy Pongal', 'As the pongal boils over, may your home overflow with love, happiness and the blessings of a bountiful harvest.', ['pongal-pot', 'sheaf-of-rice', 'sun'], 'marigold'),
  festival('puthandu', 'Puthandu (Tamil New Year)', 'Happy Puthandu', 'May the Tamil New Year bring you and your loved ones good health, fresh beginnings and many happy moments.', ['kalash', 'marigold-toran', 'sun'], 'gold'),
  festival('raksha-bandhan', 'Raksha Bandhan', 'Happy Raksha Bandhan', 'May every rakhi tied today carry a lifetime of love, care and the promise to always be there for each other.', ['rakhi', 'wrapped-gift', 'laddoo'], 'blossom'),
  festival('ram-navami', 'Ram Navami', 'Happy Ram Navami', 'May the life of Lord Ram inspire us to live with truth and compassion, and may his blessings fill every home with peace.', ['bow-and-arrow', 'diya-lamp', 'marigold-toran'], 'marigold'),
  festival('rath-yatra', 'Rath Yatra', 'Happy Rath Yatra', 'As Lord Jagannath’s chariot rolls out, may his blessings bring joy, peace and togetherness to your home.', ['rath', 'folded-hands', 'marigold-toran'], 'marigold'),
  festival('republic-day', 'Republic Day', 'Happy Republic Day', 'Let us celebrate the Constitution that binds us together, and its promise of justice, liberty, equality and fraternity.', ['india-flag', 'classical-building', 'sparkles'], 'tiranga'),
  festival('saraswati-puja', 'Saraswati Puja (Vasant Panchami)', 'Happy Saraswati Puja', 'May Maa Saraswati, who blessed our books and our school days, keep filling our lives with wisdom and creativity.', ['veena', 'books', 'lotus'], 'gold'),
  festival('teachers-day', 'Teachers’ Day', 'Happy Teachers’ Day', 'Thank you for being our guides and our guardians away from home. Your lessons and love live on in each of us.', ['teacher', 'books', 'graduation-cap'], 'gold', 'Wishing all our teachers a'),
  festival('ugadi', 'Ugadi', 'Happy Ugadi', 'Like the six tastes of the pachadi, may the new year bring a little of everything, with sweetness and joy above all.', ['kalash', 'marigold-toran', 'sun'], 'gold'),
  festival('vishu', 'Vishu', 'Happy Vishu', 'May the first sight of the Vishukkani bring you a year full of happiness, plenty and good fortune.', ['diya-lamp', 'coin', 'sheaf-of-rice'], 'gold'),
  festival('vishwakarma-puja', 'Vishwakarma Puja', 'Happy Vishwakarma Puja', 'May Lord Vishwakarma bless your hands, your work and your tools with skill and success, and keep you safe always.', ['hammer-and-wrench', 'gear', 'puja-thali'], 'ocean'),
  festival('yoga-day', 'International Yoga Day', 'Happy Yoga Day', 'Here’s to yoga for a healthy body, a calm mind and a happy heart, today and every day.', ['person-in-lotus-position', 'sun', 'lotus'], 'lagoon'),
].sort((a, b) => a.label.localeCompare(b.label));

export const FESTIVAL_BY_ID = Object.fromEntries(FESTIVALS.map((f) => [f.id, f]));

export const TEMPLATE_BY_ID = Object.fromEntries(TEMPLATES.map((t) => [t.id, t]));
