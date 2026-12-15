import type { DatabaseSync } from 'node:sqlite';
import type { StaffRole, TableZone } from '@ayayogi/shared';
import { runImmediateTransaction } from './database.js';
import { hashPassword } from './password.js';

interface SeedTable {
  id: string;
  name: string;
  zone: TableZone;
  capacity: number;
  sortOrder: number;
}

interface SeedCategory {
  id: string;
  name: string;
  sortOrder: number;
}

interface SeedMenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  priceKurus: number;
  sortOrder: number;
}

interface SeedStaffUser {
  id: string;
  username: string;
  displayName: string;
  password: string;
  role: StaffRole;
}

const SEED_TABLES: SeedTable[] = [
  // Plaj / Şezlong (P1-P8)
  { id: 'P1', name: 'Şezlong P1', zone: 'beach', capacity: 2, sortOrder: 1 },
  { id: 'P2', name: 'Şezlong P2', zone: 'beach', capacity: 2, sortOrder: 2 },
  { id: 'P3', name: 'Şezlong P3', zone: 'beach', capacity: 2, sortOrder: 3 },
  { id: 'P4', name: 'Şezlong P4', zone: 'beach', capacity: 2, sortOrder: 4 },
  { id: 'P5', name: 'Şezlong P5', zone: 'beach', capacity: 4, sortOrder: 5 },
  { id: 'P6', name: 'Şezlong P6', zone: 'beach', capacity: 4, sortOrder: 6 },
  { id: 'P7', name: 'Şezlong P7', zone: 'beach', capacity: 4, sortOrder: 7 },
  { id: 'P8', name: 'Şezlong P8', zone: 'beach', capacity: 4, sortOrder: 8 },
  // Restoran (R1-R8)
  { id: 'R1', name: 'Masa R1', zone: 'restaurant', capacity: 4, sortOrder: 9 },
  { id: 'R2', name: 'Masa R2', zone: 'restaurant', capacity: 4, sortOrder: 10 },
  { id: 'R3', name: 'Masa R3', zone: 'restaurant', capacity: 4, sortOrder: 11 },
  { id: 'R4', name: 'Masa R4', zone: 'restaurant', capacity: 4, sortOrder: 12 },
  { id: 'R5', name: 'Masa R5', zone: 'restaurant', capacity: 6, sortOrder: 13 },
  { id: 'R6', name: 'Masa R6', zone: 'restaurant', capacity: 6, sortOrder: 14 },
  { id: 'R7', name: 'Masa R7', zone: 'restaurant', capacity: 6, sortOrder: 15 },
  { id: 'R8', name: 'Masa R8', zone: 'restaurant', capacity: 6, sortOrder: 16 },
  // Teras (T1-T4)
  { id: 'T1', name: 'Teras T1', zone: 'terrace', capacity: 4, sortOrder: 17 },
  { id: 'T2', name: 'Teras T2', zone: 'terrace', capacity: 4, sortOrder: 18 },
  { id: 'T3', name: 'Teras T3', zone: 'terrace', capacity: 4, sortOrder: 19 },
  { id: 'T4', name: 'Teras T4', zone: 'terrace', capacity: 4, sortOrder: 20 },
];

const SEED_CATEGORIES: SeedCategory[] = [
  { id: 'cat-drinks', name: 'Soğuk İçecekler & Kokteyller', sortOrder: 1 },
  { id: 'cat-snacks', name: 'Atıştırmalıklar', sortOrder: 2 },
  { id: 'cat-mains', name: 'Ana Yemekler & Deniz Ürünleri', sortOrder: 3 },
  { id: 'cat-desserts', name: 'Tatlılar & Kahveler', sortOrder: 4 },
];

