/* PIXEL TABLE — chat audio
   WebRTC pair à pair en maillage : chaque participant envoie son micro à tous les autres.
   Le serveur ne fait que relayer la signalisation (offre / réponse SDP, candidats ICE) via le flux SSE.
   Celui qui arrive dans le vocal fait l'offre à ceux qui y sont déjà : pas de collision d'offres. */
import { me, api, toast, sfx, store, upper } from './core.js';

const DEFAULT_ICE = [{ urls: ['stun:stun.l.google.com:19302'] }];
const SPEAK_LEVEL = 0.025; // RMS au-delà duquel on considère qu'on parle

let roomId = null;
let cid = null; // id de notre connexion SSE
let iceServers = null;
let icePolicy = 'all'; // 'relay' : tout passe par le TURN, les participants ne voient pas l'IP des autres
let local = null; // MediaStream du micro
let active = false;
let muted = store.get('micMuted') === '1';
let busy = false;
let nameOf = (pid) => pid;
let onChange = () => {};
let audioCtx = null;
let stopLocalMeter = null;

/** @type {Map<string, { pc: RTCPeerConnection, pid: string, initiator: boolean, pending: RTCIceCandidateInit[], audio: HTMLAudioElement | null, stopMeter: (() => void) | null, chain: Promise<void> }>} */
const peers = new Map();
const speaking = new Set(); // pids en train de parler
const meterLevel = new Map(); // pid -> niveau max des flux de ce joueur
let sendQueue = Promise.resolve();

export const supported = () => !!(window.RTCPeerConnection && navigator.mediaDevices?.getUserMedia);

function post(type, extra = {}) {
  return api(`/api/rooms/${roomId}/voice`, { key: me.key, cid, type, ...extra });
}

// Envois de signalisation dans l'ordre (l'offre avant les candidats)
function signal(to, data) {
  sendQueue = sendQueue.then(() => post('signal', { to, data }).catch(() => {}));
}

// ---------------------------------------------------------------------------
// Indicateur « parle » (analyse du niveau sonore de chaque flux)
// ---------------------------------------------------------------------------
function meter(stream, pid) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return () => {};
  audioCtx ||= new AC();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  const src = audioCtx.createMediaStreamSource(stream);
  const an = audioCtx.createAnalyser();
  an.fftSize = 512;
  src.connect(an); // pas relié à la sortie : la lecture passe par l'élément <audio>
  const buf = new Float32Array(an.fftSize);
  let quietSince = 0;
  const tick = setInterval(() => {
    an.getFloatTimeDomainData(buf);
    let sum = 0;
    for (const v of buf) sum += v * v;
    const loud = Math.sqrt(sum / buf.length) > SPEAK_LEVEL;
    const now = performance.now();
    if (loud) quietSince = 0; else if (!quietSince) quietSince = now;
    // un petit délai évite le clignotement entre deux mots
    setSpeaking(pid, loud || (quietSince && now - quietSince < 300));
  }, 80);
  return () => { clearInterval(tick); src.disconnect(); setSpeaking(pid, false); };
}

function setSpeaking(pid, on) {
  if (on === speaking.has(pid)) return;
  if (on) speaking.add(pid); else speaking.delete(pid);
  onChange('speaking', pid);
}

// ---------------------------------------------------------------------------
// Pairs
// ---------------------------------------------------------------------------
function createPeer(peerCid, pid, initiator) {
  const pc = new RTCPeerConnection({ iceServers, iceTransportPolicy: icePolicy });
  const peer = { pc, pid, initiator, pending: [], audio: null, stopMeter: null, chain: Promise.resolve() };
  peers.set(peerCid, peer);
  for (const t of local.getTracks()) pc.addTrack(t, local);

  pc.onicecandidate = (e) => { if (e.candidate) signal(peerCid, { candidate: e.candidate.toJSON() }); };
  pc.onnegotiationneeded = async () => {
    if (!peer.initiator) return;
    try {
      await pc.setLocalDescription(await pc.createOffer());
      signal(peerCid, { sdp: pc.localDescription.toJSON() });
    } catch (e) { console.warn('vocal: offre', e); }
  };
  pc.ontrack = (e) => {
    const stream = e.streams[0] || new MediaStream([e.track]);
    if (!peer.audio) {
      peer.audio = document.createElement('audio');
      peer.audio.autoplay = true;
      peer.audio.setAttribute('playsinline', '');
      document.body.append(peer.audio);
    }
    peer.audio.srcObject = stream;
    peer.audio.play().catch(() => {});
    peer.stopMeter?.();
    peer.stopMeter = meter(stream, pid);
  };
  pc.onconnectionstatechange = () => {
    // réseau changé (wifi -> 4G…) : l'initiateur relance la négociation ICE
    if (pc.connectionState === 'failed' && peer.initiator) pc.restartIce?.();
    onChange('peers');
  };
  return peer;
}

