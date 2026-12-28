// SEKTOR : entrée de l'app et écran des joueurs.
import { rpc, informateur, lire, ecrire, h, $, $$, el, dist, metres, mmss, hhmm, emb, niv, IC, OBJETS, PHASES, REGLES, LIEUX, DEVISES, L, son, activerSon, vibre, toast, plein } from './commun.js';
import { creerCarte } from './plan.js';
import { pirater, ecranDuel, ENJEUX } from './jeux.js';
import { prendrePhoto, filmer, blindtest, couper, amorcer } from './capture.js';
import { consoleMJ } from './mj.js';
import { bilan } from './bilan.js';

const app = $('#app');
export const S = { d: null, ev: [], dec: 0, pos: null, sel: null, tab: 'carte', since: 0, lus: +lire('lus') || 0, hors: 0, occupe: false, fil: null, muet: false };
let token = null, carte = null, duel = null, minuterie = null, enCours = false, veille = null, suivi = null, premier = true;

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
  if (mj) { ecrire('token', mj); ecrire('code', null); history.replaceState(null, '', '/'); }
  token = lire('token');
  if (code && !mj) { const deja = lire('jeton:' + code.toUpperCase()); if (deja) { ecrire('token', deja); ecrire('code', code.toUpperCase()); token = deja; return entrer(); } return rejoindre(code); }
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
  const dv = DEVISES.find(d => d.nom === t.name);
  app.innerHTML = `<main class="accueil"><div style="text-align:center;font-size:92px;line-height:1">${emb(t)}</div><h1 style="text-align:center">Vous rejoignez ${h(t.name.replace(/^Les /, 'les '))}</h1>${dv ? `<p style="text-align:center;margin:0"><b>${h(dv.devise)}.</b> ${h(dv.sens)}</p>` : ''}${t.players.length ? `<p style="text-align:center">Déjà là : ${t.players.map(h).join(', ')}</p>` : ''}
  <form class="pile"><label><span class="et">Votre prénom</span><input class="champ" name="n" autocomplete="given-name" maxlength="20" value="${h(lire('nom') || '')}"></label><p class="err" hidden></p><button class="btn">C’est parti</button></form>
  <p class="petit">Pendant la partie, votre équipe et le maître du jeu voient votre position. Vos adversaires en voient une version floue, et la vraie avec un sonar ou si vous portez la Praline d’or. Le trajet de l’équipe est gardé pour le bilan, jusqu’à la remise à zéro de la partie.</p></main>`;
  $('form', app).onsubmit = async e => {
    e.preventDefault(); const n = e.target.n.value.trim(), er = $('.err', app); if (!n) { er.hidden = false; er.textContent = 'Il faut un prénom.'; return; }
    activerSon(); let r; try { r = await rpc('sk_join', { p_code: code, p_name: n }); } catch { r = { error: 'Pas de réseau, réessayez.' }; }
    if (r.error) { er.hidden = false; er.textContent = r.error; return; }
    token = r.token; ecrire('token', token); ecrire('nom', n); ecrire('code', code.toUpperCase()); ecrire('jeton:' + code.toUpperCase(), token); history.replaceState(null, '', '/'); entrer();
  };
}

async function entrer() {
  app.innerHTML = '<main class="accueil"><p>Connexion…</p></main>';
  let d; try { d = await rpc('sk_sync', { p_token: token, p_since: 0 }); } catch { app.innerHTML = '<main class="accueil"><h2>Pas de réseau</h2><p>La partie reprendra dès que la connexion revient.</p><button class="btn">Réessayer</button></main>'; $('.btn', app).onclick = entrer; return; }
  if (d.error) { const c = lire('code'); if (c) ecrire('jeton:' + c, null); ecrire('token', null); ecrire('code', null); return accueil('Votre session a expiré, entrez à nouveau le code.'); }
  if (d.v !== 2) { app.innerHTML = '<main class="accueil"><h2>Mise à jour en cours</h2><p>Le jeu se refait une beauté. Revenez dans quelques minutes.</p><button class="btn">Réessayer</button></main>'; $('.btn', app).onclick = entrer; return; }
  if (d.me.role === 'gm') { gardeEveil(); return consoleMJ(token); }
  recevoir(d); coquille(); garde();
}

// ── GPS, écran allumé, son : demandent un geste de l'utilisateur ────
const poserBac = (lat, lng) => { S.pos = { lat, lng, acc: 8, at: Date.now() }; ecrire('bac', JSON.stringify([lat, lng])); carte?.moi(lat, lng); };
function bacASable() { // mode répétition : le GPS est coupé, on se déplace au doigt
  if (suivi != null) { navigator.geolocation.clearWatch(suivi); suivi = null; }
  let p; try { p = JSON.parse(lire('bac')); } catch { } poserBac(...(p || [L['grand-place'].lat, L['grand-place'].lng]));
}
function garde() {
  if (S.d.game.sandbox) { bacASable(); activerSon(); boucle(); return; }
  const p = plein(`<div class="plaque"><b>Prêts à partir ?</b></div><p>Le jeu a besoin de votre position et d’un écran qui reste allumé.</p><ul style="margin:0;padding-left:20px"><li>Autorisez la localisation <b>précise</b>.</li><li>Gardez l’app ouverte quand vous jouez.</li><li>Partez avec une batterie externe.</li></ul><button class="btn">Activer et jouer</button><p class="err" hidden></p><button class="quitter" data-s>Continuer sans GPS (pour regarder)</button>`);
  const go = () => { p.remove(); boucle(); }; p.dataset.garde = 1;
  $('[data-s]', p).onclick = () => { activerSon(); amorcer(); go(); };
  $('.btn', p).onclick = () => {
    activerSon(); amorcer(); gardeEveil(); const e = $('.err', p);
    if (!navigator.geolocation) { e.hidden = false; e.textContent = 'Ce navigateur ne donne pas la position.'; return; }
    navigator.geolocation.getCurrentPosition(x => { recevoirPos(x); suivre(); go(); }, er => { e.hidden = false; e.textContent = er.code === 1 ? 'Localisation refusée. Autorisez-la pour ce site dans les réglages du navigateur, puis réessayez.' : 'Position introuvable. Sortez à l’air libre et réessayez.'; }, { enableHighAccuracy: true, timeout: 15000 });
  };
}
const recevoirPos = x => { if (S.d?.game.sandbox) return; S.pos = { lat: x.coords.latitude, lng: x.coords.longitude, acc: x.coords.accuracy, at: Date.now() }; carte?.moi(S.pos.lat, S.pos.lng); fiche(); };
const suivre = () => { if (suivi != null) navigator.geolocation.clearWatch(suivi); suivi = navigator.geolocation.watchPosition(recevoirPos, () => { }, { enableHighAccuracy: true, maximumAge: 4000, timeout: 30000 }); };
async function gardeEveil() { try { veille = await navigator.wakeLock?.request('screen'); } catch { } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; gardeEveil(); if (suivi != null) suivre(); if (S.d && token && carte) synchro(true); });

