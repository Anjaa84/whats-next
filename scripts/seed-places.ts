import * as admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'find-next-d109d';
const useEmulator = process.env.USE_FIREBASE_EMULATOR === 'true';

if (useEmulator) {
  process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || 'localhost:8080';
  admin.initializeApp({ projectId: PROJECT_ID });
} else {
  // Use service account key if available, otherwise try ADC
  const saKeyPath = path.join(__dirname, '..', 'firebase', 'service-account-key.json');
  if (fs.existsSync(saKeyPath)) {
    const serviceAccount = JSON.parse(fs.readFileSync(saKeyPath, 'utf8'));
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount), projectId: PROJECT_ID });
  } else {
    admin.initializeApp({ projectId: PROJECT_ID, credential: admin.credential.applicationDefault() });
  }
}

const db = admin.firestore();

interface PlaceSeed {
  name: string;
  neighborhood: string;
  lat: number;
  lng: number;
  category: string;
  indoorOutdoor: string;
  typicalDurationMin: number;
  openingHours: { open: string; close: string; days: number[] };
  tags: string[];
  priceLevel: number;
  popularityHint: number;
  description: string;
}

const places: PlaceSeed[] = [
  // Copenhagen Center
  {
    name: 'Cafe Norden',
    neighborhood: 'Copenhagen Center',
    lat: 55.6789, lng: 12.5790,
    category: 'cafe', indoorOutdoor: 'both', typicalDurationMin: 30,
    openingHours: { open: '08:00', close: '23:00', days: [0,1,2,3,4,5,6] },
    tags: ['coffee', 'brunch', 'people-watching', 'central'],
    priceLevel: 2, popularityHint: 8,
    description: 'Iconic cafe on Strøget with great people-watching from the terrace.',
  },
  {
    name: 'Designmuseum Danmark',
    neighborhood: 'Copenhagen Center',
    lat: 55.6889, lng: 12.5909,
    category: 'museum', indoorOutdoor: 'indoor', typicalDurationMin: 60,
    openingHours: { open: '10:00', close: '18:00', days: [2,3,4,5,6,0] },
    tags: ['design', 'Danish', 'architecture', 'culture'],
    priceLevel: 2, popularityHint: 9,
    description: 'World-class Danish and Scandinavian design spanning centuries.',
  },
  {
    name: 'Nyhavn Canal Walk',
    neighborhood: 'Copenhagen Center',
    lat: 55.6800, lng: 12.5900,
    category: 'canal-walk', indoorOutdoor: 'outdoor', typicalDurationMin: 25,
    openingHours: { open: '00:00', close: '23:59', days: [0,1,2,3,4,5,6] },
    tags: ['scenic', 'canal', 'colorful', 'photography'],
    priceLevel: 1, popularityHint: 10,
    description: "Copenhagen's most iconic waterfront with colorful 17th-century townhouses.",
  },
  {
    name: 'Rundetaarn',
    neighborhood: 'Copenhagen Center',
    lat: 55.6812, lng: 12.5757,
    category: 'viewpoint', indoorOutdoor: 'both', typicalDurationMin: 30,
    openingHours: { open: '10:00', close: '18:00', days: [0,1,2,3,4,5,6] },
    tags: ['viewpoint', 'historic', 'panorama', 'tower'],
    priceLevel: 1, popularityHint: 8,
    description: '17th-century tower with a spiral ramp and panoramic city views.',
  },
  {
    name: 'Illums Bolighus',
    neighborhood: 'Copenhagen Center',
    lat: 55.6782, lng: 12.5775,
    category: 'design-shop', indoorOutdoor: 'indoor', typicalDurationMin: 25,
    openingHours: { open: '10:00', close: '19:00', days: [1,2,3,4,5,6] },
    tags: ['design', 'shopping', 'Danish', 'homeware'],
    priceLevel: 3, popularityHint: 7,
    description: 'Premium Scandinavian design store with curated homeware and gifts.',
  },
  {
    name: 'Torvehallerne',
    neighborhood: 'Copenhagen Center',
    lat: 55.6838, lng: 12.5710,
    category: 'restaurant', indoorOutdoor: 'both', typicalDurationMin: 35,
    openingHours: { open: '10:00', close: '19:00', days: [1,2,3,4,5,6,0] },
    tags: ['food-market', 'smørrebrød', 'local', 'gourmet'],
    priceLevel: 2, popularityHint: 9,
    description: 'Covered food market with stalls offering Danish specialties and global cuisine.',
  },
  {
    name: 'Kongens Nytorv & Royal Theater',
    neighborhood: 'Copenhagen Center',
    lat: 55.6806, lng: 12.5867,
    category: 'viewpoint', indoorOutdoor: 'outdoor', typicalDurationMin: 15,
    openingHours: { open: '00:00', close: '23:59', days: [0,1,2,3,4,5,6] },
    tags: ['royal', 'historic', 'square', 'architecture'],
    priceLevel: 1, popularityHint: 7,
    description: 'Grand square surrounded by palatial buildings and the Royal Danish Theatre.',
  },

  // Nørrebro
  {
    name: 'Assistens Cemetery',
    neighborhood: 'Nørrebro',
    lat: 55.6905, lng: 12.5530,
    category: 'park', indoorOutdoor: 'outdoor', typicalDurationMin: 30,
    openingHours: { open: '07:00', close: '22:00', days: [0,1,2,3,4,5,6] },
    tags: ['park', 'historic', 'peaceful', 'Hans Christian Andersen'],
    priceLevel: 1, popularityHint: 7,
    description: 'Beautiful park-cemetery where locals picnic among graves of famous Danes.',
  },
  {
    name: 'Coffee Collective Jægersborggade',
    neighborhood: 'Nørrebro',
    lat: 55.6920, lng: 12.5545,
    category: 'cafe', indoorOutdoor: 'indoor', typicalDurationMin: 25,
    openingHours: { open: '07:30', close: '18:00', days: [1,2,3,4,5,6,0] },
    tags: ['specialty-coffee', 'third-wave', 'cozy', 'hip'],
    priceLevel: 2, popularityHint: 8,
    description: "Award-winning specialty coffee roasters on one of Copenhagen's coolest streets.",
  },
  {
    name: 'Jægersborggade Street',
    neighborhood: 'Nørrebro',
    lat: 55.6925, lng: 12.5540,
    category: 'design-shop', indoorOutdoor: 'outdoor', typicalDurationMin: 30,
    openingHours: { open: '10:00', close: '18:00', days: [1,2,3,4,5,6] },
    tags: ['boutiques', 'ceramics', 'local-designers', 'artisan'],
    priceLevel: 2, popularityHint: 7,
    description: 'Charming street lined with independent ceramics studios and boutiques.',
  },
  {
    name: 'Mirabelle Bakery',
    neighborhood: 'Nørrebro',
    lat: 55.6890, lng: 12.5570,
    category: 'bakery', indoorOutdoor: 'indoor', typicalDurationMin: 20,
    openingHours: { open: '07:00', close: '18:00', days: [1,2,3,4,5,6,0] },
    tags: ['pastry', 'organic', 'sourdough', 'Danish'],
    priceLevel: 2, popularityHint: 8,
    description: 'Organic bakery famous for sourdough bread and seasonal Danish pastries.',
  },
  {
    name: 'Superkilen Park',
    neighborhood: 'Nørrebro',
    lat: 55.6970, lng: 12.5430,
    category: 'park', indoorOutdoor: 'outdoor', typicalDurationMin: 25,
    openingHours: { open: '00:00', close: '23:59', days: [0,1,2,3,4,5,6] },
    tags: ['urban-art', 'multicultural', 'playground', 'unique'],
    priceLevel: 1, popularityHint: 8,
    description: 'Award-winning urban park celebrating diversity with objects from 60 countries.',
  },

  // Vesterbro
  {
    name: 'Mikkeller Bar',
    neighborhood: 'Vesterbro',
    lat: 55.6710, lng: 12.5560,
    category: 'bar', indoorOutdoor: 'indoor', typicalDurationMin: 35,
    openingHours: { open: '14:00', close: '01:00', days: [1,2,3,4,5,6,0] },
    tags: ['craft-beer', 'Danish', 'hip', 'local'],
    priceLevel: 2, popularityHint: 8,
    description: 'Original taproom of the world-famous Danish craft brewery.',
  },
  {
    name: 'Kødbyen (Meatpacking District)',
    neighborhood: 'Vesterbro',
    lat: 55.6680, lng: 12.5590,
    category: 'restaurant', indoorOutdoor: 'both', typicalDurationMin: 40,
    openingHours: { open: '11:00', close: '22:00', days: [1,2,3,4,5,6,0] },
    tags: ['food', 'trendy', 'galleries', 'nightlife'],
    priceLevel: 2, popularityHint: 8,
    description: 'Trendy food district with restaurants, galleries, and bars in old meatpacking halls.',
  },
  {
    name: 'Halmtorvet & Istedgade Walk',
    neighborhood: 'Vesterbro',
    lat: 55.6695, lng: 12.5570,
    category: 'canal-walk', indoorOutdoor: 'outdoor', typicalDurationMin: 20,
    openingHours: { open: '00:00', close: '23:59', days: [0,1,2,3,4,5,6] },
    tags: ['street-life', 'urban', 'vibrant', 'local'],
    priceLevel: 1, popularityHint: 6,
    description: "Vibrant neighborhood stroll through Vesterbro's buzzing main streets.",
  },
  {
    name: 'Granola Cafe',
    neighborhood: 'Vesterbro',
    lat: 55.6720, lng: 12.5530,
    category: 'cafe', indoorOutdoor: 'indoor', typicalDurationMin: 30,
    openingHours: { open: '07:00', close: '22:00', days: [0,1,2,3,4,5,6] },
    tags: ['retro', 'brunch', 'cozy', 'French-Danish'],
    priceLevel: 2, popularityHint: 8,
    description: 'Charming retro cafe serving excellent brunch in vintage surroundings.',
  },
  {
    name: 'V1 Gallery',
    neighborhood: 'Vesterbro',
    lat: 55.6685, lng: 12.5595,
    category: 'gallery', indoorOutdoor: 'indoor', typicalDurationMin: 25,
    openingHours: { open: '12:00', close: '18:00', days: [2,3,4,5,6] },
    tags: ['contemporary-art', 'street-art', 'gallery', 'free'],
    priceLevel: 1, popularityHint: 6,
    description: 'Leading contemporary art gallery in the Meatpacking District.',
  },

  // Østerbro
  {
    name: 'Fælledparken',
    neighborhood: 'Østerbro',
    lat: 55.7020, lng: 12.5690,
    category: 'park', indoorOutdoor: 'outdoor', typicalDurationMin: 30,
    openingHours: { open: '00:00', close: '23:59', days: [0,1,2,3,4,5,6] },
    tags: ['park', 'sports', 'nature', 'running'],
    priceLevel: 1, popularityHint: 7,
    description: "Copenhagen's largest park, beloved for jogging, picnics, and events.",
  },
  {
    name: 'The Coffee Factory',
    neighborhood: 'Østerbro',
    lat: 55.7005, lng: 12.5720,
    category: 'cafe', indoorOutdoor: 'indoor', typicalDurationMin: 25,
    openingHours: { open: '07:00', close: '18:00', days: [1,2,3,4,5,6,0] },
    tags: ['coffee', 'laptop-friendly', 'local', 'quiet'],
    priceLevel: 1, popularityHint: 6,
    description: 'Neighborhood favorite for quality coffee in a relaxed setting.',
  },
  {
    name: 'Brumleby',
    neighborhood: 'Østerbro',
    lat: 55.6985, lng: 12.5780,
    category: 'viewpoint', indoorOutdoor: 'outdoor', typicalDurationMin: 20,
    openingHours: { open: '00:00', close: '23:59', days: [0,1,2,3,4,5,6] },
    tags: ['historic', 'architecture', 'yellow-houses', 'hidden-gem'],
    priceLevel: 1, popularityHint: 5,
    description: 'Charming 1850s social housing with yellow rowhouses and peaceful courtyards.',
  },
  {
    name: 'Østerbro Bakery (Meyers Bageri)',
    neighborhood: 'Østerbro',
    lat: 55.7010, lng: 12.5735,
    category: 'bakery', indoorOutdoor: 'indoor', typicalDurationMin: 20,
    openingHours: { open: '06:30', close: '18:00', days: [1,2,3,4,5,6,0] },
    tags: ['bakery', 'organic', 'Meyers', 'breakfast'],
    priceLevel: 2, popularityHint: 7,
    description: 'Famous Danish bakery chain known for organic sourdough and seasonal treats.',
  },
  {
    name: 'Langelinie & The Little Mermaid',
    neighborhood: 'Østerbro',
    lat: 55.6929, lng: 12.5994,
    category: 'canal-walk', indoorOutdoor: 'outdoor', typicalDurationMin: 30,
    openingHours: { open: '00:00', close: '23:59', days: [0,1,2,3,4,5,6] },
    tags: ['iconic', 'waterfront', 'sculpture', 'walking'],
    priceLevel: 1, popularityHint: 9,
    description: "Scenic harbor promenade leading to Denmark's most famous statue.",
  },

  // Frederiksberg
  {
    name: 'Frederiksberg Gardens',
    neighborhood: 'Frederiksberg',
    lat: 55.6720, lng: 12.5260,
    category: 'park', indoorOutdoor: 'outdoor', typicalDurationMin: 35,
    openingHours: { open: '06:00', close: '22:00', days: [0,1,2,3,4,5,6] },
    tags: ['romantic', 'palace', 'lake', 'gardens'],
    priceLevel: 1, popularityHint: 8,
    description: 'Romantic English-style gardens with canals, a palace, and roaming herons.',
  },
  {
    name: 'Prolog Coffee',
    neighborhood: 'Frederiksberg',
    lat: 55.6750, lng: 12.5300,
    category: 'cafe', indoorOutdoor: 'indoor', typicalDurationMin: 25,
    openingHours: { open: '07:30', close: '17:00', days: [1,2,3,4,5,6,0] },
    tags: ['specialty-coffee', 'minimal', 'cozy', 'quiet'],
    priceLevel: 2, popularityHint: 7,
    description: 'Minimalist specialty coffee bar with expertly crafted brews.',
  },
  {
    name: 'Cisternerne Museum',
    neighborhood: 'Frederiksberg',
    lat: 55.6710, lng: 12.5270,
    category: 'museum', indoorOutdoor: 'indoor', typicalDurationMin: 40,
    openingHours: { open: '11:00', close: '18:00', days: [2,3,4,5,6,0] },
    tags: ['underground', 'art', 'unique', 'immersive'],
    priceLevel: 2, popularityHint: 7,
    description: 'Underground art museum in former water cisterns beneath Frederiksberg.',
  },
  {
    name: 'Meyers Deli Frederiksberg',
    neighborhood: 'Frederiksberg',
    lat: 55.6760, lng: 12.5320,
    category: 'bakery', indoorOutdoor: 'indoor', typicalDurationMin: 20,
    openingHours: { open: '07:00', close: '19:00', days: [1,2,3,4,5,6,0] },
    tags: ['bakery', 'deli', 'sandwiches', 'organic'],
    priceLevel: 2, popularityHint: 7,
    description: 'Danish deli with organic sandwiches, pastries, and take-away lunch.',
  },
  {
    name: 'Værnedamsvej Street',
    neighborhood: 'Frederiksberg',
    lat: 55.6740, lng: 12.5440,
    category: 'design-shop', indoorOutdoor: 'outdoor', typicalDurationMin: 25,
    openingHours: { open: '10:00', close: '18:00', days: [1,2,3,4,5,6] },
    tags: ['shopping', 'wine-bars', 'French-vibe', 'boutiques'],
    priceLevel: 2, popularityHint: 7,
    description: 'Charming street dubbed "Little Paris" with wine bars, delis, and boutiques.',
  },
];

async function seed(): Promise<void> {
  console.log('Seeding places collection...');

  // Clear existing places
  const existing = await db.collection('places').get();
  const batch1 = db.batch();
  existing.docs.forEach(doc => batch1.delete(doc.ref));
  if (existing.docs.length > 0) {
    await batch1.commit();
    console.log(`Deleted ${existing.docs.length} existing places.`);
  }

  // Seed new places in batches of 10
  for (let i = 0; i < places.length; i += 10) {
    const batch = db.batch();
    const chunk = places.slice(i, i + 10);
    chunk.forEach(place => {
      const ref = db.collection('places').doc();
      batch.set(ref, place);
    });
    await batch.commit();
    console.log(`Seeded places ${i + 1}–${Math.min(i + 10, places.length)}`);
  }

  console.log(`\nDone! Seeded ${places.length} places across 5 neighborhoods.`);

  // Summary
  const neighborhoods = [...new Set(places.map(p => p.neighborhood))];
  for (const n of neighborhoods) {
    const count = places.filter(p => p.neighborhood === n).length;
    console.log(`  ${n}: ${count} places`);
  }
}

seed()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
