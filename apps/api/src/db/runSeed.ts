import { loadConfig } from '../config.js';
import { openDatabase } from './database.js';
import { seedDatabase } from './seed.js';

const config = loadConfig();
const db = openDatabase(config.dbPath);

try {
  seedDatabase(db);

  const tablesCount = (db.prepare('SELECT COUNT(*) AS count FROM tables').get() as { count: number }).count;
  const itemsCount = (db.prepare('SELECT COUNT(*) AS count FROM menu_items').get() as { count: number }).count;
  const staffCount = (db.prepare('SELECT COUNT(*) AS count FROM staff_users').get() as { count: number }).count;

  console.log(
    `[seed] Veritabanı hazır (${config.dbPath}): ${tablesCount} masa, ${itemsCount} ürün, ${staffCount} personel.`,
  );
} finally {
  db.close();
}
