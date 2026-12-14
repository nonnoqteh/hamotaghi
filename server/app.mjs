import { existsSync } from 'node:fs';
import { join } from 'node:path';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { initDatabase } from './db/database.mjs';
import { createRateLimiter } from './middleware/rateLimit.mjs';

const UNSAFE_DEFAULT_SECRETS = new Set([
  '',
  'dev-only-hamotaghi-secret',
  'change-me-in-local-env',
]);

const VALID_SLEEP = new Set(['early', 'normal', 'late']);
const VALID_NOISE = new Set(['quiet', 'moderate', 'flexible']);
const VALID_CLEAN = new Set(['strict', 'average', 'relaxed']);
const VALID_SMOKE = new Set(['no', 'outside', 'yes']);
const VALID_GUESTS = new Set(['rare', 'sometimes', 'often']);

function sendOk(res, data, status = 200) {
  return res.status(status).json({ ok: true, data });
}

function sendError(res, status, code, message) {
  return res.status(status).json({ ok: false, error: { code, message } });
}

function mapUserRow(row) {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    role: row.role,
    isActive: Boolean(row.is_active),
    isVerified: Boolean(row.is_verified),
    createdAt: row.created_at,
  };
}

function mapProfileRow(row) {
  if (!row) return null;
  return {
    userId: row.user_id,
    dormitory: row.dormitory,
    gender: row.gender || 'male',
    major: row.major,
    telegramId: row.telegram_id,
    bio: row.bio,
    sleepSchedule: row.sleep_schedule,
    studyNoiseTolerance: row.study_noise_tolerance,
    cleanliness: row.cleanliness,
    smoking: row.smoking,
    guests: row.guests,
    updatedAt: row.updated_at,
  };
}

