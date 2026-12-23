// SEKTOR : entrée de l'app et écran des joueurs.
import { rpc, informateur, lire, ecrire, h, $, $$, el, dist, metres, mmss, hhmm, emb, niv, IC, OBJETS, PHASES, REGLES, LIEUX, L, son, activerSon, vibre, toast, plein, confirmer } from './commun.js';
import { creerCarte } from './plan.js';
import { pirater, ecranDuel } from './jeux.js';
import { prendrePhoto, filmer, blindtest, couper } from './capture.js';
import { consoleMJ } from './mj.js';
import { bilan } from './bilan.js';

const app = $('#app');
export const S = { d: null, ev: [], dec: 0, pos: null, sel: null, tab: 'carte', since: 0, lus: +lire('lus') || 0, hors: 0, occupe: false, blindVu: 0 };
let token = null, carte = null, duel = null, minuterie = null, enCours = false, veille = null, suivi = null, chatOuvert = false, premier = true;

export const act = async (a, p = {}) => {
  let r; try { r = await rpc('sk_act', { p_token: token, p_action: a, p }); } catch { toast('Réseau capricieux, réessayez.', 'err'); return { error: 'reseau', dit: true }; }
  if (r.error && !r.dit) { toast(r.error, 'err'); son('non'); }
  synchro(true); return r;
};
export const maintenant = () => Date.now() / 1000 + S.dec;

// ── Démarrage ──────────────────────────────────────────────────────
async function demarrer() {
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js').catch(() => { });
  const q = new URLSearchParams(location.hash.slice(1)), mj = q.get('mj'), code = q.get('e');
  if (mj) { ecrire('token', mj); history.replaceState(null, '', '/'); }
  token = lire('token');
  if (code && !mj) { const vu = lire('code'); if (token && vu === code.toUpperCase()) return entrer(); return rejoindre(code); }
  if (token) return entrer();
  accueil();
}

function accueil(err = '') {
  app.className = ''; app.innerHTML = `<main class="accueil"><div class="plaque geante"><b>SEKTOR</b><i>Bruxelles, 30 décembre</i></div><div class="bande"><i style="background:#E03A2F"></i><i style="background:#F2B400"></i><i style="background:#0A9B6B"></i></div>
  <p style="font-size:18px">Vingt secteurs, trois équipes, trois heures. Le centre de Bruxelles est à prendre, à pied, à coups de défis, de blind tests et de duels.</p>
  <form class="pile"><label><span class="et">Code d’équipe</span><input class="champ" name="c" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="8" placeholder="Donné par le maître du jeu"></label><p class="err" ${err ? '' : 'hidden'}>${h(err)}</p><button class="btn">Rejoindre mon équipe</button></form>
  <button class="btn clair" data-r>Lire les règles</button></main>`;
  $('form', app).onsubmit = e => { e.preventDefault(); const c = e.target.c.value.trim(); if (c) rejoindre(c); };
  $('[data-r]', app).onclick = regles;
}
function regles() { const p = plein(`<div class="haute"><h1>Les règles</h1><button class="quitter" data-q>Fermer</button></div><div class="regles">${REGLES}</div>`); $('.dedans', p).style.margin = '0 auto'; $('[data-q]', p).onclick = () => p.remove(); }

async function rejoindre(code) {
  app.innerHTML = '<main class="accueil"><p>Connexion…</p></main>';
  let t; try { t = await rpc('sk_team', { p_code: code }); } catch { return accueil('Pas de réseau. Réessayez dans un instant.'); }
  if (t.error) return accueil(t.error);
  app.innerHTML = `<main class="accueil"><div style="text-align:center;font-size:92px;line-height:1">${emb(t)}</div><h1 style="text-align:center">Vous rejoignez ${h(t.name.replace(/^Les /, 'les '))}</h1>${t.players.length ? `<p style="text-align:center">Déjà là : ${t.players.map(h).join(', ')}</p>` : ''}
  <form class="pile"><label><span class="et">Votre prénom</span><input class="champ" name="n" autocomplete="given-name" maxlength="20" value="${h(lire('nom') || '')}"></label><p class="err" hidden></p><button class="btn">C’est parti</button></form>
  <p class="petit">Pendant la partie, votre position sert à jouer : votre équipe et le maître du jeu la voient, et vos adversaires seulement avec un sonar. Le trajet de l’équipe est gardé pour le bilan, jusqu’à la remise à zéro de la partie.</p></main>`;
  $('form', app).onsubmit = async e => {
    e.preventDefault(); const n = e.target.n.value.trim(), er = $('.err', app); if (!n) { er.hidden = false; er.textContent = 'Il faut un prénom.'; return; }
    activerSon(); let r; try { r = await rpc('sk_join', { p_code: code, p_name: n }); } catch { r = { error: 'Pas de réseau, réessayez.' }; }
    if (r.error) { er.hidden = false; er.textContent = r.error; return; }
    token = r.token; ecrire('token', token); ecrire('nom', n); ecrire('code', code.toUpperCase()); history.replaceState(null, '', '/'); entrer();
  };
}

