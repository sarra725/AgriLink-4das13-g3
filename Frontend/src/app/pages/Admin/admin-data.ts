import { Role } from '../../enumeration/role';

export type AdminStatus = 'ACTIVE' | 'INACTIVE' | 'PENDING';
export interface AdminUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  location: string;
  organization: string;
  role: Role;
  status: AdminStatus;
  joined: string;
}

export interface AdminActivity {
  id: number;
  title: string;
  detail: string;
  date: string;
  category: 'USER' | 'ROLE' | 'SYSTEM';
}

export const ADMIN_ROLES = [
  { value: Role.ADMIN, label: 'Administrator', description: 'Platform supervision and user administration.', permissions: ['View platform statistics', 'Manage user accounts', 'Assign roles', 'Review activity'] },
  { value: Role.AGRICULTEUR, label: 'Farmer', description: 'Farm management, stock and market offers.', permissions: ['Manage own farms', 'Manage own offers', 'Process own orders', 'Track deliveries'] },
  { value: Role.CLIENT, label: 'Customer', description: 'Market purchases and order tracking.', permissions: ['Browse products', 'Place orders', 'Manage own payments', 'Track own deliveries'] },
  { value: Role.TRANSPORTEUR, label: 'Carrier', description: 'Vehicle management and delivery operations.', permissions: ['Manage own vehicles', 'View assigned deliveries', 'Update delivery status', 'Confirm delivery'] },
] as const;

const people: [string, string, Role, AdminStatus, string, string][] = [
  ['Amira', 'Ben Salem', Role.ADMIN, 'ACTIVE', 'Tunis', 'AgriLink'],
  ['Nour', 'Gharbi', Role.AGRICULTEUR, 'ACTIVE', 'Nabeul', 'Green Valley Farm'],
  ['Yassine', 'Trabelsi', Role.CLIENT, 'ACTIVE', 'Ariana', ''],
  ['Sami', 'Mansouri', Role.TRANSPORTEUR, 'ACTIVE', 'Tunis', 'Agri Express'],
  ['Leila', 'Bouzid', Role.AGRICULTEUR, 'ACTIVE', 'Béja', 'Olive Grove Farm'],
  ['Ines', 'Jaziri', Role.CLIENT, 'PENDING', 'Sousse', ''],
  ['Mehdi', 'Saidi', Role.CLIENT, 'ACTIVE', 'Bizerte', ''],
  ['Rim', 'Khelifi', Role.AGRICULTEUR, 'ACTIVE', 'Kairouan', 'Les Jardins du Nord'],
  ['Karim', 'Hamdi', Role.TRANSPORTEUR, 'PENDING', 'Ben Arous', 'Harvest Logistics'],
  ['Sara', 'Ayari', Role.CLIENT, 'INACTIVE', 'Tunis', ''],
  ['Maya', 'Ben Ali', Role.CLIENT, 'ACTIVE', 'Monastir', ''],
  ['Omar', 'Bouazizi', Role.AGRICULTEUR, 'INACTIVE', 'Sfax', 'Sunrise Farm'],
  ['Nesrine', 'Chérif', Role.CLIENT, 'ACTIVE', 'Nabeul', ''],
  ['Walid', 'Haddad', Role.TRANSPORTEUR, 'ACTIVE', 'Ariana', 'Northline Transport'],
  ['Rania', 'Masmoudi', Role.CLIENT, 'ACTIVE', 'Tunis', ''],
  ['Fares', 'Jelassi', Role.AGRICULTEUR, 'ACTIVE', 'Jendouba', 'Meadow Farm'],
];

export const DEMO_USERS: AdminUser[] = people.map(([firstName, lastName, role, status, location, organization], index) => ({
  id: 101 + index, firstName, lastName, role, status, location, organization,
  email: `${firstName.toLowerCase()}.${lastName.toLowerCase().replace(/\s/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')}@example.com`,
  phone: '+216 00 000 ' + String(index + 1).padStart(3, '0'),
  joined: `2026-12-${String(24 - index).padStart(2, '0')}`
}));

export const DEMO_ACTIVITY: AdminActivity[] = [
  { id: 3, title: 'New customer registered', detail: 'Ines Jaziri · Pending review', category: 'USER', date: '2026-12-24T10:30:00' },
  { id: 2, title: 'Carrier account activated', detail: 'Walid Haddad · Carrier', category: 'USER', date: '2026-12-24T09:12:00' },
  { id: 1, title: 'Farmer role assigned', detail: 'Nour Gharbi · Farmer', category: 'ROLE', date: '2026-12-23T16:20:00' }
];

// Simulated operational figures, not connected to a real backend.
export const MODULE_STATS = [
  { name: 'Farm management', description: 'Farms and harvest activity', primary: 24, unit: 'Farms', secondary: '18 active harvest lots', icon: '01', color: '#4d7c4f' },
  { name: 'Crop health', description: 'Monitoring and diagnostics', primary: 38, unit: 'Reports', secondary: '6 open alerts', icon: '02', color: '#b68a3d' },
  { name: 'Farm shop', description: 'Marketplace and purchases', primary: 126, unit: 'Orders', secondary: '54 active offers', icon: '03', color: '#2a5e41' },
  { name: 'Transport', description: 'Delivery and vehicle operations', primary: 89, unit: 'Deliveries', secondary: '12 vehicles · 71 delivered', icon: '04', color: '#607b82' },
  { name: 'Community', description: 'Publications and participation', primary: 42, unit: 'Posts', secondary: '118 interactions', icon: '05', color: '#a36c45' },
];

export const DEMO_TRENDS = {
  week: [
    { label: 'Mon', orders: 7, deliveries: 5 }, { label: 'Tue', orders: 12, deliveries: 9 },
    { label: 'Wed', orders: 9, deliveries: 7 }, { label: 'Thu', orders: 18, deliveries: 12 },
    { label: 'Fri', orders: 14, deliveries: 10 }, { label: 'Sat', orders: 21, deliveries: 16 },
    { label: 'Sun', orders: 15, deliveries: 12 },
  ],
  month: [
    { label: 'Week 1', orders: 24, deliveries: 17 }, { label: 'Week 2', orders: 31, deliveries: 23 },
    { label: 'Week 3', orders: 29, deliveries: 19 }, { label: 'Week 4', orders: 42, deliveries: 30 },
  ],
};
