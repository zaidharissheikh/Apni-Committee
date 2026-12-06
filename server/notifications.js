import { adjustmentTotals, memberPaid } from '../shared/ledger.js';

const dayMs = 86400000;
const expoUrl = 'https://exp.host/--/api/v2/push/';

export function alertsFor(c, memberId, booki, now, winnersOnly = false) {
  if (c.demo) return [];
  const alerts = [];
  const date = new Date(now + 5 * 3600000).toISOString();
  const day = Number(date.slice(8, 10));
  for (const r of c.rounds) {
    if (r.draw?.type !== 'random' || !r.draw.announcedAt || Date.parse(r.draw.announcedAt) < now - 2 * dayMs) continue;
    if (c.entries.find(e => e.id === r.winner)?.memberId === memberId)
      alerts.push({ key: r.id + '/winner', at: Date.parse(r.draw.revealedAt), body: 'Your chit won the ' + r.month + ' draw in ' + c.name + '!' });
  }
  const r = c.rounds.find(round => !round.paidAt);
  if (winnersOnly || !r || r.month !== date.slice(0, 7)) return alerts;
  if (day === 1 && booki && !r.draw && !r.winner && !adjustmentTotals(c).pending)
    alerts.push({ key: r.id + '/draw', body: 'Time to draw this month’s chits for ' + c.name + '.' });
  if ([1, 7, 15].includes(day) && c.members.find(m => m.id === memberId)?.entries && !memberPaid(r, memberId))
    alerts.push({ key: r.id + '/payment/' + day, body: 'Your monthly contribution for ' + c.name + ' is still marked unpaid.' });
  return alerts;
}

async function expo(path, payload) {
  const headers = { 'Content-Type': 'application/json' };
  if (process.env.EXPO_ACCESS_TOKEN) headers.Authorization = 'Bearer ' + process.env.EXPO_ACCESS_TOKEN;
  const res = await fetch(expoUrl + path, { method: 'POST', headers, body: JSON.stringify(payload), signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw Error('Expo returned HTTP ' + res.status);
  const json = await res.json();
  if (!json.data) throw Error('Expo returned no delivery status');
  return json.data;
}

export async function dispatchAlerts(store, committeeId = null, send = expo, now = Date.now()) {
  const { db } = store;
  const rows = await db.prepare(`SELECT d.token,d.session_hash,d.registered_at,s.user_id,c.id,c.data,c.owner_id,m.member_id
    FROM push_devices d JOIN sessions s ON s.token_hash=d.session_hash
    JOIN committees c ON c.owner_id=s.user_id OR EXISTS
      (SELECT 1 FROM memberships x WHERE x.committee_id=c.id AND x.user_id=s.user_id)
    LEFT JOIN memberships m ON m.committee_id=c.id AND m.user_id=s.user_id
    WHERE s.expires_at>?` + (committeeId ? ' AND c.id=?' : '')).all(now, ...(committeeId ? [committeeId] : []));
  let accepted = 0;
  const queue = [];
  for (const row of rows) {
    const c = JSON.parse(row.data), booki = row.owner_id === row.user_id;
    for (const alert of alertsFor(c, booki ? c.bukkiId : row.member_id, booki, now, Boolean(committeeId))) {
      if (alert.at < Number(row.registered_at)) continue;
      queue.push({row, alert});
    }
  }
  for (let offset = 0; offset < queue.length; offset += 100) {
    const batch = [];
    for (const item of queue.slice(offset, offset + 100)) {
      const {row, alert} = item;
      const key = row.user_id + '/' + row.id + '/' + alert.key;
      const claimed = await db.prepare(`INSERT INTO push_deliveries(token,event_key,lease_until,created_at)
        SELECT token,?,?,? FROM push_devices WHERE token=? AND session_hash=?
        ON CONFLICT(token,event_key) DO UPDATE SET lease_until=excluded.lease_until
        WHERE push_deliveries.receipt IS NULL AND push_deliveries.lease_until<=? RETURNING token`)
        .get(key, now + 120000, now, row.token, row.session_hash, now);
      if (claimed) batch.push({...item, key});
    }
    if (!batch.length) continue;
    const tickets = await send('send', batch.map(({row,alert}) => ({to:row.token, title:'Apni Committee', body:alert.body, channelId:'committee', sound:'default', ttl: 86400})));
    for (const [i, ticket] of tickets.entries()) {
      const {row,key} = batch[i];
      if (ticket.status === 'ok') {
        await db.prepare('UPDATE push_deliveries SET receipt=? WHERE token=? AND event_key=?').run(ticket.id,row.token,key);
        accepted++;
      } else if (ticket.details?.error === 'DeviceNotRegistered') {
        await db.prepare('DELETE FROM push_devices WHERE token=? AND session_hash=?').run(row.token,row.session_hash);
      } else console.error('Push ticket failed:',ticket.details?.error || 'unknown');
    }
  }
  return accepted;
}

export async function checkReceipts(db, send = expo) {
  const rows = await db.prepare("SELECT token,event_key,receipt FROM push_deliveries WHERE receipt IS NOT NULL AND receipt<>'done' AND created_at<? LIMIT 1000").all(Date.now()-900000);
  if (rows.length) {
    const receipts = await send('getReceipts', { ids:rows.map(r=>r.receipt) });
    for (const row of rows) {
      const result = receipts[row.receipt];
      if (!result) continue;
      if (result.details?.error === 'DeviceNotRegistered') await db.prepare('DELETE FROM push_devices WHERE token=?').run(row.token);
      else {
        if (result.status === 'error') console.error('Push receipt failed:',result.details?.error || 'unknown');
        await db.prepare("UPDATE push_deliveries SET receipt='done' WHERE receipt=?").run(row.receipt);
      }
    }
  }
  await db.prepare('DELETE FROM push_deliveries WHERE created_at<?').run(Date.now()-4*dayMs);
}