async function entrer() {
  app.innerHTML = '<main class="accueil"><p>Connexion…</p></main>';
  let d; try { d = await rpc('sk_sync', { p_token: token, p_since: 0 }); } catch { app.innerHTML = '<main class="accueil"><h2>Pas de réseau</h2><p>La partie reprendra dès que la connexion revient.</p><button class="btn">Réessayer</button></main>'; $('.btn', app).onclick = entrer; return; }
  if (d.error) { ecrire('token', null); ecrire('code', null); return accueil('Votre session a expiré, entrez à nouveau le code.'); }
  if (d.me.role === 'gm') { gardeEveil(); return consoleMJ(token); }
  recevoir(d); coquille(); garde();
}

// ── GPS, écran allumé, son : demandent un geste de l'utilisateur ────
function garde() {
  if (S.d.game.sandbox) { activerSon(); boucle(); return; }
  const p = plein(`<div class="plaque"><b>Prêts à partir ?</b></div><p>Le jeu a besoin de votre position et d’un écran qui reste allumé.</p><ul style="margin:0;padding-left:20px"><li>Autorisez la localisation <b>précise</b>.</li><li>Gardez l’app ouverte quand vous jouez.</li><li>Partez avec une batterie externe.</li></ul><button class="btn">Activer et jouer</button><p class="err" hidden></p><button class="quitter" data-s>Continuer sans GPS (pour regarder)</button>`);
  const go = () => { p.remove(); boucle(); };
  $('[data-s]', p).onclick = () => { activerSon(); go(); };
  $('.btn', p).onclick = () => {
    activerSon(); gardeEveil(); const e = $('.err', p);
    if (!navigator.geolocation) { e.hidden = false; e.textContent = 'Ce navigateur ne donne pas la position.'; return; }
    navigator.geolocation.getCurrentPosition(x => { recevoirPos(x); suivre(); go(); }, er => { e.hidden = false; e.textContent = er.code === 1 ? 'Localisation refusée. Autorisez-la pour ce site dans les réglages du navigateur, puis réessayez.' : 'Position introuvable. Sortez à l’air libre et réessayez.'; }, { enableHighAccuracy: true, timeout: 15000 });
  };
}
const recevoirPos = x => { S.pos = { lat: x.coords.latitude, lng: x.coords.longitude, acc: x.coords.accuracy, at: Date.now() }; carte?.moi(S.pos.lat, S.pos.lng); fiche(); };
const suivre = () => { if (suivi != null) navigator.geolocation.clearWatch(suivi); suivi = navigator.geolocation.watchPosition(recevoirPos, () => { }, { enableHighAccuracy: true, maximumAge: 4000, timeout: 30000 }); };
async function gardeEveil() { try { veille = await navigator.wakeLock?.request('screen'); } catch { } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; gardeEveil(); if (suivi != null) suivre(); if (S.d && token && carte) synchro(true); });

// ── Synchronisation ────────────────────────────────────────────────
function boucle() { clearTimeout(minuterie); minuterie = setTimeout(() => synchro().then(boucle), S.d?.duel?.status === 'live' ? 900 : S.d?.game.status === 'live' ? 2600 : 4000); }
async function synchro(force) {
  if (enCours) { if (force) setTimeout(() => synchro(), 350); return; } enCours = true;
  try {
    const p = S.pos && (S.d.game.sandbox || Date.now() - S.pos.at < 60000) ? S.pos : null;
    const d = await rpc('sk_sync', { p_token: token, p_since: S.since, p_lat: p?.lat ?? null, p_lng: p?.lng ?? null, p_acc: p?.acc ?? null });
    if (d.error) { ecrire('token', null); ecrire('code', null); location.reload(); return; }
    S.hors = 0; recevoir(d); peindre();
  } catch (e) { if (++S.hors === 2) peindre(); if (!(e instanceof TypeError) && e.name !== 'AbortError' && !/HTTP/.test(e.message)) console.error(e); }
  finally { enCours = false; }
}
function recevoir(d) {
  S.dec = d.now - Date.now() / 1000;
  if (d.last < S.since) { S.ev = []; S.since = 0; } // partie remise à zéro
  for (const e of d.events) if (e.id > S.since) { S.ev.push(e); if (!premier) annonce(e); }
  S.since = Math.max(S.since, d.last); S.ev = S.ev.slice(-150); premier = false; S.d = d;
}
function annonce(e) {
  if (e.k === 'photo') return; toast(e.m, e.k, e.k === 'phase' || e.k === 'mj' ? 7500 : 4200);
  if (['alerte', 'boom'].includes(e.k)) { son(e.k); vibre([120, 60, 120]); } else if (['mj', 'phase', 'defi', 'drop'].includes(e.k)) { son('alerte'); vibre(150); } else if (e.k === 'bonus') son('ok');
}
const eq = i => S.d.teams.find(t => t.id === i), nous = () => eq(S.d.me.team);

