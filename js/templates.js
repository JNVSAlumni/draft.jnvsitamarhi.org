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
      message: 'on being selected as Deputy Collector in the BPSC Combined Competitive Examination',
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
    defaults: {
      leadin: 'Wishing you a',
      headline: 'Happy New Year',
      body: 'May the new year bring you good health, happiness and success. Warm wishes from the JNV Sitamarhi alumni family.',
    },
  },
];

const FROM_US = 'Warm wishes from the JNV Sitamarhi alumni family.';
const festival = (id, label, headline, body, stickers, theme, leadin = 'Wishing you a') => ({
  id, label, theme, stickers, values: { leadin, headline, body: `${body} ${FROM_US}` },
});

// Festival presets for greetings: picking one fills the text, stickers and colours.
// No dates: most festivals move every year, so volunteers add one only when they need it.
export const FESTIVALS = [
  festival('bhai-dooj', 'Bhai Dooj', 'Happy Bhai Dooj', 'Celebrating the special bond between brothers and sisters.', ['puja-thali', 'laddoo', 'wrapped-gift'], 'blossom'),
  festival('baisakhi', 'Baisakhi', 'Happy Baisakhi', 'May the harvest festival bring you joy, prosperity and good health.', ['sheaf-of-rice', 'long-drum', 'khanda'], 'gold'),
  festival('bihu', 'Bihu', 'Happy Bihu', 'May Bihu bring joy, togetherness and a bountiful harvest.', ['japi', 'long-drum', 'sheaf-of-rice'], 'sunrise'),
  festival('buddha-purnima', 'Buddha Purnima', 'Happy Buddha Purnima', 'May the teachings of Lord Buddha bring peace and compassion to your life.', ['lotus', 'wheel-of-dharma', 'full-moon'], 'lavender'),
  festival('chhath-puja', 'Chhath Puja', 'Happy Chhath Puja', 'May Chhathi Maiya and the Sun God bless you and your family with health and happiness.', ['chhath-soop', 'sun', 'diya-lamp'], 'marigold'),
  festival('childrens-day', 'Children’s Day', 'Happy Children’s Day', 'Celebrating the curiosity, joy and dreams of every child.', ['balloon', 'kite', 'school'], 'lagoon', 'Wishing everyone a'),
  festival('christmas', 'Christmas', 'Merry Christmas', 'May this season bring you peace, joy and love.', ['christmas-tree', 'wrapped-gift', 'bell'], 'sunrise'),
  festival('dhanteras', 'Dhanteras', 'Happy Dhanteras', 'May this Dhanteras bring wealth, health and good fortune to your home.', ['gold-coins', 'diya-lamp', 'kalash'], 'gold'),
  festival('diwali', 'Diwali', 'Happy Diwali', 'May the festival of lights fill your home with joy, health and prosperity.', ['diya-lamp', 'rangoli', 'sparkler'], 'marigold'),
  festival('durga-puja', 'Durga Puja', 'Happy Durga Puja', 'May Maa Durga bless you and your family with joy, strength and prosperity.', ['dhunuchi', 'shankh', 'hibiscus'], 'sunrise'),
  festival('dussehra', 'Dussehra', 'Happy Dussehra', 'May the victory of good over evil inspire you to walk the path of truth.', ['bow-and-arrow', 'fire', 'fireworks'], 'marigold'),
  festival('easter', 'Easter', 'Happy Easter', 'May this Easter bring you hope, joy and new beginnings.', ['hatching-chick', 'bouquet', 'sun'], 'lagoon'),
  festival('eid-al-adha', 'Eid al-Adha (Bakrid)', 'Eid Mubarak', 'May this Eid bring blessings, peace and happiness to you and your family.', ['eid-lantern', 'star-and-crescent', 'mosque'], 'lagoon', 'Warm wishes on Eid al-Adha'),
  festival('eid-al-fitr', 'Eid al-Fitr', 'Eid Mubarak', 'May this Eid bring peace, happiness and prosperity to you and your family.', ['eid-lantern', 'crescent-moon', 'mosque'], 'lagoon', 'Warm wishes on Eid al-Fitr'),
  festival('gandhi-jayanti', 'Gandhi Jayanti', 'Gandhi Jayanti', 'Let us follow the path of truth, non-violence and simplicity.', ['charkha', 'india-flag', 'dove'], 'tiranga', 'Remembering Bapu on'),
  festival('ganesh-chaturthi', 'Ganesh Chaturthi', 'Happy Ganesh Chaturthi', 'May Lord Ganesha remove every obstacle and bless you with wisdom and prosperity.', ['modak', 'hibiscus', 'marigold-toran'], 'marigold'),
  festival('gudi-padwa', 'Gudi Padwa', 'Happy Gudi Padwa', 'May the new year bring you happiness, health and prosperity.', ['gudi', 'marigold-toran', 'sun'], 'marigold'),
  festival('guru-nanak-jayanti', 'Guru Nanak Jayanti', 'Happy Gurpurab', 'May the teachings of Guru Nanak Dev Ji fill your life with peace and kindness.', ['khanda', 'diya-lamp', 'folded-hands'], 'gold'),
  festival('guru-purnima', 'Guru Purnima', 'Happy Guru Purnima', 'With gratitude to all the teachers and mentors who shaped our lives.', ['rishi', 'full-moon', 'folded-hands'], 'gold'),
  festival('hanuman-jayanti', 'Hanuman Jayanti', 'Happy Hanuman Jayanti', 'May Lord Hanuman bless you with strength, courage and devotion.', ['gada', 'folded-hands', 'om'], 'marigold'),
  festival('holi', 'Holi', 'Happy Holi', 'May the festival of colours fill your life with joy, love and laughter.', ['gulal', 'water-pistol', 'balloon'], 'blossom'),
  festival('independence-day', 'Independence Day', 'Happy Independence Day', 'Let us honour our freedom fighters and celebrate the spirit of free India.', ['india-flag', 'kite', 'sparkles'], 'tiranga'),
  festival('janaki-navami', 'Janaki Navami (Sita Navami)', 'Happy Janaki Navami', 'May Maa Janaki bless every home with love, patience and prosperity.', ['lotus', 'diya-lamp', 'marigold-toran'], 'blossom'),
  festival('janmashtami', 'Janmashtami', 'Happy Janmashtami', 'May Lord Krishna fill your life with love, joy and happiness.', ['matki', 'flute', 'peacock'], 'ocean'),
  festival('lohri', 'Lohri', 'Happy Lohri', 'May the warmth of the Lohri bonfire fill your life with joy and abundance.', ['fire', 'long-drum', 'sheaf-of-rice'], 'sunrise'),
  festival('maha-shivratri', 'Maha Shivratri', 'Happy Maha Shivratri', 'May Lord Shiva bless you with strength, peace and happiness.', ['trishul-damru', 'om', 'diya-lamp'], 'ocean'),
  festival('mahavir-jayanti', 'Mahavir Jayanti', 'Happy Mahavir Jayanti', 'May the teachings of Lord Mahavir guide you towards peace, truth and non-violence.', ['lotus', 'folded-hands', 'diya-lamp'], 'gold'),
  festival('makar-sankranti', 'Makar Sankranti', 'Happy Makar Sankranti', 'May this harvest festival bring warmth, sweetness and new beginnings to your home.', ['kite', 'laddoo', 'sun'], 'gold'),
  festival('navratri', 'Navratri', 'Happy Navratri', 'May Maa Durga bless you with strength, happiness and prosperity.', ['dandiya', 'kalash', 'diya-lamp'], 'sunrise'),
  festival('navroz', 'Navroz (Parsi New Year)', 'Navroz Mubarak', 'May the new year bring you happiness, health and prosperity.', ['fire', 'sparkles', 'bouquet'], 'lavender', 'Warm wishes on the Parsi New Year'),
  festival('new-year', 'New Year', 'Happy New Year', 'May the new year bring you good health, happiness and success.', ['party-popper', 'fireworks', 'sparkles'], 'marigold'),
  festival('onam', 'Onam', 'Happy Onam', 'May this Onam bring you happiness, prosperity and togetherness.', ['pookalam', 'sheaf-of-rice', 'hibiscus'], 'gold'),
  festival('pongal', 'Pongal', 'Happy Pongal', 'May the harvest festival fill your home with prosperity and happiness.', ['pongal-pot', 'sheaf-of-rice', 'sun'], 'marigold'),
  festival('puthandu', 'Puthandu (Tamil New Year)', 'Happy Puthandu', 'May the new year bring you happiness, health and prosperity.', ['kalash', 'marigold-toran', 'sun'], 'gold'),
  festival('raksha-bandhan', 'Raksha Bandhan', 'Happy Raksha Bandhan', 'May the bond of love and care between brothers and sisters grow stronger every year.', ['rakhi', 'wrapped-gift', 'laddoo'], 'blossom'),
  festival('ram-navami', 'Ram Navami', 'Happy Ram Navami', 'May Lord Rama bless you with courage, wisdom and peace.', ['bow-and-arrow', 'diya-lamp', 'marigold-toran'], 'marigold'),
  festival('rath-yatra', 'Rath Yatra', 'Happy Rath Yatra', 'May Lord Jagannath bless you and your family with joy and prosperity.', ['rath', 'folded-hands', 'marigold-toran'], 'marigold'),
  festival('republic-day', 'Republic Day', 'Happy Republic Day', 'Let us celebrate the spirit of our Constitution and the unity of our nation.', ['india-flag', 'classical-building', 'sparkles'], 'tiranga'),
  festival('saraswati-puja', 'Saraswati Puja (Vasant Panchami)', 'Happy Saraswati Puja', 'May Maa Saraswati bless you with wisdom, knowledge and creativity.', ['veena', 'books', 'lotus'], 'gold'),
  festival('teachers-day', 'Teachers’ Day', 'Happy Teachers’ Day', 'Thank you for the lessons, the care and the values that shaped every one of us.', ['teacher', 'books', 'graduation-cap'], 'gold', 'Wishing all our teachers a'),
  festival('ugadi', 'Ugadi', 'Happy Ugadi', 'May the new year bring you happiness, health and prosperity.', ['kalash', 'marigold-toran', 'sun'], 'gold'),
  festival('vishu', 'Vishu', 'Happy Vishu', 'May the new year bring you prosperity, happiness and good fortune.', ['diya-lamp', 'coin', 'sheaf-of-rice'], 'gold'),
  festival('vishwakarma-puja', 'Vishwakarma Puja', 'Happy Vishwakarma Puja', 'May Lord Vishwakarma bless your work with skill, success and safety.', ['hammer-and-wrench', 'gear', 'puja-thali'], 'ocean'),
  festival('yoga-day', 'International Yoga Day', 'Happy Yoga Day', 'Let us embrace yoga for a healthy body and a peaceful mind.', ['person-in-lotus-position', 'sun', 'lotus'], 'lagoon'),
].sort((a, b) => a.label.localeCompare(b.label));

export const FESTIVAL_BY_ID = Object.fromEntries(FESTIVALS.map((f) => [f.id, f]));

export const TEMPLATE_BY_ID = Object.fromEntries(TEMPLATES.map((t) => [t.id, t]));
