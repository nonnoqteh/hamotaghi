import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error ESM server module tested directly at HTTP boundary
import { createApp } from '../server/app.mjs';

interface ListeningServer {
  address: () => { port: number } | string | null;
  close: (cb: (err?: Error) => void) => void;
}

let server: ListeningServer;
let baseUrl: string;

beforeAll(async () => {
  const { app } = createApp({ dbPath: ':memory:', jwtSecret: 'test-secret-key' });
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address() as { port: number };
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err?: Error) => (err ? reject(err) : resolve()));
  });
});

describe('Hamotaghi API v1', () => {
  it('registers a student, rejects wrong password, and logs in', async () => {
    const regRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'ali_student',
        password: 'Password123',
        displayName: 'علی احمدی',
      }),
    });
    expect(regRes.status).toBe(201);
    const regJson = await regRes.json();
    expect(regJson.ok).toBe(true);
    expect(regJson.data.user.username).toBe('ali_student');
    expect(regJson.data.user.role).toBe('student');
    expect(regJson.data.token).toBeTypeOf('string');

    const badLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'ali_student',
        password: 'WrongPassword',
      }),
    });
    expect(badLogin.status).toBe(401);
  });

  it('saves and fetches student profile and protects admin endpoints', async () => {
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'ali_student',
        password: 'Password123',
      }),
    });
    const { data: auth } = await loginRes.json();

    const putProfile = await fetch(`${baseUrl}/api/v1/profile/me`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify({
        dormitory: 'خوابگاه شهید چمران',
        major: 'مهندسی کامپیوتر',
        telegramId: '@ali_ahmadi',
        bio: 'منظم و سحرخیز',
        sleepSchedule: 'early',
        studyNoiseTolerance: 'quiet',
        cleanliness: 'strict',
        smoking: 'no',
        guests: 'rare',
      }),
    });
    expect(putProfile.status).toBe(200);
    const putJson = await putProfile.json();
    expect(putJson.data.profile.dormitory).toBe('خوابگاه شهید چمران');

    const adminAttempt = await fetch(`${baseUrl}/api/v1/admin/overview`, {
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    expect(adminAttempt.status).toBe(403);
  });

  it('allows seeded admin to view overview and manage users', async () => {
    const adminLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'admin',
        password: 'Admin1234!',
      }),
    });
    expect(adminLogin.status).toBe(200);
    const { data: adminAuth } = await adminLogin.json();
    expect(adminAuth.user.role).toBe('admin');

    const overviewRes = await fetch(`${baseUrl}/api/v1/admin/overview`, {
      headers: { Authorization: `Bearer ${adminAuth.token}` },
    });
    expect(overviewRes.status).toBe(200);
    const overviewJson = await overviewRes.json();
    expect(overviewJson.data.totalUsers).toBeGreaterThanOrEqual(2);

    const usersRes = await fetch(`${baseUrl}/api/v1/admin/users`, {
      headers: { Authorization: `Bearer ${adminAuth.token}` },
    });
    expect(usersRes.status).toBe(200);
    const usersJson = await usersRes.json();
    const ali = usersJson.data.users.find(
      (u: { username: string }) => u.username === 'ali_student',
    );
    expect(ali).toBeDefined();

    const toggleRes = await fetch(`${baseUrl}/api/v1/admin/users/${ali.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminAuth.token}`,
      },
      body: JSON.stringify({ isActive: false }),
    });
    expect(toggleRes.status).toBe(200);
    const toggleJson = await toggleRes.json();
    expect(toggleJson.data.user.isActive).toBe(false);
  });

  it('stores and returns optional introMessage on roommate requests', async () => {
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'mahdi_k',
        password: 'Student1234!',
      }),
    });
    const { data: auth } = await loginRes.json();

    const roommatesRes = await fetch(`${baseUrl}/api/v1/roommates`, {
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    const { data: rmData } = await roommatesRes.json();
    const targetId = Number(rmData.candidates[0].id);

    const reqRes = await fetch(`${baseUrl}/api/v1/requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify({
        toUserId: targetId,
        introMessage: 'سلام، منم ورودی کامپیوتر هستم.',
      }),
    });
    expect(reqRes.status).toBe(201);

    const listRes = await fetch(`${baseUrl}/api/v1/requests`, {
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    const listJson = await listRes.json();
    expect(listJson.data.requests[0].introMessage).toBe(
      'سلام، منم ورودی کامپیوتر هستم.',
    );
  });

  it('enforces rate limiting on auth endpoints and rejects weak production secrets', async () => {
    expect(() =>
      createApp({
        dbPath: ':memory:',
        nodeEnv: 'production',
        jwtSecret: 'dev-only-hamotaghi-secret',
      }),
    ).toThrow();

    const { app: limitedApp } = createApp({
      dbPath: ':memory:',
      jwtSecret: 'test-secret-key',
      authRateLimitMax: 2,
      authRateLimitWindowMs: 60_000,
    });

    const limitedServer: ListeningServer = await new Promise((resolve) => {
      const s = limitedApp.listen(0, () => resolve(s));
    });

    try {
      const port = (limitedServer.address() as { port: number }).port;
      const url = `http://127.0.0.1:${port}/api/v1/auth/login`;
      const body = JSON.stringify({ username: 'admin', password: 'wrong' });
      const headers = { 'Content-Type': 'application/json' };

      const r1 = await fetch(url, { method: 'POST', headers, body });
      const r2 = await fetch(url, { method: 'POST', headers, body });
      const r3 = await fetch(url, { method: 'POST', headers, body });

      expect(r1.status).toBe(401);
      expect(r2.status).toBe(401);
      expect(r3.status).toBe(429);
      const r3Json = await r3.json();
      expect(r3Json.error.code).toBe('RATE_LIMITED');
    } finally {
      await new Promise<void>((resolve, reject) => {
        limitedServer.close((err?: Error) => (err ? reject(err) : resolve()));
      });
    }
  });

  it('supports admin student verification and user abuse reporting', async () => {
    const adminLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'Admin1234!' }),
    });
    const { data: adminAuth } = await adminLogin.json();

    const usersRes = await fetch(`${baseUrl}/api/v1/admin/users`, {
      headers: { Authorization: `Bearer ${adminAuth.token}` },
    });
    const { data: usersData } = await usersRes.json();
    const mahdi = usersData.users.find(
      (u: { username: string }) => u.username === 'mahdi_k',
    );

    const verifyRes = await fetch(`${baseUrl}/api/v1/admin/users/${mahdi.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminAuth.token}`,
      },
      body: JSON.stringify({ isVerified: true }),
    });
    expect(verifyRes.status).toBe(200);
    const verifyJson = await verifyRes.json();
    expect(verifyJson.data.user.isVerified).toBe(true);

    const studentLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'amir_m', password: 'Student1234!' }),
    });
    const { data: studentAuth } = await studentLogin.json();

    const reportRes = await fetch(`${baseUrl}/api/v1/reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentAuth.token}`,
      },
      body: JSON.stringify({
        reportedUserId: mahdi.id,
        reason: 'اطلاعات پروفایل مشکوک به نظر می‌رسد.',
      }),
    });
    expect(reportRes.status).toBe(201);

    const adminReportsRes = await fetch(`${baseUrl}/api/v1/admin/reports`, {
      headers: { Authorization: `Bearer ${adminAuth.token}` },
    });
    expect(adminReportsRes.status).toBe(200);
    const reportsJson = await adminReportsRes.json();
    expect(reportsJson.data.reports).toHaveLength(1);
    expect(reportsJson.data.reports[0].status).toBe('open');

    const resolveRes = await fetch(
      `${baseUrl}/api/v1/admin/reports/${reportsJson.data.reports[0].id}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminAuth.token}`,
        },
        body: JSON.stringify({ status: 'resolved' }),
      },
    );
    expect(resolveRes.status).toBe(200);
    const resolveJson = await resolveRes.json();
    expect(resolveJson.data.report.status).toBe('resolved');
  });

  it('allows matched roommates to view and update a roommate agreement', async () => {
    const amirLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'amir_m', password: 'Student1234!' }),
    });
    const { data: amirAuth } = await amirLogin.json();

    const parsaLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'parsa_n', password: 'Student1234!' }),
    });
    const { data: parsaAuth } = await parsaLogin.json();

    const reqRes = await fetch(`${baseUrl}/api/v1/requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${amirAuth.token}`,
      },
      body: JSON.stringify({ toUserId: parsaAuth.user.id }),
    });
    const { data: reqData } = await reqRes.json();
    const requestId = reqData.request.id;

    // Not accepted yet -> 400
    const prematureRes = await fetch(
      `${baseUrl}/api/v1/requests/${requestId}/agreement`,
      { headers: { Authorization: `Bearer ${amirAuth.token}` } },
    );
    expect(prematureRes.status).toBe(400);

    await fetch(`${baseUrl}/api/v1/requests/${requestId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${parsaAuth.token}`,
      },
      body: JSON.stringify({ status: 'accepted' }),
    });

    const putRes = await fetch(
      `${baseUrl}/api/v1/requests/${requestId}/agreement`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${amirAuth.token}`,
        },
        body: JSON.stringify({
          quietHours: '۲۳:۳۰ تا ۰۷:۰۰',
          cleaningSchedule: 'پنجشنبه‌ها نوبتی',
          guestPolicy: 'با اطلاع ۲۴ ساعت قبل',
          sharedExpenses: 'تقسیم مساوی مواد شوینده',
        }),
      },
    );
    expect(putRes.status).toBe(200);
    const putJson = await putRes.json();
    expect(putJson.data.agreement.quietHours).toBe('۲۳:۳۰ تا ۰۷:۰۰');
  });

  it('supports server-side pagination/filtering and blocking users', async () => {
    const amirLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'amir_m', password: 'Student1234!' }),
    });
    const { data: amirAuth } = await amirLogin.json();

    const page1Res = await fetch(
      `${baseUrl}/api/v1/roommates?limit=1&offset=0`,
      { headers: { Authorization: `Bearer ${amirAuth.token}` } },
    );
    expect(page1Res.status).toBe(200);
    const page1 = await page1Res.json();
    expect(page1.data.candidates).toHaveLength(1);
    expect(page1.data.total).toBeGreaterThanOrEqual(2);
    expect(page1.data.limit).toBe(1);
    expect(page1.data.offset).toBe(0);

    const targetId = Number(page1.data.candidates[0].id);
    const blockRes = await fetch(`${baseUrl}/api/v1/blocks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${amirAuth.token}`,
      },
      body: JSON.stringify({ blockedUserId: targetId }),
    });
    expect(blockRes.status).toBe(201);

    const afterBlockRes = await fetch(`${baseUrl}/api/v1/roommates`, {
      headers: { Authorization: `Bearer ${amirAuth.token}` },
    });
    const afterBlock = await afterBlockRes.json();
    expect(
      afterBlock.data.candidates.some(
        (c: { id: string }) => Number(c.id) === targetId,
      ),
    ).toBe(false);

    const blockedReqRes = await fetch(`${baseUrl}/api/v1/requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${amirAuth.token}`,
      },
      body: JSON.stringify({ toUserId: targetId }),
    });
    expect(blockedReqRes.status).toBe(403);

    const adminLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'Admin1234!' }),
    });
    const { data: adminAuth } = await adminLogin.json();
    const selfDeactivate = await fetch(
      `${baseUrl}/api/v1/admin/users/${adminAuth.user.id}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminAuth.token}`,
        },
        body: JSON.stringify({ isActive: false }),
      },
    );
    expect(selfDeactivate.status).toBe(400);
  });
});