const SEED_MENU_ITEMS: SeedMenuItem[] = [
  // Soğuk İçecekler & Kokteyller
  {
    id: 'item-limonata',
    categoryId: 'cat-drinks',
    name: 'Ev Yapımı Naneli Limonata',
    description: 'Taze Çeşme limonu, bahçe nanesi ve kırık buz ile',
    priceKurus: 14500,
    sortOrder: 1,
  },
  {
    id: 'item-buzlu-latte',
    categoryId: 'cat-drinks',
    name: 'Buzlu Latte',
    description: 'Çift shot espresso, soğuk süt ve buz',
    priceKurus: 16500,
    sortOrder: 2,
  },
  {
    id: 'item-ayayogi-spritz',
    categoryId: 'cat-drinks',
    name: 'AyaYogi Mandarin Spritz',
    description: 'Bodrum mandalinası püresi, maden suyu ve taze biberiye',
    priceKurus: 32000,
    sortOrder: 3,
  },
  {
    id: 'item-mojito',
    categoryId: 'cat-drinks',
    name: 'Klasik Mojito',
    description: 'Taze nane yaprakları, misket limonu ve esmer şeker',
    priceKurus: 34000,
    sortOrder: 4,
  },
  // Atıştırmalıklar
  {
    id: 'item-patates',
    categoryId: 'cat-snacks',
    name: 'Trüflü & Parmesanlı Patates',
    description: 'Çıtır patates kızartması, trüf yağı ve rendelenmiş parmesan',
    priceKurus: 22000,
    sortOrder: 5,
  },
  {
    id: 'item-kalamar',
    categoryId: 'cat-snacks',
    name: 'Çıtır Kalamar Tava',
    description: 'Özel tarator sos ve taze limon eşliğinde',
    priceKurus: 44000,
    sortOrder: 6,
  },
  {
    id: 'item-ege-tabagi',
    categoryId: 'cat-snacks',
    name: 'Ege Meze Tabağı',
    description: 'Girit ezme, fava, deniz börülcesi ve kızarmış ekşi maya ekmek',
    priceKurus: 36000,
    sortOrder: 7,
  },
  {
    id: 'item-club-sandvic',
    categoryId: 'cat-snacks',
    name: 'Izgara Tavuklu Club Sandviç',
    description: 'Avokado, marul, domates ve patates kızartması ile',
    priceKurus: 33000,
    sortOrder: 8,
  },
  // Ana Yemekler & Deniz Ürünleri
  {
    id: 'item-levrek',
    categoryId: 'cat-mains',
    name: 'Izgara Çeşme Levrek',
    description: 'Roka salatası, fırın bebek patates ve zeytinyağlı limon sos',
    priceKurus: 64000,
    sortOrder: 9,
  },
  {
    id: 'item-burger',
    categoryId: 'cat-mains',
    name: 'AyaYogi Smash Burger',
    description: 'Çift köfte, cheddar peyniri, karamelize soğan ve patates',
    priceKurus: 48000,
    sortOrder: 10,
  },
  {
    id: 'item-karides-linguine',
    categoryId: 'cat-mains',
    name: 'Karidesli Linguine',
    description: 'Sarımsaklı zeytinyağı, cherry domates ve taze fesleğen',
    priceKurus: 52000,
    sortOrder: 11,
  },
  {
    id: 'item-burrata-salata',
    categoryId: 'cat-mains',
    name: 'Izgara Şeftali & Burrata Salata',
    description: 'Bebek roka, kavrulmuş badem ve nar ekşisi sos',
    priceKurus: 41000,
    sortOrder: 12,
  },
  // Tatlılar & Kahveler
  {
    id: 'item-san-sebastian',
    categoryId: 'cat-desserts',
    name: 'San Sebastian Cheesecake',
    description: 'Sıcak Belçika çikolata sosu ile',
    priceKurus: 28000,
    sortOrder: 13,
  },
  {
    id: 'item-dondurma',
    categoryId: 'cat-desserts',
    name: 'Sakızlı Çeşme Dondurması',
    description: 'Damla sakızlı ve karadutlu 3 top artisan dondurma',
    priceKurus: 19500,
    sortOrder: 14,
  },
  {
    id: 'item-turk-kahvesi',
    categoryId: 'cat-desserts',
    name: 'Damla Sakızlı Türk Kahvesi',
    description: 'Geleneksel lokum ve soğuk su eşliğinde',
    priceKurus: 11000,
    sortOrder: 15,
  },
  {
    id: 'item-espresso-tonic',
    categoryId: 'cat-desserts',
    name: 'Espresso Tonic',
    description: 'Çift shot espresso, soğuk tonik ve portakal kabuğu',
    priceKurus: 17500,
    sortOrder: 16,
  },
];

const SEED_STAFF_USERS: SeedStaffUser[] = [
  {
    id: 'staff-admin',
    username: 'yonetici',
    displayName: 'AyaYogi Yönetici',
    password: 'ayayogi2026',
    role: 'admin',
  },
  {
    id: 'staff-waiter',
    username: 'garson',
    displayName: 'Plaj & Salon Garson',
    password: 'garson2026',
    role: 'waiter',
  },
  {
    id: 'staff-kitchen',
    username: 'mutfak',
    displayName: 'Mutfak & Bar',
    password: 'mutfak2026',
    role: 'kitchen',
  },
];

export function seedDatabase(db: DatabaseSync): void {
  runImmediateTransaction(db, () => {
    const insertTable = db.prepare(`
      INSERT OR IGNORE INTO tables (id, name, zone, capacity, status, current_session_id, sort_order)
      VALUES (?, ?, ?, ?, 'available', NULL, ?)
    `);
    for (const table of SEED_TABLES) {
      insertTable.run(table.id, table.name, table.zone, table.capacity, table.sortOrder);
    }

    const insertCategory = db.prepare(`
      INSERT OR IGNORE INTO menu_categories (id, name, sort_order)
      VALUES (?, ?, ?)
    `);
    for (const category of SEED_CATEGORIES) {
      insertCategory.run(category.id, category.name, category.sortOrder);
    }

    const insertItem = db.prepare(`
      INSERT OR IGNORE INTO menu_items (id, category_id, name, description, price_kurus, is_available, sort_order)
      VALUES (?, ?, ?, ?, ?, 1, ?)
    `);
    for (const item of SEED_MENU_ITEMS) {
      insertItem.run(
        item.id,
        item.categoryId,
        item.name,
        item.description,
        item.priceKurus,
        item.sortOrder,
      );
    }

    const now = new Date().toISOString();
    const insertStaff = db.prepare(`
      INSERT OR IGNORE INTO staff_users (id, username, display_name, password_hash, role, is_active, created_at)
      VALUES (?, ?, ?, ?, ?, 1, ?)
    `);
    for (const user of SEED_STAFF_USERS) {
      insertStaff.run(
        user.id,
        user.username,
        user.displayName,
        hashPassword(user.password),
        user.role,
        now,
      );
    }
  });
}
