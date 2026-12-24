import express from 'express';
import mongoose from 'mongoose';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import request from 'supertest';

const dbName = 'pipeox_first_' + randomBytes(10).toString('hex');
const db = new URL(process.env.MONGODB_URI_TEST ?? 'mongodb://127.0.0.1:27017/');
db.pathname = '/' + dbName;
const host = express();
const dir = mkdtempSync(path.join(tmpdir(), 'pipeox-first-'));
const temporary = randomBytes(16).toString('hex');
let close: () => Promise<void>;

beforeAll(async () => {
  const { hashPassword } = await import('../dist-test/common/security/password.js');
  const passwordHash = await hashPassword(temporary);
  Object.assign(process.env, {
    PIPEOX_ENV_FILE: 'none', NODE_ENV: 'test', MONGODB_URI: db.href,
    JWT_SECRET: randomBytes(32).toString('hex'), ADMIN_PASSWORD_HASH: passwordHash, DATA_DIR: dir,
  });
  await mongoose.connect(db.href);
  const base = { name: 'Demo', passwordHash, active: true, mustChangePassword: true, tokenVersion: 0 };
  await mongoose.connection.collection('admins').insertOne({ ...base, username: 'demo', role: 'support' });
  await mongoose.connection.collection('users').insertOne({ ...base, email: 'demo@example.com' });
  const { mountApi } = await import('../dist-test/bootstrap.js');
  const app = await mountApi(host);
  close = () => app.close();
}, 60_000);

afterAll(async () => {
  await close?.();
  if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  rmSync(dir, { recursive: true, force: true });
});

for (const staff of [true, false]) {
  const prefix = staff ? '/api/admin' : '/api/auth';
  const key = staff ? 'admin' : 'user';
  it('requires a one-time password change before granting a session for ' + key, async () => {
    const agent = request.agent(host);
    const headers = { 'X-Requested-With': 'pipeox' };
    const login = async (password: string) => {
      const { body } = await request(host).get('/api/captcha').expect(200);
      const id = staff ? { username: 'demo' } : { email: 'demo@example.com' };
      return agent.post(prefix + '/login').set(headers).send({ ...id, password, captchaId: body.id, captcha: body.answer });
    };
    const result = await login(temporary);
    expect(result.status).toBe(200);
    expect(result.headers['set-cookie']).toBeUndefined();
    expect((await agent.get(prefix + '/me')).body[key]).toBeNull();
    const change = (password: string) => agent.post('/api/auth/first-password').set(headers)
      .send({ challenge: result.body.challenge, password });
    await change('short').expect(400);
    await change(temporary).expect(400);
    const fresh = randomBytes(16).toString('hex');
    await change(fresh).expect(200);
    expect((await agent.get(prefix + '/me')).body[key]).toBeTruthy();
    await change(fresh + 'again').expect(400);
    await agent.post(prefix + '/logout').set(headers).expect(200);
    expect((await login(temporary)).status).toBe(401);
    expect((await login(fresh)).body[key]).toBeTruthy();
  });
}
