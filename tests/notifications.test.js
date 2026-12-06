import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../server/store.js';
import { alertsFor, dispatchAlerts } from '../server/notifications.js';

const now = Date.parse('2026-12-01T04:00:00Z');
const c = {id:'c', name:'Family', bukkiId:'b', members:[{id:'b',entries:1},{id:'m',entries:1}],
  entries:[{id:'e',memberId:'m'}], rounds:[{id:'r',month:'2026-12',payments:{}}]};

test('draw and contribution reminders follow the Pakistan calendar and ledger', () => {
  assert.equal(alertsFor(c,'b',true,now).length,2);
  assert.equal(alertsFor(c,'m',false,now).length,1);
  assert.equal(alertsFor(c,'m',false,now + 86400000).length,0);
  assert.equal(alertsFor(c,'m',false,Date.parse('2026-12-06T20:00Z')).length,1);
  const settled = structuredClone(c);
  settled.rounds[0].payments.m = {paid:true};
  assert.deepEqual(alertsFor(settled,'m',false,now),[]);
  settled.rounds[0].paidAt = now;
  assert.deepEqual(alertsFor(settled,'b',true,now),[]);
  assert.deepEqual(alertsFor({...c,demo:true},'b',true,now),[]);
});

test('only the linked winner receives a push and dispatch can be repeated safely', async () => {
  const dir = await mkdtemp(join(tmpdir(),'committee-push-'));
  const store = await openStore(dir);
  const {db} = store;
  try {
    for (const id of ['owner','member']) {
      db.prepare('INSERT INTO users VALUES(?,?,?,?)').run(id,id,'unused',now);
      db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(id,id,now+86400000);
      db.prepare('INSERT INTO push_devices VALUES(?,?,?)').run(id,id,now-100);
    }
    const drawn = structuredClone(c);
    Object.assign(drawn.rounds[0],{winner:'e',draw:{type:'random',revealedAt:new Date(now).toISOString()}});
    await store.insert(drawn,'owner');
    db.prepare('INSERT INTO memberships VALUES(?,?,?)').run('c','member','m');
    const sent = [];
    const send = async (_,messages) => messages.map(msg => {sent.push(msg);return {status:'ok',id:'ticket'+sent.length};});
    await dispatchAlerts(store,'c',send,now);
    assert.equal(sent.length,0);
    drawn.rounds[0].draw.announcedAt=new Date(now).toISOString();
    await store.save(drawn);
    await dispatchAlerts(store,'c',send,now);
    await dispatchAlerts(store,'c',send,now);
    assert.deepEqual(sent.map(m=>m.to),['member']);
    db.prepare('DELETE FROM sessions WHERE token_hash=?').run('member');
    await dispatchAlerts(store,null,send,now);
    assert.deepEqual(sent.map(m=>m.to),['member','owner']);
  } finally {store.close();await rm(dir,{recursive:true,force:true});}
});