export function createApp({
  dbPath = './data/hamotaghi.sqlite',
  jwtSecret = process.env.JWT_SECRET || 'dev-only-hamotaghi-secret',
  nodeEnv = process.env.NODE_ENV || 'development',
  authRateLimitMax = 25,
  authRateLimitWindowMs = 15 * 60 * 1000,
  staticDir = null,
} = {}) {
  if (
    nodeEnv === 'production' &&
    (UNSAFE_DEFAULT_SECRETS.has(jwtSecret) || jwtSecret.length < 16)
  ) {
    throw new Error(
      'JWT_SECRET must be set to a strong secret (at least 16 chars) in production.',
    );
  }

  const db = initDatabase(dbPath);
  const app = express();
  const authLimiter = createRateLimiter({
    max: authRateLimitMax,
    windowMs: authRateLimitWindowMs,
  });

  app.use(cors());
  app.use(express.json());

  function signToken(user) {
    return jwt.sign(
      { sub: user.id, username: user.username, role: user.role },
      jwtSecret,
      { expiresIn: '7d' },
    );
  }

  function requireAuth(req, res, next) {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) {
      return sendError(res, 401, 'UNAUTHORIZED', 'لطفاً ابتدا وارد حساب خود شوید.');
    }

    try {
      const payload = jwt.verify(token, jwtSecret);
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub);
      if (!user || !user.is_active) {
        return sendError(res, 401, 'UNAUTHORIZED', 'حساب کاربری معتبر نیست یا غیرفعال شده است.');
      }
      req.user = user;
      return next();
    } catch {
      return sendError(res, 401, 'UNAUTHORIZED', 'نشست شما منقضی شده است.');
    }
  }

  function requireAdmin(req, res, next) {
    if (req.user?.role !== 'admin') {
      return sendError(res, 403, 'FORBIDDEN', 'دسترسی فقط برای مدیر سامانه مجاز است.');
    }
    return next();
  }

  app.get('/api/v1/health', (_req, res) => {
    sendOk(res, { status: 'healthy' });
  });

  app.post('/api/v1/auth/register', authLimiter, (req, res) => {
    const username = String(req.body?.username || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const displayName = String(req.body?.displayName || '').trim();

    if (username.length < 3 || password.length < 6 || displayName.length < 2) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'نام کاربری (حداقل ۳ کاراکتر)، نام نمایشی و رمز عبور (حداقل ۶ کاراکتر) الزامی است.',
      );
    }

    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existing) {
      return sendError(res, 409, 'CONFLICT', 'این نام کاربری قبلاً ثبت شده است.');
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const info = db
      .prepare('INSERT INTO users (username, password_hash, display_name, role) VALUES (?, ?, ?, ?)')
      .run(username, passwordHash, displayName, 'student');
    db.prepare('INSERT INTO profiles (user_id) VALUES (?)').run(info.lastInsertRowid);

    const created = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
    const user = mapUserRow(created);
    return sendOk(res, { token: signToken(user), user }, 201);
  });

  app.post('/api/v1/auth/login', authLimiter, (req, res) => {
    const username = String(req.body?.username || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    const row = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (!row || !bcrypt.compareSync(password, row.password_hash)) {
      return sendError(res, 401, 'UNAUTHORIZED', 'نام کاربری یا رمز عبور اشتباه است.');
    }
    if (!row.is_active) {
      return sendError(res, 403, 'FORBIDDEN', 'این حساب کاربری توسط مدیر غیرفعال شده است.');
    }

    const user = mapUserRow(row);
    return sendOk(res, { token: signToken(user), user });
  });

  app.get('/api/v1/profile/me', requireAuth, (req, res) => {
    const profileRow = db
      .prepare('SELECT * FROM profiles WHERE user_id = ?')
      .get(req.user.id);
    return sendOk(res, {
      user: mapUserRow(req.user),
      profile: mapProfileRow(profileRow),
    });
  });

  app.put('/api/v1/profile/me', requireAuth, (req, res) => {
    const body = req.body || {};
    const displayName =
      typeof body.displayName === 'string' && body.displayName.trim().length >= 2
        ? body.displayName.trim()
        : req.user.display_name;
    const dormitory = String(body.dormitory || 'خوابگاه شهید چمران').trim();
    const gender = body.gender === 'female' ? 'female' : 'male';
    const major = String(body.major || '').trim();
    const telegramId = String(body.telegramId || '').trim();
    const bio = String(body.bio || '').trim();
    const sleepSchedule = String(body.sleepSchedule || 'normal');
    const studyNoiseTolerance = String(body.studyNoiseTolerance || 'quiet');
    const cleanliness = String(body.cleanliness || 'average');
    const smoking = String(body.smoking || 'no');
    const guests = String(body.guests || 'sometimes');

    if (
      !VALID_SLEEP.has(sleepSchedule) ||
      !VALID_NOISE.has(studyNoiseTolerance) ||
      !VALID_CLEAN.has(cleanliness) ||
      !VALID_SMOKE.has(smoking) ||
      !VALID_GUESTS.has(guests)
    ) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'مقادیر سبک زندگی نامعتبر است.');
    }

    db.prepare('UPDATE users SET display_name = ? WHERE id = ?').run(displayName, req.user.id);
    db.prepare(`
      INSERT INTO profiles (
        user_id, dormitory, gender, major, telegram_id, bio,
        sleep_schedule, study_noise_tolerance, cleanliness, smoking, guests, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(user_id) DO UPDATE SET
        dormitory = excluded.dormitory,
        gender = excluded.gender,
        major = excluded.major,
        telegram_id = excluded.telegram_id,
        bio = excluded.bio,
        sleep_schedule = excluded.sleep_schedule,
        study_noise_tolerance = excluded.study_noise_tolerance,
        cleanliness = excluded.cleanliness,
        smoking = excluded.smoking,
        guests = excluded.guests,
        updated_at = datetime('now')
    `).run(
      req.user.id,
      dormitory,
      gender,
      major,
      telegramId,
      bio,
      sleepSchedule,
      studyNoiseTolerance,
      cleanliness,
      smoking,
      guests,
    );

    const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    const updatedProfile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.user.id);
    return sendOk(res, {
      user: mapUserRow(updatedUser),
      profile: mapProfileRow(updatedProfile),
    });
  });

  app.get('/api/v1/roommates', requireAuth, (req, res) => {
    const gender = String(req.query.gender || 'all');
    const dormitory = String(req.query.dormitory || '').trim().toLowerCase();
    const nonSmokingOnly = req.query.nonSmokingOnly === 'true';
    const rawLimit = Number(req.query.limit ?? 12);
    const rawOffset = Number(req.query.offset ?? 0);
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 50) : 12;
    const offset = Number.isFinite(rawOffset) ? Math.max(Math.trunc(rawOffset), 0) : 0;

    const conditions = [
      'u.id != ?',
      'u.is_active = 1',
      "u.role = 'student'",
      'NOT EXISTS (SELECT 1 FROM blocked_users b WHERE (b.blocker_user_id = ? AND b.blocked_user_id = u.id) OR (b.blocker_user_id = u.id AND b.blocked_user_id = ?))',
    ];
    const params = [req.user.id, req.user.id, req.user.id];

    if (gender === 'male' || gender === 'female') {
      conditions.push('p.gender = ?');
      params.push(gender);
    }
    if (dormitory && dormitory !== 'all') {
      conditions.push('LOWER(p.dormitory) LIKE ?');
      params.push(`%${dormitory}%`);
    }
    if (nonSmokingOnly) {
      conditions.push("p.smoking = 'no'");
    }

    const whereClause = conditions.join(' AND ');
    const total = db
      .prepare(`SELECT COUNT(*) AS c FROM users u JOIN profiles p ON p.user_id = u.id WHERE ${whereClause}`)
      .get(...params).c;

    const rows = db
      .prepare(`
        SELECT u.id, u.display_name, u.is_verified, p.dormitory, p.gender, p.major, p.bio,
               p.sleep_schedule, p.study_noise_tolerance, p.cleanliness, p.smoking, p.guests
        FROM users u
        JOIN profiles p ON p.user_id = u.id
        WHERE ${whereClause}
        ORDER BY p.updated_at DESC
        LIMIT ? OFFSET ?
      `)
      .all(...params, limit, offset);

    const candidates = rows.map((r) => ({
      id: String(r.id),
      displayName: r.display_name,
      isVerified: Boolean(r.is_verified),
      dormitory: r.dormitory,
      gender: r.gender || 'male',
      major: r.major || 'رشته ثبت‌نشده',
      bio: r.bio || undefined,
      profile: {
        sleepSchedule: r.sleep_schedule,
        studyNoiseTolerance: r.study_noise_tolerance,
        cleanliness: r.cleanliness,
        smoking: r.smoking,
        guests: r.guests,
      },
    }));

    return sendOk(res, { candidates, total, limit, offset });
  });

  app.post('/api/v1/requests', requireAuth, (req, res) => {
    const toUserId = Number(req.body?.toUserId);
    const introMessage = String(req.body?.introMessage || '').trim().slice(0, 300);
    if (!Number.isInteger(toUserId) || toUserId === req.user.id) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'کاربر مقصد معتبر نیست.');
    }

    const target = db
      .prepare('SELECT id FROM users WHERE id = ? AND is_active = 1')
      .get(toUserId);
    if (!target) {
      return sendError(res, 404, 'NOT_FOUND', 'دانشجوی مورد نظر پیدا نشد.');
    }

    const blocked = db
      .prepare(
        'SELECT 1 FROM blocked_users WHERE (blocker_user_id = ? AND blocked_user_id = ?) OR (blocker_user_id = ? AND blocked_user_id = ?)',
      )
      .get(req.user.id, toUserId, toUserId, req.user.id);
    if (blocked) {
      return sendError(res, 403, 'FORBIDDEN', 'امکان ارسال درخواست به این کاربر وجود ندارد.');
    }

    try {
      const info = db
        .prepare(
          'INSERT INTO roommate_requests (from_user_id, to_user_id, intro_message) VALUES (?, ?, ?)',
        )
        .run(req.user.id, toUserId, introMessage);
      const created = db
        .prepare('SELECT * FROM roommate_requests WHERE id = ?')
        .get(info.lastInsertRowid);
      return sendOk(res, { request: created }, 201);
    } catch {
      return sendError(res, 409, 'CONFLICT', 'درخواست هم‌اتاقی قبلاً ارسال شده است.');
    }
  });

  app.get('/api/v1/requests', requireAuth, (req, res) => {
    const rows = db
      .prepare(`
        SELECT r.id, r.from_user_id, r.to_user_id, r.intro_message, r.status, r.created_at,
               fu.display_name AS from_name, fp.telegram_id AS from_telegram, fp.dormitory AS from_dorm,
               tu.display_name AS to_name, tp.telegram_id AS to_telegram, tp.dormitory AS to_dorm
        FROM roommate_requests r
        JOIN users fu ON fu.id = r.from_user_id
        LEFT JOIN profiles fp ON fp.user_id = fu.id
        JOIN users tu ON tu.id = r.to_user_id
        LEFT JOIN profiles tp ON tp.user_id = tu.id
        WHERE r.from_user_id = ? OR r.to_user_id = ?
        ORDER BY r.created_at DESC
      `)
      .all(req.user.id, req.user.id);

    const requests = rows.map((r) => ({
      id: r.id,
      fromUserId: r.from_user_id,
      toUserId: r.to_user_id,
      fromName: r.from_name,
      toName: r.to_name,
      dormitory: r.from_user_id === req.user.id ? r.to_dorm : r.from_dorm,
      introMessage: r.intro_message || '',
      status: r.status,
      direction: r.from_user_id === req.user.id ? 'outgoing' : 'incoming',
      contactTelegram:
        r.status === 'accepted'
          ? r.from_user_id === req.user.id
            ? r.to_telegram
            : r.from_telegram
          : null,
      createdAt: r.created_at,
    }));

    return sendOk(res, { requests });
  });

  app.patch('/api/v1/requests/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    const status = String(req.body?.status || '');
    if (!['accepted', 'rejected'].includes(status)) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'وضعیت باید accepted یا rejected باشد.');
    }

    const existing = db.prepare('SELECT * FROM roommate_requests WHERE id = ?').get(id);
    if (!existing) {
      return sendError(res, 404, 'NOT_FOUND', 'درخواست پیدا نشد.');
    }
    if (existing.to_user_id !== req.user.id) {
      return sendError(res, 403, 'FORBIDDEN', 'فقط گیرنده می‌تواند وضعیت درخواست را تغییر دهد.');
    }

    db.prepare('UPDATE roommate_requests SET status = ? WHERE id = ?').run(status, id);
    const updated = db.prepare('SELECT * FROM roommate_requests WHERE id = ?').get(id);
    return sendOk(res, { request: updated });
  });

  function loadAuthorizedAcceptedRequest(req, res) {
    const id = Number(req.params.id);
    const reqRow = db.prepare('SELECT * FROM roommate_requests WHERE id = ?').get(id);
    if (!reqRow) {
      sendError(res, 404, 'NOT_FOUND', 'درخواست پیدا نشد.');
      return null;
    }
    if (reqRow.from_user_id !== req.user.id && reqRow.to_user_id !== req.user.id) {
      sendError(res, 403, 'FORBIDDEN', 'شما به این توافق‌نامه دسترسی ندارید.');
      return null;
    }
    if (reqRow.status !== 'accepted') {
      sendError(res, 400, 'VALIDATION_ERROR', 'توافق‌نامه فقط پس از پذیرش درخواست فعال می‌شود.');
      return null;
    }
    return reqRow;
  }

  function mapAgreementRow(row, requestId) {
    return {
      requestId,
      quietHours: row?.quiet_hours || '۰۰:۰۰ تا ۰۷:۰۰',
      cleaningSchedule: row?.cleaning_schedule || 'هفتگی و نوبتی (جمعه‌ها)',
      guestPolicy: row?.guest_policy || 'فقط با هماهنگی قبلی هر دو نفر',
      sharedExpenses: row?.shared_expenses || 'تقسیم مساوی هزینه‌های مشترک اتاق',
      updatedAt: row?.updated_at || null,
    };
  }

  app.get('/api/v1/requests/:id/agreement', requireAuth, (req, res) => {
    const reqRow = loadAuthorizedAcceptedRequest(req, res);
    if (!reqRow) return;
    const row = db
      .prepare('SELECT * FROM roommate_agreements WHERE request_id = ?')
      .get(reqRow.id);
    return sendOk(res, { agreement: mapAgreementRow(row, reqRow.id) });
  });

  app.put('/api/v1/requests/:id/agreement', requireAuth, (req, res) => {
    const reqRow = loadAuthorizedAcceptedRequest(req, res);
    if (!reqRow) return;

    const quietHours = String(req.body?.quietHours || '۰۰:۰۰ تا ۰۷:۰۰').trim().slice(0, 120);
    const cleaningSchedule = String(req.body?.cleaningSchedule || 'هفتگی و نوبتی (جمعه‌ها)').trim().slice(0, 160);
    const guestPolicy = String(req.body?.guestPolicy || 'فقط با هماهنگی قبلی هر دو نفر').trim().slice(0, 160);
    const sharedExpenses = String(req.body?.sharedExpenses || 'تقسیم مساوی هزینه‌های مشترک اتاق').trim().slice(0, 160);

    db.prepare(`
      INSERT INTO roommate_agreements (
        request_id, quiet_hours, cleaning_schedule, guest_policy, shared_expenses, updated_by, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(request_id) DO UPDATE SET
        quiet_hours = excluded.quiet_hours,
        cleaning_schedule = excluded.cleaning_schedule,
        guest_policy = excluded.guest_policy,
        shared_expenses = excluded.shared_expenses,
        updated_by = excluded.updated_by,
        updated_at = datetime('now')
    `).run(reqRow.id, quietHours, cleaningSchedule, guestPolicy, sharedExpenses, req.user.id);

    const updated = db
      .prepare('SELECT * FROM roommate_agreements WHERE request_id = ?')
      .get(reqRow.id);
    return sendOk(res, { agreement: mapAgreementRow(updated, reqRow.id) });
  });

  app.post('/api/v1/reports', requireAuth, (req, res) => {
    const reportedUserId = Number(req.body?.reportedUserId);
    const reason = String(req.body?.reason || '').trim().slice(0, 400);

    if (!Number.isInteger(reportedUserId) || reportedUserId === req.user.id) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'کاربر مورد نظر معتبر نیست.');
    }
    if (reason.length < 3) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'لطفاً دلیل گزارش را به صورت کوتاه بنویسید.');
    }

    const target = db.prepare('SELECT id FROM users WHERE id = ?').get(reportedUserId);
    if (!target) {
      return sendError(res, 404, 'NOT_FOUND', 'کاربر پیدا نشد.');
    }

    const info = db
      .prepare('INSERT INTO reports (reporter_user_id, reported_user_id, reason) VALUES (?, ?, ?)')
      .run(req.user.id, reportedUserId, reason);
    const created = db.prepare('SELECT * FROM reports WHERE id = ?').get(info.lastInsertRowid);
    return sendOk(res, { report: created }, 201);
  });

  app.get('/api/v1/blocks', requireAuth, (req, res) => {
    const rows = db
      .prepare(`
        SELECT b.blocked_user_id AS id, u.display_name AS displayName, u.username, b.created_at AS createdAt
        FROM blocked_users b
        JOIN users u ON u.id = b.blocked_user_id
        WHERE b.blocker_user_id = ?
        ORDER BY b.created_at DESC
      `)
      .all(req.user.id);
    return sendOk(res, { blockedUsers: rows });
  });

  app.post('/api/v1/blocks', requireAuth, (req, res) => {
    const blockedUserId = Number(req.body?.blockedUserId);
    if (!Number.isInteger(blockedUserId) || blockedUserId === req.user.id) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'کاربر مورد نظر معتبر نیست.');
    }
    const target = db.prepare('SELECT id FROM users WHERE id = ?').get(blockedUserId);
    if (!target) {
      return sendError(res, 404, 'NOT_FOUND', 'کاربر پیدا نشد.');
    }
    db.prepare('INSERT OR IGNORE INTO blocked_users (blocker_user_id, blocked_user_id) VALUES (?, ?)').run(
      req.user.id,
      blockedUserId,
    );
    return sendOk(res, { blockedUserId }, 201);
  });

  app.delete('/api/v1/blocks/:userId', requireAuth, (req, res) => {
    const blockedUserId = Number(req.params.userId);
    db.prepare('DELETE FROM blocked_users WHERE blocker_user_id = ? AND blocked_user_id = ?').run(
      req.user.id,
      blockedUserId,
    );
    return sendOk(res, { unblockedUserId: blockedUserId });
  });

  app.get('/api/v1/admin/overview', requireAuth, requireAdmin, (_req, res) => {
    const totalUsers = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
    const activeProfiles = db.prepare('SELECT COUNT(*) AS c FROM profiles').get().c;
    const totalRequests = db.prepare('SELECT COUNT(*) AS c FROM roommate_requests').get().c;
    const acceptedMatches = db
      .prepare("SELECT COUNT(*) AS c FROM roommate_requests WHERE status = 'accepted'")
      .get().c;

    return sendOk(res, {
      totalUsers,
      activeProfiles,
      totalRequests,
      acceptedMatches,
    });
  });

  app.get('/api/v1/admin/users', requireAuth, requireAdmin, (_req, res) => {
    const rows = db
      .prepare(`
        SELECT u.*, p.dormitory, p.major, p.telegram_id
        FROM users u
        LEFT JOIN profiles p ON p.user_id = u.id
        ORDER BY u.id DESC
      `)
      .all();

    const users = rows.map((r) => ({
      ...mapUserRow(r),
      dormitory: r.dormitory || null,
      major: r.major || null,
      telegramId: r.telegram_id || null,
    }));

    return sendOk(res, { users });
  });

  app.patch('/api/v1/admin/users/:id', requireAuth, requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (
      id === req.user.id &&
      (req.body?.isActive === false || req.body?.role === 'student')
    ) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'مدیر نمی‌تواند حساب خود را غیرفعال یا تنزل نقش دهد.',
      );
    }
    const target = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    if (!target) {
      return sendError(res, 404, 'NOT_FOUND', 'کاربر پیدا نشد.');
    }

    const nextActive =
      typeof req.body?.isActive === 'boolean' ? (req.body.isActive ? 1 : 0) : target.is_active;
    const nextVerified =
      typeof req.body?.isVerified === 'boolean'
        ? req.body.isVerified
          ? 1
          : 0
        : target.is_verified;
    const nextRole =
      req.body?.role === 'admin' || req.body?.role === 'student'
        ? req.body.role
        : target.role;

    db.prepare('UPDATE users SET is_active = ?, is_verified = ?, role = ? WHERE id = ?').run(
      nextActive,
      nextVerified,
      nextRole,
      id,
    );
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    return sendOk(res, { user: mapUserRow(updated) });
  });

  app.get('/api/v1/admin/reports', requireAuth, requireAdmin, (_req, res) => {
    const rows = db
      .prepare(`
        SELECT r.id, r.reason, r.status, r.created_at,
               rep.display_name AS reporter_name, rep.username AS reporter_username,
               tgt.id AS reported_user_id, tgt.display_name AS reported_name, tgt.username AS reported_username
        FROM reports r
        JOIN users rep ON rep.id = r.reporter_user_id
        JOIN users tgt ON tgt.id = r.reported_user_id
        ORDER BY r.status ASC, r.created_at DESC
      `)
      .all();

    const reports = rows.map((r) => ({
      id: r.id,
      reason: r.reason,
      status: r.status,
      reporterName: r.reporter_name,
      reporterUsername: r.reporter_username,
      reportedUserId: r.reported_user_id,
      reportedName: r.reported_name,
      reportedUsername: r.reported_username,
      createdAt: r.created_at,
    }));

    return sendOk(res, { reports });
  });

  app.patch('/api/v1/admin/reports/:id', requireAuth, requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const status = String(req.body?.status || '');
    if (!['open', 'resolved'].includes(status)) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'وضعیت گزارش نامعتبر است.');
    }
    const existing = db.prepare('SELECT * FROM reports WHERE id = ?').get(id);
    if (!existing) {
      return sendError(res, 404, 'NOT_FOUND', 'گزارش پیدا نشد.');
    }
    db.prepare('UPDATE reports SET status = ? WHERE id = ?').run(status, id);
    const updated = db.prepare('SELECT * FROM reports WHERE id = ?').get(id);
    return sendOk(res, { report: updated });
  });

  if (staticDir && existsSync(join(staticDir, 'index.html'))) {
    app.use(express.static(staticDir));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      res.sendFile(join(staticDir, 'index.html'));
    });
  }

  return { app, db };
}
