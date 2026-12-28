// Petits outils partagés : appels serveur, échappement, icônes, sons, notifications.
import { LIEUX, DEVISES } from './lieux.js';
export { LIEUX, DEVISES };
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
// Le jeton est aussi gardé par onglet : on peut tester en maître du jeu dans un onglet et en joueur dans un autre.
const onglet = (k, v) => { try { return v === undefined ? sessionStorage.getItem('sk_' + k) : v == null ? sessionStorage.removeItem('sk_' + k) : sessionStorage.setItem('sk_' + k, v); } catch { return null; } };
export const lire = k => { try { return (['token', 'code'].includes(k) && onglet(k)) || (localStorage.getItem('sk_' + k) ?? mem[k] ?? null); } catch { return mem[k] ?? null; } };
export const ecrire = (k, v) => { mem[k] = v; if (['token', 'code'].includes(k)) onglet(k, v ?? null); try { v == null ? localStorage.removeItem('sk_' + k) : localStorage.setItem('sk_' + k, v); } catch { } if (v == null) delete mem[k]; };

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
  msgs: I('<path d="M4 5h16v11H11l-4.500 4v-4H4ZM8 9.500h8M8 12.500h5"/>'),
  praline: I('<path d="M5 15c0-5 3-8.500 7-8.500s7 3.500 7 8.500ZM3.500 15h17l-2 4.500h-13ZM9 10c1.500 1.500 4 1.500 6 0"/>'),
  malediction: I('<path d="M12 3a7.500 7.500 0 0 0-4.500 13.500V20h9v-3.500A7.500 7.500 0 0 0 12 3ZM10.500 20v-2M13.500 20v-2"/><path d="M9 11h.01M15 11h.01"/>'),
  journal: I('<path d="M5 4h14v16H5ZM8.500 8.500h7M8.500 12h7M8.500 15.500h4"/>'),
};

export const OBJETS = [
  ['malediction', 'Malédiction', 55, 'Jette un gage à une équipe : plus aucune mission pour elle tant qu’elle ne l’a pas filmé (10 minutes au plus).'],
  ['sonar', 'Sonar', 40, 'Positions exactes des ennemis pendant 90 secondes. Ils sont prévenus.'],
  ['brouilleur', 'Brouilleur', 40, 'Fait disparaître vos zones, du radar et du sonar pendant 12 minutes.'],
  ['mine', 'Mine', 60, 'À poser sur un secteur à vous. Le prochain ennemi qui y joue est K.-O. 4 minutes.'],
  ['bouclier', 'Bouclier', 70, 'Le secteur où vous êtes devient imprenable pendant 20 minutes.'],
  ['torpille', 'Torpille', 110, 'Retire un niveau à un secteur ennemi, à distance. Dès l’Acte II.'],
  ['fumigene', 'Fumigène', 50, 'Pour s’éclipser au tout début d’un duel.'],
  ['trousse', 'Trousse', 35, 'Vous relève tout de suite d’un K.-O.'],
];
export const PHASES = [['Déploiement', 'Rejoignez votre QG'], ['Acte I, la Conquête', 'Prenez les secteurs neutres'], ['Acte II, la Guerre', 'Attaquez les secteurs ennemis'], ['Acte III, la Tempête', 'Seul le cœur compte, revenus doublés'], ['Assaut final', 'Tous au Mont des Arts']];

