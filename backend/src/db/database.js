const { LowSync, MemorySync } = require('lowdb');
const { JSONFileSync } = require('lowdb/node');
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, '../../data/db.json');
const dataDir = path.join(__dirname, '../../data');

let db;

function initDb() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  let adapter;
  try {
    const { JSONFileSync } = require('lowdb/node');
    adapter = new JSONFileSync(dbPath);
  } catch (e) {
    adapter = new MemorySync();
  }

  db = new LowSync(adapter, {
    users: [],
    projects: [],
    tasks: [],
    projectMembers: []
  });

  db.read();

  // Ensure defaults
  db.data.users = db.data.users || [];
  db.data.projects = db.data.projects || [];
  db.data.tasks = db.data.tasks || [];
  db.data.projectMembers = db.data.projectMembers || [];

  db.write();

  return db;
}

function getDb() {
  if (!db) return initDb();
  db.read();
  return db;
}

module.exports = { initDb, getDb };