// ── Synchronisation ────────────────────────────────────────────────
function boucle() { clearTimeout(minuterie); minuterie = setTimeout(() => synchro().then(boucle), ['live', 'defi'].includes(S.d?.duel?.status) ? 900 : S.d?.game.status === 'live' ? 2600 : 4000); }
async function synchro(force) {
  if (enCours) { if (force) setTimeout(() => synchro(), 350); return; } enCours = true;
  try {
    if (suivi != null && !S.d.game.sandbox && Date.now() - (S.pos?.at || 0) > 20000 && Date.now() - (S.relu || 0) > 12000) { S.relu = Date.now(); suivre(); } // immobile, le téléphone n'envoie plus rien tout seul
    const p = S.pos && (S.d.game.sandbox || Date.now() - S.pos.at < 90000) ? S.pos : null;
    const d = await rpc('sk_sync', { p_token: token, p_since: S.since, p_lat: p?.lat ?? null, p_lng: p?.lng ?? null, p_acc: p?.acc ?? null });
    if (d.error) { const c = lire('code'); if (c) ecrire('jeton:' + c, null); ecrire('token', null); ecrire('code', null); location.reload(); return; }
    S.hors = 0; recevoir(d); peindre();
  } catch (e) { if (++S.hors === 2) peindre(); if (!(e instanceof TypeError) && e.name !== 'AbortError' && !/HTTP/.test(e.message)) console.error(e); }
  finally { enCours = false; }
}
function recevoir(d) {
  S.dec = d.now - Date.now() / 1000;
  if (d.last < S.since) { S.ev = []; S.since = 0; bulles = null; } // partie remise à zéro
  for (const e of d.events) if (e.id > S.since) { S.ev.push(e); if (!premier) annonce(e); }
  S.since = Math.max(S.since, d.last); S.ev = S.ev.slice(-150); premier = false; const avant = S.d; S.d = d;
  if (avant && carte && avant.game.sandbox !== d.game.sandbox) { // le maître du jeu bascule entre répétition et vrai GPS
    $$('[data-garde]').forEach(x => x.remove());
    if (d.game.sandbox) { bacASable(); boucle(); toast('Mode répétition : déplacez-vous en touchant la carte.', 'mj', 6000); } else { S.pos = null; carte.cacherMoi(); garde(); }
  }
}
function annonce(e) {
  if (e.k === 'photo') return; if (e.k === 'msg') { if (S.tab !== 'msgs') toast(e.m, 'mj', 6000); son('ok'); vibre(80); return; } toast(e.m, e.k, e.k === 'phase' || e.k === 'mj' ? 7500 : 4200);
  if (['alerte', 'boom'].includes(e.k)) { son(e.k); vibre([120, 60, 120]); } else if (['mj', 'phase', 'defi', 'drop'].includes(e.k)) { son('alerte'); vibre(150); } else if (e.k === 'bonus') son('ok');
}
const eq = i => S.d.teams.find(t => t.id === i), nous = () => eq(S.d.me.team);

// ── Coquille ───────────────────────────────────────────────────────
const ONG = [['carte', 'Carte', IC.carte], ['visite', 'Visite', IC.visite], ['sac', 'Sac', IC.sac], ['msgs', 'Messages', IC.msgs], ['radio', 'Radio', IC.radio]];
function coquille() {
  app.className = ''; app.innerHTML = `<header class="haut"></header><div class="corps"><div id="carte"></div><div class="bandeau"></div><div class="outils"><button data-moi aria-label="Me recentrer">${IC.cible}</button><button data-3d aria-label="Vue en relief">3D</button><button data-regles aria-label="Règles">?</button></div><section class="fiche" hidden></section>${ONG.slice(1).map(([k]) => `<section class="vue" data-vue="${k}" hidden><div class="dedans"></div></section>`).join('')}</div><nav class="onglets">${ONG.map(([k, n, i]) => `<button data-o="${k}">${i}${n}</button>`).join('')}</nav>`;
  carte = creerCarte('carte', { surSecteur: id => { S.sel = id; S.mini = false; fiche(); carte.aller(L[id].lat, L[id].lng, 15.4); }, surCarte: (la, ln) => { if (S.d.game.sandbox) { poserBac(la, ln); synchro(true); } S.sel = null; fiche(); } });
  duel = ecranDuel({ equipe: S.d.me.team, act, fumi: () => (nous().inv.fumigene || 0) > 0 });
  $('.onglets', app).onclick = e => { const b = e.target.closest('[data-o]'); if (b) onglet(b.dataset.o); };
  $('[data-moi]', app).onclick = () => S.pos ? carte.aller(S.pos.lat, S.pos.lng) : toast('Position inconnue pour l’instant.');
  $('[data-3d]', app).onclick = () => carte.relief(); $('[data-regles]', app).onclick = regles;
  if (S.pos) carte.moi(S.pos.lat, S.pos.lng);
  carte.map.once('load', () => carte.tout(260)); onglet('carte'); peindre(); setInterval(() => { if (S.d) { haut(); bandeau(); } }, 1000); battre();
}
// Le cœur bat quand un ennemi approche : toutes les 3 secondes à 500 m, plus d'une fois par seconde au contact
function battre() {
  const r = S.d?.radar?.[0], ok = r && !S.muet && document.visibilityState === 'visible' && !duel?.ouvert() && !document.querySelector('.plein');
  if (ok) { son('coeur'); if (r.d <= 150) vibre(35); } setTimeout(battre, ok ? 480 + r.d * 5 : 1200);
}
export function onglet(k) {
  S.tab = k; $('.corps', app).dataset.tab = k; for (const b of $$('[data-o]', app)) b.setAttribute('aria-current', b.dataset.o === k); for (const v of $$('.vue', app)) v.hidden = v.dataset.vue !== k;
  if (k === 'radio') { S.lus = S.since; ecrire('lus', S.lus); } if (k === 'msgs') S.fil = null; vues();
}
const ecrisSi = (n, html) => { if (n && n.dataset.k !== html) { n.dataset.k = html; n.innerHTML = html; return true; } return false; };