// ── Coquille ───────────────────────────────────────────────────────
const ONG = [['carte', 'Carte', IC.carte], ['visite', 'Visite', IC.visite], ['sac', 'Sac', IC.sac], ['indic', 'Indic', IC.indic], ['radio', 'Radio', IC.radio]];
function coquille() {
  app.className = ''; app.innerHTML = `<header class="haut"></header><div class="corps"><div id="carte"></div><div class="bandeau"></div><div class="outils"><button data-moi aria-label="Me recentrer">${IC.cible}</button><button data-3d aria-label="Vue en relief">3D</button><button data-regles aria-label="Règles">?</button></div><section class="fiche" hidden></section>${ONG.slice(1).map(([k]) => `<section class="vue" data-vue="${k}" hidden><div class="dedans"></div></section>`).join('')}</div><nav class="onglets">${ONG.map(([k, n, i]) => `<button data-o="${k}">${i}${n}</button>`).join('')}</nav>`;
  carte = creerCarte('carte', { surSecteur: id => { S.sel = id; S.mini = false; fiche(); carte.aller(L[id].lat, L[id].lng, 15.4); }, surCarte: (la, ln) => { if (S.d.game.sandbox) { S.pos = { lat: la, lng: ln, acc: 8, at: Date.now() }; carte.moi(la, ln); synchro(true); } S.sel = null; fiche(); } });
  duel = ecranDuel({ equipe: S.d.me.team, act, fumi: () => (nous().inv.fumigene || 0) > 0 });
  $('.onglets', app).onclick = e => { const b = e.target.closest('[data-o]'); if (b) onglet(b.dataset.o); };
  $('[data-moi]', app).onclick = () => S.pos ? carte.aller(S.pos.lat, S.pos.lng) : toast('Position inconnue pour l’instant.');
  $('[data-3d]', app).onclick = () => carte.relief(); $('[data-regles]', app).onclick = regles;
  if (S.pos) carte.moi(S.pos.lat, S.pos.lng);
  carte.map.once('load', () => carte.tout(260)); onglet('carte'); peindre(); setInterval(() => { if (S.d) { haut(); bandeau(); } }, 1000);
}
export function onglet(k) {
  S.tab = k; $('.corps', app).dataset.tab = k; for (const b of $$('[data-o]', app)) b.setAttribute('aria-current', b.dataset.o === k); for (const v of $$('.vue', app)) v.hidden = v.dataset.vue !== k;
  if (k === 'radio') { S.lus = S.since; ecrire('lus', S.lus); } if (k === 'indic') chargerChat(); vues();
}
const ecrisSi = (n, html) => { if (n && n.dataset.k !== html) { n.dataset.k = html; n.innerHTML = html; return true; } return false; };

