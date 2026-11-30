export const SAMPLE_USER = {
  id: 'C001',
  name: 'Maria Clara',
  email: 'maria@example.com',
  role: 'Client',
};

// 1. The main categories shown on the initial screen
export const EVENT_CATEGORIES = [
  {
    id: 'CAT01',
    name: 'Wedding Packages',
    icon: '💍',
    description: 'Romantic ceremony and reception packages',
  },
  {
    id: 'CAT02',
    name: 'Debut Packages',
    icon: '👑',
    description: 'Grand 18th birthday celebration packages',
  },
  {
    id: 'CAT03',
    name: 'Baptism Packages',
    icon: '🕊️',
    description: 'Blessed and memorable christening setups',
  },
  {
    id: 'CAT04',
    name: 'Anniversary Packages',
    icon: '🥂',
    description: 'Milestone anniversary celebrations',
  },
];

// 2. Specific packages filtered by category
export const PACKAGES = [
  {
    id: 'PKG001',
    categoryId: 'CAT01',
    categoryName: 'Wedding Packages',
    name: 'Eternal Blush Wedding',
    price: 150000,
    guestCapacity: 200,
    image: 'https://via.placeholder.com/400x300/E8A1BB/FFFFFF?text=Blush+Wedding',
    description: 'A romantic blush pink wedding package with floral arch and elegant styling.',
    inclusions: ['Venue coordination', 'Floral backdrop', 'Table centerpieces', 'Chair covers', 'Basic lighting'],
  },
  {
    id: 'PKG002',
    categoryId: 'CAT01',
    categoryName: 'Wedding Packages',
    name: 'Classic White Pearl Wedding',
    price: 120000,
    guestCapacity: 150,
    image: 'https://via.placeholder.com/400x300/F6DCE6/49323D?text=Classic+Wedding',
    description: 'A timeless all-white ceremony setup with pearl white drapes and crystal candelabras.',
    inclusions: ['Church styling', 'Reception backdrop', 'Bridal bouquet', 'Sound system'],
  },
  {
    id: 'PKG003',
    categoryId: 'CAT02',
    categoryName: 'Debut Packages',
    name: 'Royal Debut Celebration',
    price: 95000,
    guestCapacity: 150,
    image: 'https://via.placeholder.com/400x300/AD5278/FFFFFF?text=Debut+Package',
    description: 'A royal-themed 18th birthday celebration with crown motif and formal wear styling.',
    inclusions: ['Event hosting', 'Stage design', 'Sound system', '18 Roses/Candles setup', 'Guest book'],
  },
  {
    id: 'PKG004',
    categoryId: 'CAT03',
    categoryName: 'Baptism Packages',
    name: 'Garden Baptism Bliss',
    price: 65000,
    guestCapacity: 100,
    image: 'https://via.placeholder.com/400x300/C69A78/FFFFFF?text=Baptism+Package',
    description: 'A garden-inspired baptism package with greenery and white accents.',
    inclusions: ['Venue setup', 'Floral arrangements', 'Certificates frame', 'Candy buffet', 'Program cards'],
  },
];

export const MOTIFS = [
  { id: 'M01', name: 'Blush Pink Wedding', color: '#E8A1BB', available: true },
  { id: 'M02', name: 'Classic White Wedding', color: '#FFFFFF', available: true },
  { id: 'M03', name: 'Royal Blue & Silver', color: '#49323D', available: false },
  { id: 'M04', name: 'Enchanted Garden', color: '#C69A78', available: true },
  { id: 'M05', name: 'Rose Gold Debut', color: '#AD5278', available: true },
];