function peindre() {
  if (!carte) return;
  for (const c of S.d.contacts || []) if (!(S.vusC || []).includes(c)) { toast(`Contact ! ${eq(c).name} à portée de duel.`, 'alerte'); son('alerte'); vibre([200, 80, 200]); } S.vusC = S.d.contacts || [];
  haut(); bandeau(); carte.secteurs(S.d.sectors, S.d.teams); carte.gens(S.d.pos, S.d.teams); carte.zones(S.d.zones || [], S.d.teams); carte.caisses(S.d.drops, prendreCaisse); fiche(); vues();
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
  const d = S.d, n = nous(), t = maintenant(), r = [], ko = d.me.ko > t;
  if (S.d.game.status === 'lobby') r.push(`<div><h3>Bienvenue, ${h(d.me.name)}</h3>Votre QG : <b>${h(L[n.hq].nom)}</b>. Lisez les règles (bouton ?) en attendant le départ.</div>`);
  if (d.game.phase === 0 && d.game.status === 'live') r.push(`<div><h3>Direction votre QG</h3>${h(L[n.hq].nom)}${S.pos ? `, à ${metres(dist(S.pos.lat, S.pos.lng, L[n.hq].lat, L[n.hq].lng))}` : ''}</div>`);
  if (ko) r.push(`<div class="contact"><h3>K.-O. encore ${mmss(d.me.ko - t)}</h3>Soufflez, lisez une fiche, écrivez à vos ennemis.${n.inv.trousse ? '<button class="btn clair court" data-act="trousse">Utiliser une trousse</button>' : ''}</div>`);
  if (n.gage && n.gage.until > t) r.push(`<button class="ruban sort" data-act="gage">${IC.malediction}<span>Maudits par ${h(n.gage.par.replace(/^L/, 'l'))} : relevez le gage</span><b class="chiffre">${mmss(n.gage.until - t)}</b></button>`);
  for (const c of d.contacts || []) r.push(`<div class="contact"><h3>Contact : ${h(eq(c).name)}</h3>Ils sont à moins de 100 m, trouvez-les.<button class="btn clair court" data-duel="${c}">Défier en duel</button></div>`);
  if (d.radar?.length) r.push(`<button class="radar" data-act="muet" aria-label="Radar, toucher pour couper ou remettre le son">${d.radar.map(x => `<span class="${x.d <= 200 ? 'chaud' : ''}">${emb(eq(x.t))}<b>${x.d <= 50 ? 'tout près' : x.d + ' m'}</b> ${h(x.dir)}</span>`).join('')}<i>${S.muet ? 'son coupé' : ''}</i></button>`);
  const porteur = d.praline && d.pos.find(p => p.pr);
  if (d.me.praline) r.push('<div class="or"><h3>Vous avez la Praline d’or</h3>4 points par minute, et tout le monde vous voit. Bougez !</div>'); else if (d.praline) r.push(`<div class="or"><b>Praline d’or</b> : ${h(d.praline.n)} (${h(eq(d.praline.t).name)})${porteur && S.pos ? `, à ${metres(dist(S.pos.lat, S.pos.lng, porteur.lat, porteur.lng))}` : ''}</div>`);
  const bm = d.blind?.mine; if (d.blind && !d.blind.done && !(bm && ((bm.t && bm.a) || bm.n >= 6))) r.push(`<button class="ruban" data-act="blind"><span>Blind test général : jouer</span><b class="chiffre">${mmss(d.blind.until - t)}</b></button>`);
  if (d.challenge && d.challenge.until > t) r.push(`<button class="ruban" data-act="defi"><span>Défi : ${h(d.challenge.title)} (+${d.challenge.pts})</span><b class="chiffre">${mmss(d.challenge.until - t)}</b></button>`);
  if (S.pos) for (const c of d.drops) { const m = dist(S.pos.lat, S.pos.lng, c.lat, c.lng); if (m < 90) r.push(`<div class="or"><h3>${h(c.label)}</h3>À ${metres(m)}.<button class="btn court" data-caisse="${c.id}">Ramasser</button></div>`); }
  if (n.sonar > t) r.push(`<div><b>Sonar actif</b>, ${mmss(n.sonar - t)}</div>`); if (n.jam > t) r.push(`<div><b>Brouilleur actif</b>, ${mmss(n.jam - t)}</div>`); if (d.game.double) r.push('<div class="or"><b>Revenus doublés</b></div>');
  if (d.game.sandbox) r.push('<div>Mode répétition : touchez la carte pour vous déplacer.</div>');
  if (!S.pos && !d.game.sandbox && d.game.status === 'live') r.push('<div class="contact">Pas de position GPS. Rechargez la page et activez la localisation.</div>');
  const b = $('.bandeau', app);
  if (ecrisSi(b, r.slice(0, 4).join(''))) b.onclick = e => {
    const x = e.target.closest('button'); if (!x) return;
    if (x.dataset.duel) defier(+x.dataset.duel); if (x.dataset.caisse) prendreCaisse(+x.dataset.caisse); const a = x.dataset.act;
    if (a === 'trousse') act('use', { item: 'trousse' }); if (a === 'blind') blindGeneral(); if (a === 'defi') voirDefi(); if (a === 'gage') leverSort(); if (a === 'muet') { S.muet = !S.muet; bandeau(); }
  };
}
function defier(id) {
  const a = S.d.freres?.length, p = plein(`<h2 class="vs">Défier ${h(eq(id).name.replace(/^Les /, 'les '))}</h2><p style="text-align:center">Vous choisissez l’enjeu, ils choisissent l’arme.<br>${a ? 'Votre coéquipier est avec vous : une vie de plus.' : 'Vous êtes seul face à eux. Courageux.'}</p><div class="choix">${Object.entries(ENJEUX).map(([k, [n, x]]) => `<button data-k="${k}"><b>${n}</b><br><small>${x}</small></button>`).join('')}</div><button class="quitter" data-q>Finalement, non</button>`, 'nuit');
  p.onclick = async e => { if (e.target.closest('[data-q]')) return p.remove(); const b = e.target.closest('[data-k]'); if (!b) return; p.remove(); await act('duel', { team: id, enjeu: b.dataset.k }); };
}
async function leverSort() { const g = nous().gage; if (!g) return; const r = await preuve({ titre: 'Malédiction !', txt: g.txt, media: g.media, note: `Jetée par ${g.par.replace(/^L/, 'l')}. Aucune mission tant que la preuve n’est pas envoyée. Refusée par le maître du jeu : −30 points.`, envoyer: x => act('gage', x) }); if (r?.ok) { toast('Malédiction brisée.', 'bonus'); son('gagne'); } }
async function prendreCaisse(id) { const r = await act('claim', { id }); if (r.praline) { son('gagne'); vibre([100, 50, 100, 50, 300]); return; } if (r.ok) { son('gagne'); toast('Caisse récupérée : ' + [r.reward.credits && `${r.reward.credits} crédits`, r.item, r.reward.points && `${r.reward.points} points`].filter(Boolean).join(', ') + '.', 'bonus'); } }
function voirDefi() { const c = S.d.challenge; if (!c) return; const p = plein(`<h2>${h(c.title)}</h2><p style="font:700 26px/1.15 BC">${h(c.txt)}</p><p>${c.pts} points en jeu. Le maître du jeu désigne le vainqueur.</p><button class="btn">Compris</button>`); $('.btn', p).onclick = () => p.remove(); }
async function blindGeneral() { const b = S.d.blind; if (!b) return; const r = await blindtest({ ref: b.ref, titre: 'Blind test général', deja: b.mine, aide: '+20 pour le titre, +20 pour l’artiste, +20 pour la première équipe qui a les deux. Six essais par équipe.', repondre: x => act('blind', { id: b.id, titre: x.titre, artiste: x.artiste }) }); if (r) son(r.ok ? 'gagne' : 'non'); }