function closePeer(peerCid) {
  const peer = peers.get(peerCid);
  if (!peer) return;
  peers.delete(peerCid);
  peer.stopMeter?.();
  peer.pc.close();
  if (peer.audio) { peer.audio.srcObject = null; peer.audio.remove(); }
  onChange('peers');
}

async function handleSignal(peerCid, peer, data) {
  const { pc } = peer;
  if (data.sdp) {
    await pc.setRemoteDescription(data.sdp);
    for (const c of peer.pending.splice(0)) await pc.addIceCandidate(c).catch(() => {});
    if (data.sdp.type === 'offer') {
      await pc.setLocalDescription(await pc.createAnswer());
      signal(peerCid, { sdp: pc.localDescription.toJSON() });
    }
  } else if (data.candidate) {
    if (pc.remoteDescription) await pc.addIceCandidate(data.candidate).catch(() => {});
    else peer.pending.push(data.candidate);
  }
}

// ---------------------------------------------------------------------------
// Entrée / sortie
// ---------------------------------------------------------------------------
async function enter() {
  const { peers: list } = await post('join', { muted });
  for (const p of list) if (!peers.has(p.cid)) createPeer(p.cid, p.pid, true);
}

function closeAll() {
  for (const id of [...peers.keys()]) closePeer(id);
}

function release() {
  closeAll();
  stopLocalMeter?.();
  stopLocalMeter = null;
  local?.getTracks().forEach((t) => t.stop());
  local = null;
  active = false;
  speaking.clear();
  onChange('state');
}

export const voice = {
  get active() { return active; },
  get muted() { return muted; },
  get busy() { return busy; },
  isSpeaking: (pid) => speaking.has(pid),
  connectedCount: () => [...peers.values()].filter((p) => p.pc.connectionState === 'connected').length,
  peerCount: () => peers.size,

  init(opts) {
    nameOf = opts.nameOf || nameOf;
    onChange = opts.onChange || onChange;
  },

  // Nouvelle connexion SSE (arrivée dans un salon ou reconnexion) : le cid change
  async connected(room, newCid) {
    const sameRoom = room === roomId;
    roomId = room;
    cid = newCid;
    if (!active) return;
    if (!sameRoom) { release(); return; }
    // reconnexion : le serveur a déjà sorti l'ancienne connexion du vocal, on y retourne
    closeAll();
    try { await enter(); } catch { release(); toast('VOCAL COUPÉ'); }
  },

  async join() {
    if (active || busy) return;
    if (!supported()) {
      toast(window.isSecureContext ? 'TON NAVIGATEUR NE GÈRE PAS LE VOCAL' : 'LE VOCAL DEMANDE UNE CONNEXION HTTPS', 4000);
      return;
    }
    busy = true;
    onChange('state');
    try {
      if (!iceServers) {
        const rtc = await fetch('/api/rtc').then((r) => r.json()).catch(() => ({}));
        iceServers = rtc.iceServers || DEFAULT_ICE;
        if (rtc.iceTransportPolicy === 'relay') icePolicy = 'relay';
      }
      try {
        local = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
      } catch (e) {
        sfx.error();
        toast(e.name === 'NotAllowedError' ? 'ACCÈS AU MICRO REFUSÉ' : 'AUCUN MICRO TROUVÉ', 4000);
        return;
      }
      for (const t of local.getAudioTracks()) t.enabled = !muted;
      stopLocalMeter = meter(local, me.pid);
      active = true; // avant l'appel : une offre peut arriver avant la réponse
      try {
        await enter();
      } catch (e) {
        release();
        sfx.error();
        toast(upper(e.message));
        return;
      }
      sfx.join();
      toast(muted ? 'TU ES DANS LE VOCAL (MICRO COUPÉ)' : 'TU ES DANS LE VOCAL');
    } finally {
      busy = false;
      onChange('state');
    }
  },

  async leave({ quiet = false } = {}) {
    if (!active) return;
    const room = roomId;
    const myCid = cid;
    release();
    if (!quiet) sfx.leave();
    api(`/api/rooms/${room}/voice`, { key: me.key, cid: myCid, type: 'leave' }).catch(() => {});
  },

  toggleMute() {
    muted = !muted;
    store.set('micMuted', muted ? '1' : '0');
    for (const t of local?.getAudioTracks() || []) t.enabled = !muted;
    if (active) post('mute', { muted }).catch(() => {});
    sfx.click();
    onChange('state');
  },

  // Événements SSE
  onSignal({ from, pid, data }) {
    if (!active || !local) return;
    let peer = peers.get(from);
    if (!peer) {
      peer = createPeer(from, pid, false);
      toast(`${nameOf(pid)} REJOINT LE VOCAL`);
      sfx.join();
    }
    peer.chain = peer.chain.then(() => handleSignal(from, peer, data)).catch((e) => console.warn('vocal: signal', e));
  },
  onLeave({ cid: peerCid }) {
    if (peers.has(peerCid)) closePeer(peerCid);
  },
};
