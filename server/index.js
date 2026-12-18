import { createApp } from './app.js';
import { databasePath, openDatabase, migrateDatabase } from './database.js';
const port = Number(process.env.PORT || 3001);
const filename = databasePath();
const db = openDatabase(filename);
try {
  migrateDatabase(db);
} catch (error) {
  db.close();
  throw error;
}
const server = createApp(db).listen(port, '127.0.0.1', () => {
  console.log(`SQLite database: ${filename}`);
  console.log(`Trade Playbook listening on http://127.0.0.1:${port}`);
});
function shutdown() {
  server.close(() => { db.close(); });
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