let ac;
export const activerSon = () => { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { } };
export function son(k) {
  if (!ac) return;
  const S = { ok: [[523, 0, .09], [784, .09, .16]], non: [[196, 0, .22]], alerte: [[880, 0, .12], [660, .14, .12], [880, .28, .16]], boom: [[90, 0, .4], [60, .1, .5]], tic: [[1200, 0, .03]], coeur: [[62, 0, .13], [50, .17, .16]], duel: [[196, 0, .16], [196, .2, .16], [294, .4, .4]], n0: [[262, 0, .2]], n1: [[330, 0, .2]], n2: [[392, 0, .2]], n3: [[494, 0, .2]], n4: [[587, 0, .2]], n5: [[698, 0, .2]], tir: [[320, 0, .06], [140, .05, .14]], gagne: [[523, 0, .12], [659, .12, .12], [784, .24, .12], [1046, .36, .35]] }[k] || [];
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
<h3>Prendre un secteur</h3><ul><li>Approchez-vous à moins de 90 m, puis réussissez une mission au choix.</li><li><b>Défi de rue</b> : une photo ou une vidéo, souvent avec des inconnus. Le maître du jeu juge.</li><li><b>Blind test</b> : écrivez le titre <b>et</b> l’artiste. Vous n’entendez d’abord que 5 secondes, un peu plus à chaque erreur, et vous avez 5 essais.</li><li><b>Questions</b> : deux d’affilée, 30 secondes chacune, sans droit à l’erreur. Tout est dans les fiches de visite, à condition de les avoir lues avant.</li><li><b>Photo</b> : une mise en scène imposée.</li><li><b>Piratage</b> : coffre, mélodie ou désamorçage. C’est fait pour être raté.</li><li>À deux sur place, vous prenez le secteur directement au niveau 2. Rejouez une mission pour le renforcer, jusqu’au niveau 3.</li><li>Dès l’Acte II, attaquez un secteur ennemi (piratage, blind test ou défi) pour lui faire perdre un niveau. À zéro, il est à vous. Si ses défenseurs sont sur place, battez-les d’abord.</li></ul>
<h3>Ensemble ou séparés ?</h3><p>Comme vous voulez. À deux, vous capturez plus fort et vous avez une vie de plus en duel. Séparés, vous couvrez deux secteurs à la fois, mais un éclaireur seul est une proie.</p>
<h3>Sentir l’ennemi</h3><ul><li>Des zones floues montrent en permanence où rôdent les autres, à 200 m près.</li><li>À moins de 500 m, le radar donne une distance et une direction, et le cœur bat de plus en plus vite.</li><li>À moins de 100 m : contact, vous pouvez défier.</li></ul>
<h3>Les duels</h3><ul><li>Celui qui défie choisit l’enjeu : la bourse, un territoire, ou quitte ou double. L’équipe défiée choisit l’arme.</li><li><b>Fusillade</b> : à chaque manche, tout le monde choisit en même temps. Recharger (+1 munition), tirer (1 munition, −1 vie), bouclier (bloque un tir, pas trois fois de suite), bazooka (3 munitions, −2 vies, traverse le bouclier). L’attaquant commence avec une munition.</li><li><b>Réflexe</b> : dégainez au vert. Attention aux leurres.</li><li><b>Blind test</b> : le premier qui a titre et artiste prend la manche.</li><li><b>Face à face</b> : une épreuve en vrai, sans téléphone.</li><li>Les perdants présents sont K.-O. 5 minutes. Leur coéquipier resté ailleurs continue.</li></ul>
<h3>La Praline d’or</h3><p>Elle apparaît quelque part au cœur de la ville. Qui la porte gagne 4 points par minute, mais tout le monde voit exactement où il est. Un duel perdu et elle change de poche. La garder jusqu’à l’assaut final vaut 100 points.</p>
<h3>Le déroulé</h3><ul><li><b>Déploiement</b> : chacun rejoint son QG, imprenable.</li><li><b>Acte I</b> : on prend les secteurs neutres.</li><li><b>Acte II</b> : on attaque, on mine, on torpille.</li><li><b>Acte III</b> : la tempête gèle les faubourgs. Seul le cœur compte, à revenu double, et les scores sont masqués.</li><li><b>Assaut final</b> : bataille à trois au Mont des Arts. Chaque paire de secteurs tenus au cœur donne une vie en plus. Le vainqueur gagne 300 points.</li></ul>
<h3>Et aussi</h3><ul><li>Négociez, menacez, trahissez : l’onglet Messages permet d’écrire à une équipe, de lui proposer ou réclamer des crédits, et de signer une trêve de 15 minutes.</li><li>Au marché noir, la malédiction oblige une équipe à se filmer en train de faire un gage avant de pouvoir rejouer.</li><li>Fernand, cafetier et informateur, sait des choses. Il faut le convaincre.</li><li>Un objectif secret par équipe : +200 points.</li></ul>
<h3>Les trois équipes</h3>${DEVISES.map(d => `<p><b>${d.nom}</b>. ${d.sens}</p>`).join('')}`;
