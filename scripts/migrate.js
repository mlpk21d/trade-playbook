import { databasePath, openDatabase, migrateDatabase } from '../server/database.js';
import { strategies } from '../shared/catalog.js';
const filename = databasePath();
const db = openDatabase(filename);
try {
  migrateDatabase(db);
  console.log(`SQLite database ready: ${filename}`);
  console.log(`Indexed ${strategies.length} strategies.`);
} finally { db.close(); }
