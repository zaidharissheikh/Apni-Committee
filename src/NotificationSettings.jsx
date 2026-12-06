import React, { useEffect, useState } from 'react';
import { api } from './api.js';

export default function NotificationSettings({ userId }) {
  const [status, setStatus] = useState('');
  const bridge = window.ReactNativeWebView;
  function request(prompt) {
    bridge.postMessage(JSON.stringify({ type: 'committee-notifications', userId, prompt }));
  }
  useEffect(() => {
    if (!bridge) return;
    let active = true;
    async function result({ detail }) {
      if (detail?.userId !== userId) return;
      if (!detail.token) { setStatus(detail.message || ''); return; }
      try {
        await api('notifications/device', { token: detail.token, userId });
        if (active) setStatus('Reminders enabled on this device.');
      } catch { if (active) setStatus('Could not save your preference. Try again.'); }
    }
    window.addEventListener('committee-notifications', result);
    request(false);
    return () => { active = false; window.removeEventListener('committee-notifications', result); };
  }, [userId, bridge]);
  if (!bridge) return null;
  return <section aria-label="Mobile reminders">
    <button className="secondary" onClick={() => request(true)}>Enable mobile reminders</button>
    {status && <p role="status">{status}</p>}
  </section>;
}
