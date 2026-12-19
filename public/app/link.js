/* LIAISON avec un salon — flux SSE et état de connexion. Même protocole qu'avant : hello, state, events, join, leave,
   signal, voice-leave. Les événements d'une action arrivent juste avant l'état qui en résulte : ils sont livrés avec lui. */
import { me } from './core.js';

export class RoomLink {
  constructor(id, on) { this.id = id; this.on = on; this.queue = []; this.state = null; this.conn = 'attente'; this.net = () => this.network(); }
  /** Le réseau tombe bien avant que le navigateur ne ferme le flux : on l'annonce tout de suite */
  network() {
    if (!navigator.onLine) { this.setConn('coupee'); return; }
    if (this.es?.readyState === EventSource.OPEN) this.setConn('ok');
    else if (this.es) { this.setConn('attente'); this.es.close(); this.open(); }
  }
  open() {
    for (const e of ['online', 'offline']) addEventListener(e, this.net); // sans effet si déjà posé
    // la clé secrète passe par un cookie limité à /api : jamais dans l'URL ni les journaux
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `pt_key=${me.key}; Path=/api/; SameSite=Strict${secure}`;
    const es = this.es = new EventSource(`/api/rooms/${this.id}/stream?${new URLSearchParams({ name: me.name, look: me.look })}`);
    const hear = (type, fn) => es.addEventListener(type, (e) => { if (this.es === es) fn(JSON.parse(e.data)); });
    es.addEventListener('open', () => this.setConn('ok'));
    es.addEventListener('error', async () => {
      if (this.es !== es) return;
      this.setConn(navigator.onLine === false ? 'coupee' : 'attente');
      const r = await fetch(`/api/rooms/${this.id}`).catch(() => null);
      if (this.es !== es) return;
      if (r?.status === 404) { this.close(); this.on.lost?.(); return; }
      if (!r) this.setConn('coupee');
      // refus définitif (salon plein, trop d'onglets…) : le navigateur ne réessaie pas de lui-même
      if (es.readyState === EventSource.CLOSED) setTimeout(() => { if (this.es === es) this.open(); }, 3000);
    });
    hear('hello', (d) => { me.pid = d.pid; this.on.hello?.(d); });
    hear('state', (s) => { const first = !this.state; const events = this.queue; this.queue = []; this.state = s; this.on.state(s, events, first); });
    hear('events', ({ by, list }) => { for (const e of list) this.queue.push({ ...e, by }); });
    hear('join', (d) => { if (d.pid !== me.pid && this.state) this.on.join?.(d); });
    hear('leave', (d) => { if (d.pid !== me.pid) this.on.leave?.(d); });
    hear('signal', (d) => this.on.signal?.(d));
    hear('voice-leave', (d) => this.on.voiceLeave?.(d));
  }
  setConn(c) { if (c !== this.conn) { this.conn = c; this.on.conn?.(c); } }
  close() { for (const e of ['online', 'offline']) removeEventListener(e, this.net); const es = this.es; this.es = null; es?.close(); }
}
