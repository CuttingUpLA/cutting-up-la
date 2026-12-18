// Optional cloud saves: Google sign-in through Firebase, one Firestore document per player (saves/{uid}).
// Playing signed out works exactly as before. Each device keeps its own settings; everything else syncs.
import { save, store, replaceSave, hooks } from './save.js';

const CDN = 'https://www.gstatic.com/firebasejs/13.5.1/';
const CONFIG = { // public web config: access is controlled by the Firestore security rules, not by this
  apiKey: 'AIzaSyDuHMjsxbRfNpNb3r5BeaBO8iHghqhoNYo', authDomain: 'cutting-up-la.firebaseapp.com', projectId: 'cutting-up-la',
  storageBucket: 'cutting-up-la.firebasestorage.app', messagingSenderId: '927084345291', appId: '1:927084345291:web:262de55ad8eb510ba1684e',
};
// Lifetime Guap earned and runs started only ever go up, so together they say which copy is further along.
const progress = s => (s?.earned || 0) + (s?.games || 0) * 1e-3;
const ERR = {
  'auth/unauthorized-domain': "Sign-in isn't switched on for this website yet.",
  'auth/network-request-failed': "Couldn't reach Google. Check your connection.",
  'auth/popup-blocked': 'Your browser blocked the sign-in window.',
  'unavailable': "Couldn't reach your save. Your progress is still kept on this device.",
  'permission-denied': 'The save server refused access.',
};

export const cloud = {
  ready: false, user: null, state: 'unavailable', msg: '', onChange: null, onLoad: null, canSwap: () => true,
  async init() {
    try {
      const [A, U, F] = await Promise.all(['app', 'auth', 'firestore'].map(n => import(/* @vite-ignore */ `${CDN}firebase-${n}.js`)));
      const app = A.initializeApp(CONFIG); this.U = U; this.F = F; this.auth = U.getAuth(app); this.db = F.getFirestore(app);
      this.ready = true; this.set('off');
      hooks.onStore = () => this.queue();
      addEventListener('visibilitychange', () => { if (document.hidden) this.flush(); });
      addEventListener('pagehide', () => this.flush());
      U.getRedirectResult(this.auth).catch(e => this.fail(e));
      U.onAuthStateChanged(this.auth, u => this.signedIn(u));
    } catch (e) { console.info('cloud saves unavailable', e?.message); this.ready = false; this.set('unavailable'); }
  },
  set(state, msg = '') { this.state = state; this.msg = msg; this.onChange?.(); },
  fail(e) { const c = e?.code || ''; if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return this.set(this.user ? 'saved' : 'off'); console.warn('cloud', e); this.set('error', ERR[c] || ERR[c.replace(/^firestore\//, '')] || 'Something went wrong with sign-in.'); },
  async signIn() {
    if (!this.ready) return; const U = this.U, p = new U.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); this.set('loading');
    try { await U.signInWithPopup(this.auth, p); }
    catch (e) { if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment'].includes(e.code)) { try { await U.signInWithRedirect(this.auth, p); } catch (e2) { this.fail(e2); } } else this.fail(e); }
  },
  /** Signing out leaves this browser as a fresh guest, so the next person can't pick up your garage. */
  async signOut() {
    if (!this.user) return true; if (!(await this.flush())) { this.set('error', "Couldn't save to your account, so you're still signed in. Try again when you're online."); return false; }
    const U = this.U; this.user = null; await U.signOut(this.auth); replaceSave(null); this.set('off'); this.onLoad?.(); return true;
  },
  async signedIn(u) {
    if (!u) { if (this.user) { this.user = null; this.set('off'); } else if (this.state !== 'error') this.set('off'); return; }
    if (this.user?.uid === u.uid) return;
    while (!this.canSwap()) await new Promise(r => setTimeout(r, 800)); // never swap saves in the middle of a run
    this.user = u; this.name = u.displayName || u.email || 'Player'; this.pulling = true; this.set('loading');
    try {
      const ref = this.F.doc(this.db, 'saves', u.uid), snap = await this.F.getDoc(ref); let remote = null;
      if (snap.exists()) { try { remote = JSON.parse(snap.data().data); } catch { remote = null; } }
      const mine = save.owner === u.uid, guest = !save.owner;
      let take = false, push = false;
      if (remote) { if (mine || guest) { take = progress(remote) >= progress(save); push = !take; } else take = true; } // another account's save on this device is never merged in
      else { if (!mine && !guest) replaceSave(null); push = true; }
      if (take) replaceSave(remote);
      save.owner = u.uid; store(); this.pulling = false;
      if (take) this.onLoad?.();
      if (push) await this.flush(); else this.set('saved');
    } catch (e) { this.pulling = false; this.fail(e); }
  },
  queue() { if (!this.user || this.pulling) return; clearTimeout(this.t); if (this.state !== 'saving' && this.state !== 'error') this.set('saving'); this.t = setTimeout(() => this.flush(), 2500); },
  async flush() {
    clearTimeout(this.t); if (!this.user || this.pulling) return !this.user;
    const { settings, ...rest } = save, data = JSON.stringify(rest);
    try { await this.F.setDoc(this.F.doc(this.db, 'saves', this.user.uid), { data, progress: progress(save), updated: this.F.serverTimestamp(), v: 1 }); this.set('saved'); return true; }
    catch (e) { this.fail(e); return false; }
  },
};