function peindre() {
  if (!carte) return;
  for (const c of S.d.contacts || []) if (!(S.vusC || []).includes(c)) { toast(`Contact ! ${eq(c).name} à portée de duel.`, 'alerte'); son('alerte'); vibre([200, 80, 200]); } S.vusC = S.d.contacts || [];
  haut(); bandeau(); carte.secteurs(S.d.sectors, S.d.teams); carte.gens(S.d.pos, S.d.teams); carte.caisses(S.d.drops, prendreCaisse); fiche(); vues();
  const enc = duel.maj(S.d.duel, S.d.teams, S.dec); if (enc) setTimeout(() => duel.maj(S.d.duel, S.d.teams, S.dec), enc + 30);
  if (S.d.game.status === 'ended' && !S.finVue) { S.finVue = true; ouvrirBilan(); } if (S.d.game.status !== 'ended') S.finVue = false;
}
function haut() {
  const g = S.d.game, n = nous(), t = maintenant(), left = g.status === 'live' ? Math.max(0, g.left - (t - S.d.now)) : g.left;
  const etat = { lobby: 'En attente du départ', paused: 'Partie en pause', ended: 'Partie terminée' }[g.status] || PHASES[g.phase][0];
  const parts = S.d.teams.map(x => `<i style="background:${x.color};flex:${Math.max(.15, x.n)}"></i>`).join('');
  ecrisSi($('.haut', app), `<div class="l1"><div class="nom">${emb(n)}${h(n.name)}</div><div class="val"><b>${n.score == null ? '? ? ?' : n.score}</b><span>points</span></div><div class="val"><b>${n.credits}</b><span>crédits</span></div></div><div class="l2"><span>${S.hors > 1 ? 'Hors ligne, nouvelle tentative…' : etat}</span>${g.status === 'live' ? `<span class="t">${mmss(left)}</span>` : ''}</div><div class="parts">${parts}</div>`);
}
function bandeau() {
  const d = S.d, n = nous(), t = maintenant(), r = [];
  if (S.d.game.status === 'lobby') r.push(`<div><h3>Bienvenue, ${h(d.me.name)}</h3>Votre QG : <b>${h(L[n.hq].nom)}</b>. Lisez les règles (bouton ?) en attendant le départ.</div>`);
  if (d.game.phase === 0 && d.game.status === 'live') r.push(`<div><h3>Direction votre QG</h3>${h(L[n.hq].nom)}${S.pos ? `, à ${metres(dist(S.pos.lat, S.pos.lng, L[n.hq].lat, L[n.hq].lng))}` : ''}</div>`);
  if (n.ko > t) r.push(`<div class="contact"><h3>K.-O. encore ${mmss(n.ko - t)}</h3>Reculez, soufflez, lisez une fiche.${n.inv.trousse ? '<button class="btn clair court" data-act="trousse">Utiliser une trousse</button>' : ''}</div>`);
  for (const c of d.contacts || []) r.push(`<div class="contact"><h3>Contact : ${h(eq(c).name)}</h3>Ils sont à moins de 100 m.<button class="btn clair court" data-duel="${c}">Provoquer en duel</button></div>`);
  if (d.blind && !d.blind.done && d.blind.mine == null) r.push(`<button class="ruban" data-act="blind"><span>Blind test général : jouer</span><b class="chiffre">${mmss(d.blind.until - t)}</b></button>`);
  if (d.challenge && d.challenge.until > t) r.push(`<button class="ruban" data-act="defi"><span>Défi : ${h(d.challenge.title)} (+${d.challenge.pts})</span><b class="chiffre">${mmss(d.challenge.until - t)}</b></button>`);
  if (S.pos) for (const c of d.drops) { const m = dist(S.pos.lat, S.pos.lng, c.lat, c.lng); if (m < 90) r.push(`<div class="or"><h3>${h(c.label)}</h3>À ${metres(m)}.<button class="btn court" data-caisse="${c.id}">Ramasser</button></div>`); }
  if (n.sonar > t) r.push(`<div><b>Sonar actif</b>, ${mmss(n.sonar - t)}</div>`); if (d.game.double) r.push('<div class="or"><b>Revenus doublés</b></div>');
  if (d.game.sandbox) r.push('<div>Mode répétition : touchez la carte pour vous déplacer.</div>');
  if (!S.pos && !d.game.sandbox && d.game.status === 'live') r.push('<div class="contact">Pas de position GPS. Rechargez la page et activez la localisation.</div>');
  const b = $('.bandeau', app);
  if (ecrisSi(b, r.slice(0, 3).join(''))) b.onclick = e => {
    const x = e.target.closest('button'); if (!x) return;
    if (x.dataset.duel) act('duel', { team: +x.dataset.duel }); if (x.dataset.caisse) prendreCaisse(+x.dataset.caisse);
    if (x.dataset.act === 'trousse') act('use', { item: 'trousse' }); if (x.dataset.act === 'blind') blindGeneral(); if (x.dataset.act === 'defi') voirDefi();
  };
}
async function prendreCaisse(id) { const r = await act('claim', { id }); if (r.ok) { son('gagne'); toast('Caisse récupérée : ' + [r.reward.credits && `${r.reward.credits} crédits`, r.item, r.reward.points && `${r.reward.points} points`].filter(Boolean).join(', ') + '.', 'bonus'); } }
function voirDefi() { const c = S.d.challenge; if (!c) return; const p = plein(`<h2>${h(c.title)}</h2><p style="font:700 26px/1.15 BC">${h(c.txt)}</p><p>${c.pts} points en jeu. Le maître du jeu désigne le vainqueur.</p><button class="btn">Compris</button>`); $('.btn', p).onclick = () => p.remove(); }
async function blindGeneral() { const b = S.d.blind; if (!b) return; const r = await blindtest(b.ref, b.c, 'Blind test général', async i => { const x = await act('blind', { id: b.id, answer: i }); return x; }); if (r) { son(r.ok ? 'gagne' : 'non'); } }

