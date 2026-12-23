// Petits outils partagés : appels serveur, échappement, icônes, sons, notifications.
import { LIEUX } from './lieux.js';
export { LIEUX };
export const L = Object.fromEntries(LIEUX.map(l => [l.id, l]));
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
export const API = local ? location.origin : 'https://faegjrradtcujdkpucfb.supabase.co';
const CLE = 'sb_publishable_x7fOCp3c8n1k8vecrHcdXA_H4E6GBlh'; // clé publique : elle ne donne accès qu'aux fonctions sk_*

export async function rpc(fn, args) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
  try {
    const r = await fetch(`${API}/rest/v1/rpc/${fn}`, { method: 'POST', signal: c.signal, headers: { apikey: CLE, 'content-type': 'application/json' }, body: JSON.stringify(args) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}
export async function informateur(token, msg) {
  if (!local) try {
    const r = await fetch(`${API}/functions/v1/informateur`, { method: 'POST', headers: { apikey: CLE, 'content-type': 'application/json' }, body: JSON.stringify({ token, msg }), signal: AbortSignal.timeout(20000) });
    if (r.ok) return await r.json();
  } catch { /* secours ci-dessous */ }
  return rpc('sk_act', { p_token: token, p_action: 'chat', p: { msg } });
}

const mem = {};
export const lire = k => { try { return localStorage.getItem('sk_' + k) ?? mem[k] ?? null; } catch { return mem[k] ?? null; } };
export const ecrire = (k, v) => { mem[k] = v; try { v == null ? localStorage.removeItem('sk_' + k) : localStorage.setItem('sk_' + k, v); } catch { } if (v == null) delete mem[k]; };

export const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

export const dist = (a, b, c, d) => { const x = (c - a) * 111195, y = (d - b) * 111195 * Math.cos((a + c) / 2 * Math.PI / 180); return Math.hypot(x, y); };
export const metres = m => m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`;
export const mmss = s => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m}:${String(s % 60).padStart(2, '0')}`; };
export const hhmm = t => new Date(t * 1000).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

const FORMES = { triangle: '<path d="M50 6 96 90H4Z"/>', cercle: '<circle cx="50" cy="50" r="44"/>', carre: '<rect x="9" y="9" width="82" height="82" rx="6"/>' };
export const emb = (t, bord = true) => t ? `<span class="emb"><svg viewBox="0 0 100 100" fill="${t.color}" ${bord ? 'stroke="#0A1230" stroke-width="9" stroke-linejoin="round" paint-order="stroke"' : ''}>${FORMES[t.shape]}</svg></span>` : '';
export const niv = (n, c) => `<span class="niv" style="color:${c || '#5A6483'}" role="img" aria-label="niveau ${n} sur 3">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;

const I = p => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
export const IC = {
  carte: I('<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20Z"/><path d="M9 4v13.5M15 6.5V20"/>'),
  visite: I('<path d="M4 20h16M6 20V9M10 20V9M14 20V9M18 20V9M3 9h18L12 3.5Z"/>'),
  sac: I('<path d="M5 9h14l-1 11H6ZM8.5 9V7a3.5 3.5 0 0 1 7 0v2"/>'),
  radio: I('<path d="M4 9v11h16V9ZM4 9l13-5"/><circle cx="9" cy="14.5" r="2.5"/><path d="M15 13h2M15 16h2"/>'),
  indic: I('<path d="M4 11h16M7 11l1.5-6h7L17 11"/><circle cx="8" cy="16.5" r="2.5"/><circle cx="16" cy="16.5" r="2.5"/><path d="M10.5 16.5h3"/>'),
  equipes: I('<circle cx="8" cy="8" r="3.2"/><circle cx="16.5" cy="9" r="2.6"/><path d="M2.5 19c0-3.5 2.5-5.5 5.5-5.5s5.5 2 5.5 5.5M15 14c3.500 0 6 1.800 6 5"/>'),
  eclair: I('<path d="M13 2.500 5 14h6l-1 7.500L18.500 10H12Z"/>'),
  photo: I('<path d="M4 7.500h3.500L9 5h6l1.500 2.500H20V19H4Z"/><circle cx="12" cy="13" r="3.500"/>'),
  cible: I('<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>'),
  sonar: I('<path d="M12 12 18.500 5.500"/><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.500"/><circle cx="12" cy="12" r=".6"/>'),
  brouilleur: I('<path d="M3 3l18 18M12 12v9M8.500 8.500a5 5 0 0 0 0 7M5.500 5.500a9.200 9.200 0 0 0 0 13M15.500 8.500a5 5 0 0 1 .8 6M18.500 5.500a9.200 9.200 0 0 1 1.500 11"/>'),
  mine: I('<circle cx="12" cy="13" r="6"/><path d="M12 3v4M4.500 6l3 3M19.500 6l-3 3M2.500 13H6M18 13h3.500"/>'),
  bouclier: I('<path d="M12 3 20 6v6c0 5-3.500 7.800-8 9.500C7.500 19.800 4 17 4 12V6Z"/>'),
  torpille: I('<path d="M3 12h2l2-3h9c3 0 5 3 5 3s-2 3-5 3H7l-2-3ZM5 9v6"/>'),
  fumigene: I('<path d="M7 18a4 4 0 0 1-.5-8A5.500 5.500 0 0 1 17 8.500a4.800 4.800 0 0 1 .5 9.500ZM8 21.500h8"/>'),
  trousse: I('<rect x="3.500" y="7.500" width="17" height="12.500" rx="2"/><path d="M9 7.500V5h6v2.500M12 10.500v6.500M8.700 13.700h6.600"/>'),
  recharge: I('<path d="M20 12a8 8 0 1 1-2.500-5.800M20 3v4.500h-4.500"/>'),
  bazooka: I('<path d="M3 16 16 6l3 3.500L6 20ZM17 4l4 5M8 15l2.500 5"/>'),
  fantome: I('<path d="M5 21V11a7 7 0 0 1 14 0v10l-2.500-2-2.200 2-2.300-2-2.300 2-2.200-2Z"/><path d="M9.500 11h.01M14.500 11h.01"/>'),
  caisse: I('<path d="M4 8.500 12 4l8 4.500v8L12 21l-8-4.500ZM4 8.500l8 4.500 8-4.500M12 13v8"/>'),
  audio: I('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500ZM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'),
  journal: I('<path d="M5 4h14v16H5ZM8.500 8.500h7M8.500 12h7M8.500 15.500h4"/>'),
};

export const OBJETS = [
  ['sonar', 'Sonar', 40, 'Montre les équipes ennemies sur la carte pendant 90 secondes. Elles sont prévenues.'],
  ['brouilleur', 'Brouilleur', 40, 'Invisible au sonar pendant 12 minutes.'],
  ['mine', 'Mine', 60, 'À poser sur un secteur à vous. Le prochain ennemi qui y joue est K.-O. 4 minutes.'],
  ['bouclier', 'Bouclier', 70, 'Le secteur où vous êtes devient imprenable pendant 20 minutes.'],
  ['torpille', 'Torpille', 110, 'Retire un niveau à un secteur ennemi, à distance. Dès l’Acte II.'],
  ['fumigene', 'Fumigène', 50, 'Annule un duel pendant les deux premières manches.'],
  ['trousse', 'Trousse', 35, 'Vous relève tout de suite d’un K.-O.'],
];
export const PHASES = [['Déploiement', 'Rejoignez votre QG'], ['Acte I, la Conquête', 'Prenez les secteurs neutres'], ['Acte II, la Guerre', 'Attaquez les secteurs ennemis'], ['Acte III, la Tempête', 'Seul le cœur compte, revenus doublés'], ['Assaut final', 'Tous au Mont des Arts']];

let ac;
export const activerSon = () => { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { } };
export function son(k) {
  if (!ac) return;
  const S = { ok: [[523, 0, .09], [784, .09, .16]], non: [[196, 0, .22]], alerte: [[880, 0, .12], [660, .14, .12], [880, .28, .16]], boom: [[90, 0, .4], [60, .1, .5]], tic: [[1200, 0, .03]], tir: [[320, 0, .06], [140, .05, .14]], gagne: [[523, 0, .12], [659, .12, .12], [784, .24, .12], [1046, .36, .35]] }[k] || [];
  for (const [f, t, d] of S) { const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + t; o.type = k === 'boom' || k === 'tir' ? 'sawtooth' : 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.0001, a); g.gain.exponentialRampToValueAtTime(.22, a + .01); g.gain.exponentialRampToValueAtTime(.0001, a + d); o.connect(g).connect(ac.destination); o.start(a); o.stop(a + d + .02); }
}
export const vibre = p => { try { navigator.vibrate?.(p); } catch { } };
export function toast(m, k = '', ms = 4200) {
  const t = el(`<div class="toast ${k}">${h(m)}</div>`), z = $('#toasts'); z.append(t); while (z.children.length > 3) z.firstChild.remove(); setTimeout(() => t.remove(), ms);
}
export function plein(html, cls = '') { const p = el(`<div class="plein ${cls}" role="dialog"><div class="dedans">${html}</div></div>`); $('#calque').append(p); return p; }
export function confirmer(titre, txt, oui = 'Confirmer', cls = '') {
  return new Promise(r => { const p = plein(`<h2>${h(titre)}</h2><p>${h(txt)}</p><button class="btn ${cls}" data-o>${h(oui)}</button><button class="btn clair" data-n>Annuler</button>`); $('[data-o]', p).onclick = () => { p.remove(); r(true); }; $('[data-n]', p).onclick = () => { p.remove(); r(false); }; });
}

export const REGLES = `
<h3>Le but</h3><p>Avoir le plus de points au bout de 3 heures. Chaque secteur tenu rapporte 1 à 3 points par minute, selon son niveau.</p>
<h3>Prendre un secteur</h3><ul><li>Approchez-vous à moins de 90 m, puis réussissez une mission au choix : <b>défi de rue</b>, <b>blind test</b>, <b>photo</b>, <b>question</b> ou <b>piratage</b>.</li><li>Rejouez une mission sur un secteur à vous pour le renforcer, jusqu’au niveau 3.</li><li>Dès l’Acte II, attaquez un secteur ennemi (piratage, blind test ou défi) pour lui faire perdre un niveau. À zéro, il est à vous. Si ses défenseurs sont sur place, il faut d’abord les battre.</li><li>Les réponses aux questions sont dans les fiches de visite.</li></ul>
<h3>Les duels</h3><ul><li>Deux équipes à moins de 100 m peuvent se défier. Un seul téléphone par équipe suffit.</li><li>À chaque manche, tout le monde choisit en même temps : <b>recharger</b> (+1 munition), <b>tirer</b> (1 munition, −1 vie), <b>bouclier</b> (bloque un tir, pas trois fois de suite), <b>bazooka</b> (3 munitions, −2 vies, traverse le bouclier).</li><li>Le perdant est K.-O. 5 minutes et perd un quart de ses crédits.</li></ul>
<h3>Le déroulé</h3><ul><li><b>Déploiement</b> : chacun rejoint son QG, imprenable.</li><li><b>Acte I</b> : on prend les secteurs neutres.</li><li><b>Acte II</b> : on attaque, on mine, on torpille.</li><li><b>Acte III</b> : la tempête gèle les faubourgs. Seul le cœur compte, à revenu double, et les scores sont masqués.</li><li><b>Assaut final</b> : bataille à trois au Mont des Arts. Chaque paire de secteurs tenus au cœur donne une vie en plus. Le vainqueur gagne 300 points.</li></ul>
<h3>Et aussi</h3><ul><li>Les défis en photo ou en vidéo sont jugés par le maître du jeu. Un coup de cœur vaut 30 points.</li><li>Des blind tests généraux tombent en cours de partie : +50 pour la première équipe.</li><li>Un objectif secret par équipe : +200 points.</li><li>Les alliances, les pots-de-vin et les trahisons sont permis.</li></ul>
<h3>Sécurité</h3><p>On marche, on ne court pas. Regardez la rue et les trams, pas l’écran, et arrêtez-vous pour jouer. Restez discrets dans les églises et les lieux de mémoire. Une équipe ne se sépare pas.</p>`;
