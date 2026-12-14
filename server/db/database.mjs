import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';

const SAMPLE_STUDENTS = [
  {
    username: 'mahdi_k',
    displayName: 'مهدی کریمی',
    dormitory: 'خوابگاه شهید چمران · بلوک ۲',
    major: 'مهندسی کامپیوتر · کارشناسی',
    telegramId: '@mahdi_karimi',
    bio: 'بیشتر شب‌ها کتابخانه می‌مونم، نظافت هفتگی برام مهمه.',
    sleepSchedule: 'normal',
    studyNoiseTolerance: 'quiet',
    cleanliness: 'strict',
    smoking: 'no',
    guests: 'rare',
  },
  {
    username: 'amir_m',
    displayName: 'امیرحسین مرادی',
    dormitory: 'خوابگاه شهید چمران · بلوک ۱',
    major: 'مهندسی مکانیک · کارشناسی',
    telegramId: '@amir_moradi',
    bio: 'اهل ورزش و برنامه‌ریزی، مهمان فقط با هماهنگی قبلی.',
    sleepSchedule: 'early',
    studyNoiseTolerance: 'moderate',
    cleanliness: 'average',
    smoking: 'no',
    guests: 'sometimes',
  },
  {
    username: 'parsa_n',
    displayName: 'پارسا نوری',
    dormitory: 'خوابگاه شهید چمران · بلوک ۳',
    major: 'معماری · ارشد',
    telegramId: '@parsa_noori',
    bio: 'پروژه‌محورم و بعضی شب‌ها دیر می‌خوابم، با هدفون کار می‌کنم.',
    sleepSchedule: 'late',
    studyNoiseTolerance: 'flexible',
    cleanliness: 'relaxed',
    smoking: 'outside',
    guests: 'often',
  },
];

export function initDatabase(dbPath = './data/hamotaghi.sqlite') {
  if (dbPath !== ':memory:') {
    mkdirSync(dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
      is_active INTEGER NOT NULL DEFAULT 1,
      is_verified INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS profiles (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      dormitory TEXT NOT NULL DEFAULT 'خوابگاه شهید چمران',
      gender TEXT NOT NULL DEFAULT 'male' CHECK (gender IN ('male', 'female')),
      major TEXT NOT NULL DEFAULT '',
      telegram_id TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      sleep_schedule TEXT NOT NULL DEFAULT 'normal',
      study_noise_tolerance TEXT NOT NULL DEFAULT 'quiet',
      cleanliness TEXT NOT NULL DEFAULT 'average',
      smoking TEXT NOT NULL DEFAULT 'no',
      guests TEXT NOT NULL DEFAULT 'sometimes',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS roommate_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      to_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      intro_message TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(from_user_id, to_user_id)
    );

    CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reporter_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reported_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS roommate_agreements (
      request_id INTEGER PRIMARY KEY REFERENCES roommate_requests(id) ON DELETE CASCADE,
      quiet_hours TEXT NOT NULL DEFAULT '۰۰:۰۰ تا ۰۷:۰۰',
      cleaning_schedule TEXT NOT NULL DEFAULT 'هفتگی و نوبتی (جمعه‌ها)',
      guest_policy TEXT NOT NULL DEFAULT 'فقط با هماهنگی قبلی هر دو نفر',
      shared_expenses TEXT NOT NULL DEFAULT 'تقسیم مساوی هزینه‌های مشترک اتاق',
      updated_by INTEGER REFERENCES users(id),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS blocked_users (
      blocker_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      blocked_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (blocker_user_id, blocked_user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
    CREATE INDEX IF NOT EXISTS idx_requests_to_user ON roommate_requests(to_user_id, status);
    CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
  `);

  // Safe migrations for existing local SQLite files
  const userCols = db.prepare('PRAGMA table_info(users)').all();
  if (!userCols.some((c) => c.name === 'is_verified')) {
    db.exec('ALTER TABLE users ADD COLUMN is_verified INTEGER NOT NULL DEFAULT 0');
  }
  const profileCols = db.prepare('PRAGMA table_info(profiles)').all();
  if (!profileCols.some((c) => c.name === 'gender')) {
    db.exec("ALTER TABLE profiles ADD COLUMN gender TEXT NOT NULL DEFAULT 'male'");
  }
  const reqCols = db.prepare('PRAGMA table_info(roommate_requests)').all();
  if (!reqCols.some((c) => c.name === 'intro_message')) {
    db.exec("ALTER TABLE roommate_requests ADD COLUMN intro_message TEXT NOT NULL DEFAULT ''");
  }

  const countRow = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  if (countRow.count === 0) {
    const adminHash = bcrypt.hashSync('Admin1234!', 10);
    db.prepare(
      'INSERT INTO users (username, password_hash, display_name, role) VALUES (?, ?, ?, ?)',
    ).run('admin', adminHash, 'مدیر سامانه', 'admin');

    const studentHash = bcrypt.hashSync('Student1234!', 10);
    const insertUser = db.prepare(
      'INSERT INTO users (username, password_hash, display_name, role, is_verified) VALUES (?, ?, ?, ?, ?)',
    );
    const insertProfile = db.prepare(`
      INSERT INTO profiles (
        user_id, dormitory, major, telegram_id, bio,
        sleep_schedule, study_noise_tolerance, cleanliness, smoking, guests
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const s of SAMPLE_STUDENTS) {
      const info = insertUser.run(s.username, studentHash, s.displayName, 'student', 1);
      insertProfile.run(
        info.lastInsertRowid,
        s.dormitory,
        s.major,
        s.telegramId,
        s.bio,
        s.sleepSchedule,
        s.studyNoiseTolerance,
        s.cleanliness,
        s.smoking,
        s.guests,
      );
    }
  }

  return db;
}