// ── Fiche d'un secteur et missions ─────────────────────────────────
function proche() { if (!S.pos) return null; let m = null, dm = 1e9; for (const l of LIEUX) { const x = dist(S.pos.lat, S.pos.lng, l.lat, l.lng); if (x < dm) { dm = x; m = l; } } return dm <= 90 + Math.min(S.pos.acc || 20, 50) ? m.id : null; }
function fiche() {
  const f = $('.fiche', app); if (!f || !S.d) return;
  const id = S.sel || proche(); if (!id) { f.hidden = true; f.dataset.k = ''; return; } f.hidden = false;
  const l = L[id], s = S.d.sectors[id], g = S.d.game, n = nous(), t = maintenant(), p = s.t ? eq(s.t) : null, m = S.pos ? dist(S.pos.lat, S.pos.lng, l.lat, l.lng) : null, ici = m != null && m <= 90 + Math.min(S.pos.acc || 20, 50);
  const u = S.d.used?.[id] || { photo: 0, quiz: 0, music: 0, defi: 0 }, cd = k => (S.d.cds?.[k + ':' + id] || 0) > t ? S.d.cds[k + ':' + id] - t : 0, vu = S.d.visited.includes(id), notre = p && p.id === n.id, ennemi = p && !notre;
  let why = '';
  if (g.status !== 'live') why = 'La partie n’a pas commencé.'; else if (l.qg != null) why = notre ? 'Votre QG, imprenable.' : 'QG ennemi, imprenable.'; else if (g.phase === 0) why = 'Les captures ouvrent à l’Acte I.'; else if (g.phase === 4) why = 'Place à l’assaut final, au Mont des Arts.'; else if (!s.a) why = 'Pris dans la tempête.'; else if (n.ko > t) why = 'Vous êtes K.-O.'; else if (ennemi && g.phase < 2) why = 'Les attaques ouvrent à l’Acte II.'; else if (ennemi && s.sh > t) why = `Sous bouclier encore ${mmss(s.sh - t)}.`; else if (notre && s.l >= 3) why = 'Niveau maximum : tenez bon.'; else if (!ici) why = m == null ? 'Position inconnue.' : `À ${metres(m)}. Approchez à moins de 90 m.`;
  const bt = (k, txt, off, cl = 'clair') => `<button class="btn court ${cl}" data-m="${k}" ${off ? 'disabled' : ''}>${txt}</button>`;
  const M = why ? '' : `<p style="margin:0 2px 8px"><b>${ennemi ? 'Attaquer' : notre ? 'Renforcer' : 'Capturer'}</b> : réussissez une mission au choix.</p><div class="pile" style="gap:8px"><div class="rang">${bt('defi', u.defi >= 2 ? 'Défis faits' : 'Défi de rue', u.defi >= 2, '')}${bt('music', cd('music') ? mmss(cd('music')) : u.music >= 3 ? 'Plus de disque' : 'Blind test', cd('music') || u.music >= 3, '')}</div><div class="rang">${ennemi ? '' : bt('photo', u.photo >= 2 ? 'Photos faites' : 'Photo', u.photo >= 2) + bt('quiz', u.quiz >= 2 ? 'Questions finies' : 'Question', u.quiz >= 2)}${bt('hack', cd('hack') ? mmss(cd('hack')) : 'Piratage', cd('hack'))}</div></div>`;
  const poses = notre && l.qg == null && ici && g.status === 'live' && g.phase > 0 ? [n.inv.mine && !s.m && ['mine', 'Poser une mine'], n.inv.bouclier && !(s.sh > t) && ['bouclier', 'Poser un bouclier']].filter(Boolean) : ennemi && l.qg == null && g.phase >= 2 && s.a && n.inv.torpille ? [['torpille', 'Lancer une torpille']] : [];
  const html = `<div style="position:relative"><div class="plaque"><b>${h(l.nom)}</b><i>${h(l.nl)}</i></div><button class="fermer gauche" data-mini aria-label="${S.mini ? 'Déplier' : 'Replier'}">${S.mini ? '▴' : '▾'}</button>${S.sel ? '<button class="fermer" data-x aria-label="Fermer">×</button>' : ''}</div>${S.mini ? '' : `<div class="etat">${p ? `${emb(p)} ${h(p.name)} ${l.qg == null ? niv(s.l, p.color) : ''}` : 'Secteur neutre'}${s.m ? ' · <b>miné par vous</b>' : ''}${notre && s.sh > t ? ` · bouclier ${mmss(s.sh - t)}` : ''}</div>${why ? `<p style="margin:0 2px 10px">${why}</p>` : M}<div class="pile" style="gap:8px;margin-top:8px">${poses.map(([k, x]) => `<button class="btn court ${k === 'torpille' ? 'rouge' : ''}" data-pose="${k}">${x}</button>`).join('')}<button class="quitter" style="padding:4px" data-lire>${vu ? 'Lire la fiche de visite' : 'Fiche de visite : se débloque sur place'}</button></div>`}`;
  if (ecrisSi(f, html)) f.onclick = async e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if ('mini' in b.dataset) { S.mini = !S.mini; return fiche(); } if ('x' in b.dataset) { S.sel = null; return fiche(); } if ('lire' in b.dataset) { return vu ? lireFiche(id) : toast('Allez sur place pour débloquer cette fiche.'); }
    if (b.dataset.pose) { const nom = OBJETS.find(o => o[0] === b.dataset.pose)[1]; const r = await act('use', { item: b.dataset.pose, sector: id }); if (r.ok) { toast(nom + (b.dataset.pose === 'torpille' ? ' lancée.' : ' en place.'), 'bonus'); son(b.dataset.pose === 'torpille' ? 'boom' : 'ok'); } return; }
    if (b.dataset.m && !S.occupe) { S.occupe = true; try { await mission(id, b.dataset.m); } finally { S.occupe = false; couper(); } }
  };
}
const EFFET = { capture: 'Secteur capturé !', renfort: 'Secteur renforcé.', ebranle: 'Garnison ébranlée, continuez !', vol: 'Secteur volé !', max: 'Déjà au maximum.', bouclier: 'Bloqué par un bouclier.' };
const conclure = r => { if (r?.ok) { toast(EFFET[r.effect] || 'Mission réussie.', 'bonus'); son('gagne'); vibre([60, 40, 120]); } };
async function mission(id, kind) {
  const l = L[id], m = await act('mission_start', { sector: id, kind }); if (m.boom) { son('boom'); vibre([400, 100, 400]); return; } if (m.error) return;
  if (kind === 'hack') { const w = await pirater(m.jeu, m.diff, l.nom); const r = await act('mission_finish', { id: m.id, win: w }); if (w) conclure(r); return; }
  if (kind === 'music') { const r = await blindtest(m.ref, m.c, 'Blind test', i => act('mission_finish', { id: m.id, answer: i })); if (r) r.ok ? conclure(r) : son('non'); return; }
  if (kind === 'quiz') return question(m, l);
  if (kind === 'photo') return preuve(m, l, 'photo', l.photos[m.n]);
  if (kind === 'defi') return preuve(m, l, m.media, m.txt, true);
}
function question(m, l) {
  return new Promise(fin => {
    const p = plein(`<div class="haute"><h2>${h(l.court)}</h2><button class="quitter" data-q>Plus tard</button></div><h3 style="font-size:24px">${h(m.q)}</h3><div class="choix">${m.c.map((c, i) => `<button data-i="${i}">${h(c)}</button>`).join('')}</div><button class="btn clair" data-l>Relire la fiche de visite</button><p class="petit">Une seule réponse possible.</p>`); let ok = false;
    $('[data-q]', p).onclick = () => { p.remove(); fin(); }; $('[data-l]', p).onclick = () => lireFiche(l.id);
    $('.choix', p).onclick = async e => { const b = e.target.closest('[data-i]'); if (!b || ok) return; ok = true; const r = await act('mission_finish', { id: m.id, answer: +b.dataset.i }); if (r.error) { ok = false; return; } b.classList.add(r.ok ? 'bon' : 'mauvais'); if (!r.ok) { son('non'); $$('[data-i]', p).forEach(x => x.textContent === r.right && x.classList.add('bon')); } setTimeout(() => { p.remove(); conclure(r); fin(); }, 1500); };
  });
}
function preuve(m, l, media, txt, defi) {
  return new Promise(fin => {
    const p = plein(`<div class="haute"><h2>${defi ? (media === 'video' ? 'Défi vidéo' : 'Défi photo') : h(l.court)}</h2><button class="quitter" data-q>Fermer</button></div><p style="font:700 27px/1.15 BC">${h(txt)}</p>${defi ? '<p class="petit">Demandez toujours l’accord des gens avant de les filmer, et jamais d’enfants. Le maître du jeu jugera : +25 points en plus de la capture.</p>' : '<p class="petit">Le maître du jeu jugera la photo. Refusée, elle vous coûte un niveau.</p>'}<button class="btn" data-go>${media === 'video' ? 'Filmer (15 secondes)' : 'Prendre la photo'}</button>${defi ? '<button class="btn clair" data-autre>Tirer un autre défi</button>' : ''}<div data-ap></div>`);
    const sortir = () => { p.remove(); fin(); }; $('[data-q]', p).onclick = sortir;
    const envoyer = async x => { const b = $('[data-go]', p); b.disabled = true; b.textContent = 'Envoi…'; const r = await act('mission_finish', { id: m.id, ...x }); if (r.ok) { sortir(); conclure(r); } else { b.disabled = false; b.textContent = 'Réessayer'; if (r.error === 'Mission expirée.') sortir(); } };
    $('[data-go]', p).onclick = async () => {
      if (media === 'video') { const v = await filmer(txt); if (v) envoyer(v); return; }
      const d = await prendrePhoto(); if (!d) return; const a = $('[data-ap]', p); a.innerHTML = `<img src="${d}" alt="Votre photo" style="width:100%;max-height:48vh;object-fit:contain;border-radius:10px;background:var(--encre)"><button class="btn vert" style="margin-top:10px">Envoyer cette photo</button>`; $('[data-go]', p).textContent = 'Reprendre la photo'; $('.btn', a).onclick = () => envoyer({ media: 'photo', data: d });
    };
    const au = $('[data-autre]', p); if (au) au.onclick = async () => { au.disabled = true; const n = await act('mission_start', { sector: l.id, kind: 'defi' }); p.remove(); if (n.id) await preuve(n, l, n.media, n.txt, true); fin(); };
  });
}