// ── Fiche d'un secteur et missions ─────────────────────────────────
function proche() { if (!S.pos) return null; let m = null, dm = 1e9; for (const l of LIEUX) { const x = dist(S.pos.lat, S.pos.lng, l.lat, l.lng); if (x < dm) { dm = x; m = l; } } return dm <= 90 + Math.min(S.pos.acc || 20, 50) ? m.id : null; }
function fiche() {
  const f = $('.fiche', app); if (!f || !S.d) return;
  const id = S.sel || proche(); if (!id) { f.hidden = true; f.dataset.k = ''; return; } f.hidden = false;
  const l = L[id], s = S.d.sectors[id], g = S.d.game, n = nous(), t = maintenant(), p = s.t ? eq(s.t) : null, m = S.pos ? dist(S.pos.lat, S.pos.lng, l.lat, l.lng) : null, ici = m != null && m <= 90 + Math.min(S.pos.acc || 20, 50);
  const u = S.d.used?.[id] || { photo: 0, quiz: 0, music: 0, defi: 0 }, cd = k => (S.d.cds?.[k + ':' + id] || 0) > t ? S.d.cds[k + ':' + id] - t : 0, vu = S.d.visited.includes(id), notre = p && p.id === n.id, ennemi = p && !notre;
  let why = '';
  if (g.status !== 'live') why = 'La partie n’a pas commencé.'; else if (l.qg != null) why = notre ? 'Votre QG, imprenable.' : 'QG ennemi, imprenable.'; else if (g.phase === 0) why = 'Les captures ouvrent à l’Acte I.'; else if (g.phase === 4) why = 'Place à l’assaut final, au Mont des Arts.'; else if (!s.a) why = 'Pris dans la tempête.'; else if (S.d.me.ko > t) why = 'Vous êtes K.-O.'; else if (n.gage && n.gage.until > t) why = 'Vous êtes maudits : relevez le gage d’abord.'; else if (ennemi && g.phase < 2) why = 'Les attaques ouvrent à l’Acte II.'; else if (ennemi && s.sh > t) why = `Sous bouclier encore ${mmss(s.sh - t)}.`; else if (notre && s.l >= 3) why = 'Niveau maximum : tenez bon.'; else if (!ici) why = m == null ? 'Position inconnue.' : `À ${metres(m)}. Approchez à moins de 90 m.`;
  const bt = (k, txt, off, cl = 'clair') => `<button class="btn court ${cl}" data-m="${k}" ${off ? 'disabled' : ''}>${txt}</button>`;
  const M = why ? '' : `<p style="margin:0 2px 8px"><b>${ennemi ? 'Attaquer' : notre ? 'Renforcer' : 'Capturer'}</b> : réussissez une mission au choix.</p><div class="pile" style="gap:8px"><div class="rang">${bt('defi', u.defi >= 2 ? 'Défis faits' : 'Défi de rue', u.defi >= 2, '')}${bt('music', cd('music') ? mmss(cd('music')) : u.music >= 3 ? 'Plus de disque' : 'Blind test', cd('music') || u.music >= 3, '')}</div><div class="rang">${ennemi ? '' : bt('photo', u.photo >= 2 ? 'Photos faites' : 'Photo', u.photo >= 2) + bt('quiz', u.quiz >= 2 ? 'Questions finies' : 'Questions', u.quiz >= 2)}${bt('hack', cd('hack') ? mmss(cd('hack')) : 'Piratage', cd('hack'))}</div></div>`;
  const poses = notre && l.qg == null && ici && g.status === 'live' && g.phase > 0 ? [n.inv.mine && !s.m && ['mine', 'Poser une mine'], n.inv.bouclier && !(s.sh > t) && ['bouclier', 'Poser un bouclier']].filter(Boolean) : ennemi && l.qg == null && g.phase >= 2 && s.a && n.inv.torpille ? [['torpille', 'Lancer une torpille']] : [];
  const html = `<div style="position:relative"><div class="plaque"><b>${h(l.nom)}</b><i>${h(l.nl)}</i></div><button class="fermer gauche" data-mini aria-label="${S.mini ? 'Déplier' : 'Replier'}">${S.mini ? '▴' : '▾'}</button>${S.sel ? '<button class="fermer" data-x aria-label="Fermer">×</button>' : ''}</div>${S.mini ? '' : `<div class="etat">${p ? `${emb(p)} ${h(p.name)} ${l.qg == null ? niv(s.l, p.color) : ''}` : 'Secteur neutre'}${s.m ? ' · <b>miné par vous</b>' : ''}${notre && s.sh > t ? ` · bouclier ${mmss(s.sh - t)}` : ''}</div>${why ? `<p style="margin:0 2px 10px">${why}</p>` : M}${g.sandbox && !ici ? '<button class="btn court" style="width:100%" data-aller>S’y rendre (répétition)</button>' : ''}<div class="pile" style="gap:8px;margin-top:8px">${poses.map(([k, x]) => `<button class="btn court ${k === 'torpille' ? 'rouge' : ''}" data-pose="${k}">${x}</button>`).join('')}<button class="quitter" style="padding:4px" data-lire>${vu ? 'Lire ou écouter les fiches de visite' : 'Fiches de visite : à débloquer sur place'}</button></div>`}`;
  if (ecrisSi(f, html)) f.onclick = async e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if ('mini' in b.dataset) { S.mini = !S.mini; return fiche(); } if ('x' in b.dataset) { S.sel = null; return fiche(); } if ('aller' in b.dataset) { poserBac(l.lat, l.lng); fiche(); return synchro(true); } if ('lire' in b.dataset) { return vu ? lireFiche(id) : toast('Allez sur place pour débloquer cette fiche.'); }
    if (b.dataset.pose) { const nom = OBJETS.find(o => o[0] === b.dataset.pose)[1]; const r = await act('use', { item: b.dataset.pose, sector: id }); if (r.ok) { toast(nom + (b.dataset.pose === 'torpille' ? ' lancée.' : ' en place.'), 'bonus'); son(b.dataset.pose === 'torpille' ? 'boom' : 'ok'); } return; }
    if (b.dataset.m && !S.occupe) { S.occupe = true; try { await mission(id, b.dataset.m); } finally { S.occupe = false; couper(); } }
  };
}
const EFFET = { capture: 'Secteur capturé !', renfort: 'Secteur renforcé.', ebranle: 'Garnison ébranlée, continuez !', vol: 'Secteur volé !', max: 'Déjà au maximum.', bouclier: 'Bloqué par un bouclier.' };
const conclure = r => { if (r?.ok) { toast(EFFET[r.effect] || 'Mission réussie.', 'bonus'); son('gagne'); vibre([60, 40, 120]); } };
async function mission(id, kind) {
  const l = L[id], m = await act('mission_start', { sector: id, kind }); if (m.boom) { son('boom'); vibre([400, 100, 400]); return; } if (m.error) return;
  if (kind === 'hack') { const w = await pirater(m.jeu, m.diff, l.nom); const r = await act('mission_finish', { id: m.id, win: w }); if (w) conclure(r); return; }
  if (kind === 'music') { const r = await blindtest({ ref: m.ref, titre: 'Blind test', paliers: [5, 9, 14, 20, 30], aide: 'Il faut le titre et l’artiste. Cinq essais, et un peu plus de musique à chaque erreur.', repondre: x => act('mission_finish', { id: m.id, ...x }) }); if (r) r.ok ? conclure(r) : son('non'); return; }
  if (kind === 'quiz') return questions(m, l);
  const envoyer = x => act('mission_finish', { id: m.id, ...x });
  if (kind === 'photo') return conclure(await preuve({ titre: l.court, txt: l.photos[m.n], media: 'photo', note: 'Le maître du jeu jugera la photo. Refusée, elle vous coûte un niveau.', envoyer }));
  if (kind === 'defi') { const r = await preuve({ titre: m.media === 'video' ? 'Défi vidéo' : 'Défi photo', txt: m.txt, media: m.media, note: 'Le maître du jeu jugera : +25 points en plus de la capture, et 30 de mieux s’il a un coup de cœur.', envoyer, autre: true }); if (r === 'autre') return mission(id, 'defi'); conclure(r); }
}
// Deux questions d'affilée, 30 secondes chacune, une seule erreur et c'est perdu
function questions(m, l) {
  return new Promise(fin => {
    const p = plein(`<div class="haute"><h2>${h(l.court)}</h2><b class="chiffre" style="font-size:24px" data-s></b></div><div class="chrono" style="background:var(--trait)"><i></i></div><div data-z class="pile"></div>`), z = $('[data-z]', p), rep = []; let i = 0, t0 = 0, clos = false;
    const montrer = () => { t0 = Date.now(); z.innerHTML = `<p class="petit" style="margin:0">Question ${i + 1} sur 2</p><h3 style="font-size:24px">${h(m.qs[i].q)}</h3><div class="choix">${m.qs[i].c.map((c, k) => `<button data-i="${k}">${h(c)}</button>`).join('')}</div>`; };
    const suivant = k => { rep.push(k); if (++i < 2) return montrer(); finir(); };
    const finir = async () => {
      if (clos) return; clos = true; const r = await act('mission_finish', { id: m.id, answers: rep }); if (r.error) { p.remove(); return fin(); }
      if (r.ok) { p.remove(); conclure(r); return fin(); }
      son('non'); $('.chrono', p).remove(); $('[data-s]', p).textContent = ''; z.innerHTML = `<h2 style="color:var(--alerte)">Perdu</h2>${m.qs.map((q, k) => `<p>${h(q.q)}<br><b>${h(r.right[k])}</b></p>`).join('')}<p class="petit">Tout était dans les fiches de visite.</p><button class="btn" data-ok>Continuer</button>`; $('[data-ok]', z).onclick = () => { p.remove(); fin(); };
    };
    z.onclick = e => { const b = e.target.closest('[data-i]'); if (b && !clos) { son('tic'); suivant(+b.dataset.i); } };
    const tic = setInterval(() => { if (clos || !p.isConnected) return clearInterval(tic); const r = 30 - (Date.now() - t0) / 1000; $('.chrono i', p).style.width = Math.max(0, r / 30 * 100) + '%'; $('[data-s]', p).textContent = Math.max(0, Math.ceil(r)); if (r <= 0) { son('non'); suivant(9); } }, 100); montrer();
  });
}
// Photo ou vidéo à envoyer. Renvoie le résultat du serveur, 'autre', ou null si l'on ferme.
function preuve({ titre, txt, media, note, envoyer, autre }) {
  return new Promise(fin => {
    const p = plein(`<div class="haute"><h2>${h(titre)}</h2><button class="quitter" data-q>Fermer</button></div><p class="epreuve">${h(txt)}</p><p class="petit">${h(note)}</p><button class="btn" data-go>${media === 'video' ? 'Filmer (15 secondes)' : 'Prendre la photo'}</button>${autre ? '<button class="btn clair" data-autre>Tirer un autre défi</button>' : ''}<div data-ap></div>`);
    const sortir = r => { p.remove(); fin(r); }; $('[data-q]', p).onclick = () => sortir(null);
    const go = async x => { const b = $('[data-go]', p); b.disabled = true; b.textContent = 'Envoi…'; const r = await envoyer(x); if (r.ok) return sortir(r); b.disabled = false; b.textContent = 'Réessayer'; if (/expirée|Plus de/.test(r.error)) sortir(null); };
    $('[data-go]', p).onclick = async () => {
      if (media === 'video') { const v = await filmer(txt); if (v) go(v); return; }
      const d = await prendrePhoto(); if (!d) return; const a = $('[data-ap]', p); a.innerHTML = `<img src="${d}" alt="Votre photo" style="width:100%;max-height:48vh;object-fit:contain;border-radius:10px;background:var(--encre)"><button class="btn vert" style="margin-top:10px">Envoyer cette photo</button>`; $('[data-go]', p).textContent = 'Reprendre la photo'; $('.btn', a).onclick = () => go({ media: 'photo', data: d });
    };
    const au = $('[data-autre]', p); if (au) au.onclick = () => sortir('autre');
  });
}

