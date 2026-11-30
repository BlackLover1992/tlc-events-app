export const SAMPLE_USER = {
  id: 'C001',
  name: 'Maria Clara',
  email: 'maria@example.com',
  role: 'Client',
};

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
  { id: 'M01', name: 'Blush Pink Wedding', color: '#E8A1BB', available: true, reservedDates: ['2025-12-05'] },
  { id: 'M02', name: 'Classic White Wedding', color: '#FFFFFF', available: true, reservedDates: [] },
  { id: 'M03', name: 'Royal Blue & Silver', color: '#49323D', available: false, reservedDates: ['2025-11-20'] },
  { id: 'M04', name: 'Enchanted Garden', color: '#C69A78', available: true, reservedDates: [] },
  { id: 'M05', name: 'Rose Gold Debut', color: '#AD5278', available: true, reservedDates: ['2025-12-18'] },
];

// Sample Bookings for Admin and Staff Management
export const SAMPLE_BOOKINGS = [
  {
    id: 'BK-1001',
    clientName: 'Maria Clara',
    eventType: 'Wedding Packages',
    packageName: 'Eternal Blush Wedding',
    motifName: 'Blush Pink Wedding',
    eventDate: '2025-12-05',
    venue: 'Grand Palazzo Hotel, Manila',
    guestCount: 180,
    totalAmount: 150000,
    downPaymentPaid: 75000,
    status: 'Confirmed',
    assignedStaff: 'Elena Santos',
  },
  {
    id: 'BK-1002',
    clientName: 'Juan Dela Cruz',
    eventType: 'Debut Packages',
    packageName: 'Royal Debut Celebration',
    motifName: 'Rose Gold Debut',
    eventDate: '2025-12-18',
    venue: 'Fernwood Garden, Quezon City',
    guestCount: 140,
    totalAmount: 95000,
    downPaymentPaid: 0,
    status: 'New Inquiry',
    assignedStaff: 'Unassigned',
  },
  {
    id: 'BK-1003',
    clientName: 'Sophia Reyes',
    eventType: 'Baptism Packages',
    packageName: 'Garden Baptism Bliss',
    motifName: 'Enchanted Garden',
    eventDate: '2026-01-10',
    venue: 'St. Jude Parish Hall',
    guestCount: 90,
    totalAmount: 65000,
    downPaymentPaid: 32500,
    status: 'In Preparation',
    assignedStaff: 'Elena Santos',
  },
];

// Sample Staff Checklist items
export const SAMPLE_CHECKLIST = [
  { id: 'TK01', task: 'Confirm venue logistics and sound permit', category: 'Venue', completed: true },
  { id: 'TK02', task: 'Coordinate floral centerpiece delivery with supplier', category: 'Decor', completed: false },
  { id: 'TK03', task: 'Schedule entourage sizing appointment', category: 'Sizing', completed: true },
  { id: 'TK04', task: 'Finalize program line-up with host', category: 'Program', completed: false },
];