// ── Fiches de visite ───────────────────────────────────────────────
export function lireFiche(id) {
  const l = L[id], p = plein(`<div class="haute"><button class="btn clair court" data-a>${IC.audio.replace('class="ic"', 'width="22" height="22"')} Écouter</button><button class="quitter" data-q>Fermer</button></div><div class="plaque"><b>${h(l.nom)}</b><i>${h(l.nl)}</i></div><h1>${h(l.titre)}</h1><div>${l.texte.map(x => `<p>${h(x)}</p>`).join('')}</div><div class="encart"><h3>L’anecdote</h3><p>${h(l.anecdote)}</p></div>${l.musique ? `<div class="encart"><h3>Côté musique</h3><p>${h(l.musique)}</p></div>` : ''}<div class="encart"><h3>À repérer sur place</h3><p>${h(l.reperer)}</p></div>`, 'lecture');
  $('.dedans', p).style.margin = '0 auto'; const sy = window.speechSynthesis; let on = false; const A = $('[data-a]', p);
  const arret = () => { on = false; sy?.cancel(); if (A.lastChild) A.lastChild.textContent = ' Écouter'; };
  if (!sy) A.remove(); else A.onclick = () => { if (on) return arret(); on = true; A.lastChild.textContent = ' Arrêter'; sy.cancel(); const v = sy.getVoices().find(v => /^fr/.test(v.lang)); [l.titre + '.', ...l.texte, l.anecdote, l.musique, 'À repérer sur place. ' + l.reperer].filter(Boolean).forEach((x, i, a) => { const u = new SpeechSynthesisUtterance(x); u.lang = 'fr-FR'; if (v) u.voice = v; u.rate = 1.02; if (i === a.length - 1) u.onend = arret; sy.speak(u); }); };
  $('[data-q]', p).onclick = () => { arret(); p.remove(); };
}