// ── Fiches de visite, à lire ou à écouter ──────────────────────────
export function lireFiche(id) {
  const l = L[id], ic = IC.audio.replace('class="ic"', 'width="22" height="22"'), n = l.plus.length + 1;
  const p = plein(`<div class="haute"><button class="btn court" data-son="tout">${ic}<span>Tout écouter</span></button><button class="quitter" data-q>Fermer</button></div><div class="plaque"><b>${h(l.nom)}</b><i>${h(l.nl)}</i></div><h1>${h(l.titre)}</h1><div>${l.texte.map(x => `<p>${h(x)}</p>`).join('')}</div><div class="encart"><h3>L’anecdote</h3><p>${h(l.anecdote)}</p></div>${l.musique ? `<div class="encart"><h3>Côté musique</h3><p>${h(l.musique)}</p></div>` : ''}<div class="encart"><h3>À repérer sur place</h3><p>${h(l.reperer)}</p></div><h2 style="margin-top:10px">Pour aller plus loin</h2>${l.plus.map((x, i) => `<details class="sous"><summary>${h(x.t)}</summary><button class="btn clair court" data-son="${i + 1}">${ic}<span>Écouter</span></button>${x.x.map(y => `<p>${h(y)}</p>`).join('')}</details>`).join('')}`, 'lecture');
  $('.dedans', p).style.margin = '0 auto'; const a = new Audio(); a.preload = 'none'; let file = [], bouton = null;
  const texte = k => k ? [l.plus[k - 1].t, ...l.plus[k - 1].x] : [l.titre, ...l.texte, l.anecdote, l.musique, l.reperer].filter(Boolean);
  const nom = b => b.dataset.son === 'tout' ? 'Tout écouter' : 'Écouter';
  const arret = () => { a.pause(); file = []; window.speechSynthesis?.cancel(); if (bouton) $('span', bouton).textContent = nom(bouton); bouton = null; };
  const secours = k => { const sy = window.speechSynthesis; if (!sy) { toast('Le son ne se charge pas. Vérifiez le réseau.', 'err'); return arret(); } sy.cancel(); const t = texte(k); t.forEach((x, i) => { const u = new SpeechSynthesisUtterance(x); u.lang = 'fr-FR'; const v = sy.getVoices().find(v => /^fr/.test(v.lang)); if (v) u.voice = v; if (i === t.length - 1) u.onend = () => bouton && suite(); sy.speak(u); }); };
  const suite = () => { if (!file.length) return arret(); const k = file.shift(); a.src = `/audio/${id}-${k}.mp3`; a.play().catch(e => { if (e.name !== 'AbortError' && bouton) secours(k); }); };
  a.onended = suite;
  p.addEventListener('click', e => { const b = e.target.closest('[data-son]'); if (!b) return; const meme = b === bouton; arret(); if (meme) return; bouton = b; $('span', b).textContent = 'Arrêter'; file = b.dataset.son === 'tout' ? Array.from({ length: n }, (_, i) => i) : [+b.dataset.son]; suite(); });
  $('[data-q]', p).onclick = () => { arret(); a.removeAttribute('src'); p.remove(); };
}

