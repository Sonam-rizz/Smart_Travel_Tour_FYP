import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { credentials, webSessions } from './src/webSessions.ts';
import express from 'express';
import { once } from 'node:events';

const Session = mongoose.model('WebSession');
let row;
Session.create = async data => row = new Session(data);
Session.deleteOne = async () => { row = null; return { deletedCount: 1 }; };
Session.findOne = async f => row && row.digest === f.digest && row.keyHash === f.keyHash && row.expiresAt > f.expiresAt.$gt ? row : null;
mongoose.model('User').findById = () => ({ select: () => ({ fullName: 'Test', role: 'traveler' }) });

function storage() {
  const m = new Map();
  return { removeItem: k => m.delete(k), getItem: k => m.get(k), setItem: (k,v) => m.set(k,v) };
}
globalThis.localStorage = storage();
globalThis.sessionStorage = storage();
const { saveSession, newKey, token } = await import('../frontend/src/session.ts');
const app = express();
app.use(webSessions);
app.post('/login', async (req,res) => res.json(await credentials(req,res,new mongoose.Types.ObjectId().toString(),'traveler')));
const server = app.listen(0,'127.0.0.1');
await once(server,'listening');
try {
  const url = 'http://127.0.0.1:' + server.address().port;
  for (const remember of [true,false]) {
    const key = newKey();
    saveSession(key,remember);
    const tab = sessionStorage;
    globalThis.sessionStorage = storage();
    assert.equal(token() === 'web.' + key, remember);
    globalThis.sessionStorage = tab;
    assert.equal(token(), 'web.' + key);
    const result = await fetch(url+'/login',{method:'POST',headers:{'X-Web-Key':key,'X-Remember':remember?'yes':'no'}});
    const cookie = result.headers.get('set-cookie');
    assert.match(cookie,/HttpOnly/);
    assert.equal(cookie.includes('Max-Age'),remember);
    assert.equal((await result.json()).token,undefined);
    const headers = {cookie:cookie.split(';')[0],authorization:'Bearer '+token()};
    const check = async h => (await fetch(url+'/auth/session',{headers:h})).status;
    assert.equal(await check({cookie:headers.cookie}),401);
    assert.equal(await check({authorization:headers.authorization}),401);
    assert.equal(await check(headers),200);
    const expiry = row.expiresAt;
    row.expiresAt = new Date(0);
    assert.equal(await check(headers),401);
    row.expiresAt = expiry;
    assert.equal((await fetch(url+'/auth/logout',{method:'POST',headers})).status,204);
    assert.equal(await check(headers),401);
  }
  console.log('Session and tab checks passed');
} finally { server.close(); }