// ── Autres onglets ─────────────────────────────────────────────────
const zone = k => $(`[data-vue="${k}"] .dedans`, app);
function vues() {
  if (!S.d || !carte) return; const n = nous(), g = S.d.game, t = maintenant();
  const nb = S.ev.filter(e => e.id > S.lus && ['mj', 'phase', 'defi', 'alerte'].includes(e.k)).length, rb = $('[data-o="radio"]', app); $('.pastille', rb)?.remove(); if (nb && S.tab !== 'radio') rb.append(el(`<span class="pastille">${nb}</span>`));
  if (S.tab === 'visite') {
    const v = S.d.visited, fin = g.status === 'ended', o = [...LIEUX].map(l => ({ l, m: S.pos ? dist(S.pos.lat, S.pos.lng, l.lat, l.lng) : null, vu: fin || v.includes(l.id) })).sort((a, b) => (a.m ?? 0) - (b.m ?? 0));
    if (ecrisSi(zone('visite'), `<h1>Carnet de visite</h1><p style="margin-top:6px">${v.length} lieu${v.length > 1 ? 'x' : ''} sur ${LIEUX.length}. Chaque fiche se débloque en arrivant sur place, rapporte 5 points et contient les réponses aux questions.</p>${o.map(({ l, m, vu }) => `<button class="ligne" style="width:100%;text-align:left" data-f="${l.id}"><span class="g"><h3 style="${vu ? '' : 'color:var(--gris)'}">${h(l.nom)}</h3><span class="petit">${vu ? h(l.titre) : 'À découvrir'}</span></span><span class="chiffre" style="font-size:18px;color:var(--gris)">${m == null ? '' : metres(m)}</span></button>`).join('')}`)) zone('visite').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; const vu = S.d.visited.includes(b.dataset.f) || S.d.game.status === 'ended'; if (vu) lireFiche(b.dataset.f); else { onglet('carte'); S.sel = b.dataset.f; fiche(); carte.aller(L[S.sel].lat, L[S.sel].lng); } };
  }
  if (S.tab === 'sac') {
    const ob = n.obj, tenu = (ob.s || []).filter(s => S.d.sectors[s].t === n.id).length, live = g.status === 'live' && g.phase < 4;
    if (ecrisSi(zone('sac'), `<div class="carte" style="background:var(--email);color:#fff;border-color:var(--email)"><h3>Objectif secret : ${h(ob.nom)}</h3><p style="margin:6px 0 0">${h(ob.txt)} <b>Pour l’instant : ${tenu} sur 3.</b> Récompense : 200 points.</p></div><h2>Marché noir</h2><p class="petit" style="margin:4px 0 0">Vous avez <b class="chiffre" style="font-size:17px">${n.credits}</b> crédits.</p>${OBJETS.map(([k, x, c, d]) => { const q = n.inv[k] || 0, dir = ['sonar', 'brouilleur'].includes(k); return `<div class="objet">${IC[k]}<div class="g"><h3>${x}${q ? ` <span style="color:var(--email)">× ${q}</span>` : ''}</h3><p>${d}</p></div><div class="act"><button class="btn clair" data-achat="${k}" ${!live || n.credits < c || q >= 3 ? 'disabled' : ''}>${c} cr.</button>${dir ? `<button class="btn" data-util="${k}" ${!q || !live || n.ko > t ? 'disabled' : ''}>Utiliser</button>` : ''}</div></div>`; }).join('')}<p class="petit" style="margin-top:12px">Mine, bouclier et torpille s’utilisent depuis la fiche d’un secteur, le fumigène pendant un duel.</p><h2 style="margin-top:22px">Diplomatie</h2><p>Achetez une trêve, une alliance ou un silence.</p>${S.d.teams.filter(x => x.id !== n.id).map(x => `<div class="ligne"><span style="font-size:28px">${emb(x)}</span><h3 class="g">${h(x.name)}</h3>${[20, 50].map(c => `<button class="btn clair court" data-don="${x.id}" data-c="${c}" ${n.credits < c ? 'disabled' : ''}>Verser ${c}</button>`).join('')}</div>`).join('')}`)) zone('sac').onclick = async e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.achat) { b.disabled = true; const r = await act('buy', { item: b.dataset.achat }); if (r.ok) son('ok'); zone('sac').dataset.k = ''; }
      if (b.dataset.util) { const r = await act('use', { item: b.dataset.util }); if (r.ok) { son('ok'); if (b.dataset.util === 'sonar') { onglet('carte'); carte.tout(260); } toast(b.dataset.util === 'sonar' ? 'Sonar lancé : regardez la carte.' : 'Brouilleur actif pendant 12 minutes.', 'bonus'); } }
      if (b.dataset.don && await confirmer(`Verser ${b.dataset.c} crédits ?`, `Ils partent tout de suite chez ${eq(+b.dataset.don).name.replace(/^Les /, 'les ')}, sans garantie.`, 'Verser')) act('gift', { team: +b.dataset.don, credits: +b.dataset.c });
    };
  }
  if (S.tab === 'radio') {
    S.lus = S.since;
    if (ecrisSi(zone('radio'), `<div class="rang" style="margin-bottom:14px"><button class="btn clair" data-sos>Appeler le maître du jeu</button>${g.status === 'ended' ? '<button class="btn" data-bilan>Voir le bilan</button>' : ''}</div><h2>Classement</h2>${[...S.d.teams].sort((a, b) => (b.score ?? 0) - (a.score ?? 0)).map(x => `<div class="ligne"><span style="font-size:28px">${emb(x)}</span><span class="g"><h3>${h(x.name)}${x.bounty ? ' <span class="err">prime !</span>' : ''}</h3><span class="petit">${x.n} secteur${x.n > 1 ? 's' : ''}${x.ko > t ? ', K.-O.' : ''}</span></span><span class="chiffre" style="font-size:26px">${x.score ?? 'masqué'}</span></div>`).join('')}<h2 style="margin-top:22px">Sur les ondes</h2><ul class="journal">${[...S.ev].reverse().map(e => `<li class="${e.k}"><time>${hhmm(e.at)}</time><span>${h(e.m)}</span></li>`).join('') || '<li>Rien pour l’instant.</li>'}</ul>`)) zone('radio').onclick = e => { if (e.target.closest('[data-sos]')) sos(); if (e.target.closest('[data-bilan]')) ouvrirBilan(); };
  }
}
function sos() { const p = plein(`<h2>Message au maître du jeu</h2><textarea class="champ" rows="3" maxlength="160" placeholder="Un GPS qui boude, un litige, une question…"></textarea><button class="btn">Envoyer</button><button class="btn clair" data-q>Annuler</button>`); $('[data-q]', p).onclick = () => p.remove(); $('.btn', p).onclick = async () => { const m = $('textarea', p).value.trim(); if (!m) return; p.remove(); const r = await act('sos', { msg: m }); if (r.ok) toast('Message envoyé au maître du jeu.', 'bonus'); }; }
function ouvrirBilan() { const p = plein('<div data-b></div>'); $('.dedans', p).style.cssText = 'margin:0 auto;max-width:720px'; bilan($('[data-b]', p), token, { quitter: () => p.remove(), lireFiche }); }