// ── Autres onglets ─────────────────────────────────────────────────
const zone = k => $(`[data-vue="${k}"] .dedans`, app);
function vues() {
  if (!S.d || !carte) return; const n = nous(), g = S.d.game, t = maintenant();
  const pm = $('[data-o="msgs"]', app), nl = nonLus(); $('.pastille', pm)?.remove(); if (nl) pm.append(el(`<span class="pastille">${nl}</span>`));
  if (S.tab === 'msgs') messages();
  const nb = S.ev.filter(e => e.id > S.lus && ['mj', 'phase', 'defi', 'alerte'].includes(e.k)).length, rb = $('[data-o="radio"]', app); $('.pastille', rb)?.remove(); if (nb && S.tab !== 'radio') rb.append(el(`<span class="pastille">${nb}</span>`));
  if (S.tab === 'visite') {
    const v = S.d.visited, fin = g.status === 'ended', o = [...LIEUX].map(l => ({ l, m: S.pos ? dist(S.pos.lat, S.pos.lng, l.lat, l.lng) : null, vu: fin || v.includes(l.id) })).sort((a, b) => (a.m ?? 0) - (b.m ?? 0));
    if (ecrisSi(zone('visite'), `<h1>Carnet de visite</h1><p style="margin-top:6px">${v.length} lieu${v.length > 1 ? 'x' : ''} sur ${LIEUX.length}. Arrivez sur place pour débloquer quatre fiches par lieu, à lire ou à écouter : +5 points, et toutes les réponses aux questions.</p>${o.map(({ l, m, vu }) => `<button class="ligne" style="width:100%;text-align:left" data-f="${l.id}"><span class="g"><h3 style="${vu ? '' : 'color:var(--gris)'}">${h(l.nom)}</h3><span class="petit">${vu ? h(l.titre) : 'À découvrir'}</span></span><span class="chiffre" style="font-size:18px;color:var(--gris)">${m == null ? '' : metres(m)}</span></button>`).join('')}`)) zone('visite').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; const vu = S.d.visited.includes(b.dataset.f) || S.d.game.status === 'ended'; if (vu) lireFiche(b.dataset.f); else { onglet('carte'); S.sel = b.dataset.f; fiche(); carte.aller(L[S.sel].lat, L[S.sel].lng); } };
  }
  if (S.tab === 'sac') {
    const ob = n.obj, tenu = (ob.s || []).filter(s => S.d.sectors[s].t === n.id).length, live = g.status === 'live' && g.phase < 4;
    if (ecrisSi(zone('sac'), `<div class="carte" style="background:var(--email);color:#fff;border-color:var(--email)"><h3>Objectif secret : ${h(ob.nom)}</h3><p style="margin:6px 0 0">${h(ob.txt)} <b>Pour l’instant : ${tenu} sur 3.</b> Récompense : 200 points.</p></div><h2>Marché noir</h2><p class="petit" style="margin:4px 0 0">Vous avez <b class="chiffre" style="font-size:17px">${n.credits}</b> crédits.</p>${OBJETS.map(([k, x, c, d]) => { const q = n.inv[k] || 0, dir = ['sonar', 'brouilleur', 'malediction'].includes(k); return `<div class="objet">${IC[k]}<div class="g"><h3>${x}${q ? ` <span style="color:var(--email)">× ${q}</span>` : ''}</h3><p>${d}</p></div><div class="act"><button class="btn clair" data-achat="${k}" ${!live || n.credits < c || q >= 3 ? 'disabled' : ''}>${c} cr.</button>${dir ? `<button class="btn" data-util="${k}" ${!q || !live || S.d.me.ko > t ? 'disabled' : ''}>Utiliser</button>` : ''}</div></div>`; }).join('')}<p class="petit" style="margin-top:12px">Mine, bouclier et torpille s’utilisent depuis la fiche d’un secteur, le fumigène pendant un duel.</p>`)) zone('sac').onclick = async e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.achat) { b.disabled = true; const r = await act('buy', { item: b.dataset.achat }); if (r.ok) son('ok'); zone('sac').dataset.k = ''; }
      if (b.dataset.util === 'malediction') return maudire();
      if (b.dataset.util) { const r = await act('use', { item: b.dataset.util }); if (r.ok) { son('ok'); if (b.dataset.util === 'sonar') { onglet('carte'); carte.tout(260); } toast(b.dataset.util === 'sonar' ? 'Sonar lancé : regardez la carte.' : 'Brouilleur actif pendant 12 minutes.', 'bonus'); } }
    };
  }
  if (S.tab === 'radio') {
    S.lus = S.since;
    if (ecrisSi(zone('radio'), `${g.status === 'ended' ? '<button class="btn" data-bilan style="margin-bottom:14px">Voir le bilan</button>' : ''}<h2>Classement</h2>${[...S.d.teams].sort((a, b) => (b.score ?? 0) - (a.score ?? 0)).map(x => `<div class="ligne"><span style="font-size:28px">${emb(x)}</span><span class="g"><h3>${h(x.name)}${x.bounty ? ' <span class="err">prime !</span>' : ''}</h3><span class="petit">${x.n} secteur${x.n > 1 ? 's' : ''}${x.ko > t ? ', K.-O.' : ''}</span></span><span class="chiffre" style="font-size:26px">${x.score ?? 'masqué'}</span></div>`).join('')}<h2 style="margin-top:22px">Sur les ondes</h2><ul class="journal">${[...S.ev].reverse().map(e => `<li class="${e.k}"><time>${hhmm(e.at)}</time><span>${h(e.m)}</span></li>`).join('') || '<li>Rien pour l’instant.</li>'}</ul>`)) zone('radio').onclick = e => { if (e.target.closest('[data-bilan]')) ouvrirBilan(); };
  }
}
async function maudire() {
  const p = plein(`<h2>Maudire qui ?</h2><p>Le jeu leur tire un gage au sort. Ils ne pourront plus lancer de mission avant de l’avoir filmé, ou pendant 10 minutes.</p><div class="choix">${S.d.teams.filter(x => x.id !== S.d.me.team).map(x => `<button data-t="${x.id}">${emb(x)} ${h(x.name)}</button>`).join('')}</div><button class="btn clair" data-q>Annuler</button>`);
  p.onclick = async e => { if (e.target.closest('[data-q]')) return p.remove(); const b = e.target.closest('[data-t]'); if (!b) return; p.remove(); const r = await act('use', { item: 'malediction', team: +b.dataset.t }); if (r.ok) { son('gagne'); toast('Le sort est jeté.', 'bonus'); } };
}
function ouvrirBilan() { const p = plein('<div data-b></div>'); $('.dedans', p).style.cssText = 'margin:0 auto;max-width:720px'; bilan($('[data-b]', p), token, { quitter: () => p.remove(), lireFiche }); }