// ── Informateur ────────────────────────────────────────────────────
let bulles = [];
async function chargerChat() {
  const z = zone('indic'); if (chatOuvert) return; chatOuvert = true;
  z.innerHTML = '<h1>Le Zinneke</h1><p style="margin-top:6px">Chien des rues, informateur à ses heures. Il connaît les mines, les objectifs secrets et les caisses de vos ennemis. Encore faut-il le convaincre.</p><div class="bulles"></div><form class="saisie"><input class="champ" maxlength="240" placeholder="Parlez-lui…" autocomplete="off" enterkeyhint="send"><button class="btn court" style="min-width:92px">Envoyer</button></form>';
  const r = await rpc('sk_act', { p_token: token, p_action: 'chat_log' }).catch(() => ({ log: [] })); bulles = r.log?.length ? r.log : [{ w: 'bot', m: 'Tiens, des touristes. Qu’est-ce que vous me voulez, fieu ?' }]; dessinerChat();
  $('form', z).onsubmit = async e => { e.preventDefault(); const i = $('input', z), m = i.value.trim(), b = $('button', z); if (!m || b.disabled) return; i.value = ''; b.disabled = true; bulles.push({ w: 'me', m }, { w: 'bot', m: '…' }); dessinerChat(); let r; try { r = await informateur(token, m); } catch { r = { error: 'Pas de réseau.' }; } bulles.pop(); bulles.push({ w: 'bot', m: r.reply || r.error }); b.disabled = false; dessinerChat(); };
}
function dessinerChat() { const z = zone('indic'); $('.bulles', z).innerHTML = bulles.map(b => `<div class="bulle ${b.w === 'me' ? 'me' : ''}">${h(b.m)}</div>`).join(''); z.parentElement.scrollTop = 1e6; }

// Le badge « Powered by Netlify » (offre gratuite) flotte en bas à droite : on lui laisse sa place au lieu de cacher les onglets.
setInterval(() => { const b = document.getElementById('nl-badge-frame'), r = b?.getBoundingClientRect(); document.documentElement.style.setProperty('--badge', r && r.height > 20 && r.width > 60 && getComputedStyle(b).visibility !== 'hidden' ? '56px' : '0px'); }, 1200);
window.SEKTOR = S; // utile pour les tests
demarrer();