// ── Messages : les autres équipes, tout le monde, le maître du jeu, et Fernand ──
let bulles = null, lum = {}; try { lum = JSON.parse(lire('lum')) || {}; } catch { }
const filDe = m => m.mj || m.de == null ? 'mj' : m.vers == null ? 'tous' : 'e' + (m.de === S.d.me.team ? m.vers : m.de);
const nonLus = f => (S.d.msgs || []).filter(m => m.de !== S.d.me.team && (!f || filDe(m) === f) && m.id > (lum[filDe(m)] || 0)).length;
const marquer = f => { const m = Math.max(0, ...S.d.msgs.filter(m => filDe(m) === f).map(m => m.id)); if (m > (lum[f] || 0)) { lum[f] = m; ecrire('lum', JSON.stringify(lum)); } };
const GENRE = { don: c => `Versement de ${c} crédits`, offre: c => `Offre : ${c} crédits`, demande: c => `Demande : ${c} crédits`, treve: () => 'Proposition de trêve, 15 minutes' };
const FERNAND = 'Tiens, des touristes. Fermez la porte, y a du courant d’air. Qu’est-ce que je vous sers, à part des renseignements ?';
function messages() {
  const z = zone('msgs'), n = nous();
  if (!S.fil) {
    const F = [...S.d.teams.filter(x => x.id !== n.id).map(x => ['e' + x.id, x.name, emb(x), 'Négocier, menacer, pactiser']), ['tous', 'Tout le monde', IC.radio, 'Pour provoquer en public'], ['fernand', 'Fernand', IC.indic, 'Cafetier et informateur'], ['mj', 'Maître du jeu', IC.eclair, 'Un litige, un GPS qui boude']];
    if (ecrisSi(z, `<h1>Messages</h1>${F.map(([k, t, i, s]) => { const der = S.d.msgs.filter(m => filDe(m) === k).at(-1), nl = nonLus(k); return `<button class="ligne fil" data-fil="${k}"><span class="rond">${i}</span><span class="g"><h3>${h(t)}</h3><span class="petit">${der ? h((der.g !== 'msg' ? GENRE[der.g](der.c) + '. ' : '') + der.x).slice(0, 60) : s}</span></span>${nl ? `<span class="nb">${nl}</span>` : ''}</button>`; }).join('')}`)) z.onclick = e => { const b = e.target.closest('[data-fil]'); if (b) { S.fil = b.dataset.fil; z.dataset.k = ''; ouvrirFil(); } };
    return;
  }
  if (S.fil !== 'fernand') { marquer(S.fil); dessinerFil(); }
}
function ouvrirFil() {
  const z = zone('msgs'), f = S.fil, adv = f[0] === 'e' && eq(+f.slice(1)), T = adv ? adv.name : { tous: 'Tout le monde', mj: 'Maître du jeu', fernand: 'Fernand' }[f]; z.onclick = null;
  z.innerHTML = `<div class="haute"><h1>${adv ? emb(adv) + ' ' : ''}${h(T)}</h1><button class="quitter" data-retour>Retour</button></div>${f === 'fernand' ? '<p style="margin-top:6px">Il tient un café près de Sainte-Catherine et il entend tout : les mines, les objectifs secrets, les alliances. Encore faut-il le mériter.</p>' : ''}<div class="bulles" style="margin-top:12px"></div><div class="saisie">${adv ? '<div class="puces mini"><button data-g="don">Verser</button><button data-g="offre">Proposer un marché</button><button data-g="demande">Réclamer</button><button data-g="treve">Trêve</button></div>' : ''}<form><input class="champ" maxlength="${f === 'fernand' ? 240 : 300}" placeholder="${f === 'fernand' ? 'Parlez-lui…' : 'Votre message…'}" autocomplete="off" enterkeyhint="send"><button class="btn court" style="min-width:92px">Envoyer</button></form></div>`;
  $('[data-retour]', z).onclick = () => { S.fil = null; z.dataset.k = ''; messages(); };
  const vers = f === 'mj' ? { mj: true } : adv ? { vers: adv.id } : {}, F = $('form', z), I = $('input', F), B = $('button', F);
  if (adv) $('.puces', z).onclick = e => { const g = e.target.closest('[data-g]')?.dataset.g; if (g) marche(adv, g); };
  F.onsubmit = async e => {
    e.preventDefault(); const m = I.value.trim(); if (!m || B.disabled) return; I.value = ''; B.disabled = true;
    if (f === 'fernand') { bulles.push({ w: 'me', m }, { w: 'bot', m: '…' }); dessinerFil(); let r; try { r = await informateur(token, m); } catch { r = { error: 'Pas de réseau.' }; } bulles.pop(); bulles.push({ w: 'bot', m: r.reply || r.error }); if (S.fil === f) dessinerFil(); }
    else { const r = await act('msg', { ...vers, txt: m }); if (r.error) I.value = m; }
    B.disabled = false;
  };
  if (f === 'fernand') { if (!bulles) { bulles = [{ w: 'bot', m: FERNAND }]; rpc('sk_act', { p_token: token, p_action: 'chat_log' }).then(r => { if (r.log?.length) { bulles = r.log; if (S.fil === f) dessinerFil(); } }).catch(() => { }); } }
  dessinerFil(); if (f !== 'fernand') marquer(f);
}
function dessinerFil() {
  const z = zone('msgs'), b = $('.bulles', z), u = S.d.me.team; if (!b) return;
  const html = S.fil === 'fernand' ? bulles.map(x => `<div class="bulle ${x.w === 'me' ? 'me' : ''}">${h(x.m)}</div>`).join('') : S.d.msgs.filter(m => filDe(m) === S.fil).map(m => { const a = m.de === u, E = { ok: a ? 'Acceptée' : 'Conclu', non: a ? 'Refusée' : 'Refusé', attente: a ? 'En attente de réponse' : '' }[m.e]; return `<div class="bulle ${a ? 'me' : ''} ${m.g !== 'msg' ? 'marche' : ''}"><small>${h(m.a)}${S.fil === 'tous' && !a && m.de ? ', ' + h(eq(m.de).name) : ''}, ${hhmm(m.at)}</small>${m.g !== 'msg' ? `<b>${GENRE[m.g](m.c)}</b>` : ''}${h(m.x)}${m.g !== 'don' && E ? `<em>${E}</em>` : ''}${m.e === 'attente' && !a ? `<div class="rang"><button class="btn vert court" data-deal="${m.id}" data-ok="1">${m.g === 'demande' ? 'Payer' : 'Accepter'}</button><button class="btn clair court" data-deal="${m.id}">Refuser</button></div>` : ''}</div>`; }).join('') || '<p class="petit">Rien pour l’instant. À vous d’ouvrir le bal.</p>';
  if (ecrisSi(b, html)) { b.onclick = async e => { const x = e.target.closest('[data-deal]'); if (!x || x.disabled) return; x.disabled = true; const r = await act('deal', { id: +x.dataset.deal, ok: !!x.dataset.ok }); if (r.ok && x.dataset.ok) son('gagne'); x.disabled = false; }; z.parentElement.scrollTop = 1e6; }
}
function marche(adv, g) {
  const nom = adv.name.replace(/^Les /, 'les '), X = { don: ['Verser des crédits', `Ils partent tout de suite chez ${nom}, sans garantie.`, 'Un mot avec ? (facultatif)', 'Verser'], offre: ['Proposer un marché', 'Vous ne payez que s’ils acceptent.', 'En échange de quoi ?', 'Proposer'], demande: ['Réclamer des crédits', 'Ils paient, ou ils refusent.', 'Pour quelle raison ?', 'Réclamer'], treve: ['Proposer une trêve', 'S’ils acceptent, aucun duel entre vous pendant 15 minutes.', 'Un mot avec ? (facultatif)', 'Proposer'] }[g]; let c = 20;
  const p = plein(`<h2>${X[0]}</h2><p>${h(X[1])}</p>${g === 'treve' ? '' : `<div class="puces" data-c>${[10, 20, 40, 60, 100].map(x => `<button data-n="${x}" aria-pressed="${x === c}">${x}</button>`).join('')}</div><p class="petit">Vous avez ${nous().credits} crédits.</p>`}<input class="champ" maxlength="200" placeholder="${X[2]}"><button class="btn">${X[3]}</button><button class="btn clair" data-q>Annuler</button>`);
  $('[data-q]', p).onclick = () => p.remove(); const C = $('[data-c]', p); if (C) C.onclick = e => { const b = e.target.closest('[data-n]'); if (b) { c = +b.dataset.n; $$('[data-n]', C).forEach(x => x.setAttribute('aria-pressed', x === b)); } };
  $('.btn', p).onclick = async () => { const r = await act('msg', { vers: adv.id, genre: g, credits: g === 'treve' ? 0 : c, txt: $('input', p).value.trim() }); if (r.ok) { p.remove(); son('ok'); } };
}

// Le badge « Powered by Netlify » (offre gratuite) flotte en bas à droite : on lui laisse sa place au lieu de cacher les onglets.
setInterval(() => { const b = document.getElementById('nl-badge-frame'), r = b?.getBoundingClientRect(); document.documentElement.style.setProperty('--badge', r && r.height > 20 && r.width > 60 && getComputedStyle(b).visibility !== 'hidden' ? '56px' : '0px'); }, 1200);
window.SEKTOR = S; // utile pour les tests
demarrer();
