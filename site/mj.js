// Console du maître du jeu.
import { rpc, h, $, $$, el, emb, niv, IC, OBJETS, PHASES, LIEUX, L, mmss, hhmm, metres, son, activerSon, vibre, toast, plein, confirmer, ecrire } from './commun.js';
import { ECLAIRS, SONO } from './extras.js';
import { creerCarte } from './plan.js';
import { ecranDuel, ARMES } from './jeux.js';
import { bilan, rendu } from './bilan.js';
import { lireFiche } from './app.js';
import { jouer, couper } from './capture.js';
import qrcode from './lib/qrcode.mjs';

const ONG = [['carte', 'Carte', IC.carte], ['equipes', 'Équipes', IC.equipes], ['pouvoirs', 'Pouvoirs', IC.eclair], ['photos', 'À juger', IC.photo], ['msgs', 'Messages', IC.msgs], ['journal', 'Journal', IC.journal]];
const REC = [['60 crédits', { credits: 60 }], ['120 crédits', { credits: 120 }], ['Torpille', { item: 'torpille' }], ['Mine', { item: 'mine' }], ['Sonar et 30 crédits', { item: 'sonar', credits: 30 }], ['Trousse et 40 crédits', { item: 'trousse', credits: 40 }], ['80 points', { points: 80 }]];
let lum = 0, token, d, dec = 0, ev = [], since = 0, premier = true, carte, duel, tab = 'carte', app = $('#app'), enCours = false, hors = 0, pos = null, cache = {};
const GUIDE = `<h3>La veille</h3><ul><li>Pour essayer seul : Pouvoirs, Réglages, « Mode répétition », puis « Ajouter des robots » une fois votre joueur inscrit (ouvrez son lien dans un autre onglet ou sur un autre téléphone). On se déplace en touchant la carte, et les robots acceptent les duels. Coupez ensuite le mode répétition, puis « Remettre à zéro ».</li><li>Créez un groupe de discussion avec tout le monde : certains défis s’y jouent.</li><li>Vérifiez le trafic de la STIB, la météo et les batteries.</li></ul>
<h3>Le jour J, vers 13 h 40</h3><ul><li>Rendez-vous sur la Grand-Place. Chaque équipe scanne son QR code (onglet Équipes) dans Safari ou Chrome, et autorise la localisation précise.</li><li>Quand les six joueurs sont « connectés », lancez la partie, idéalement à 14 h : l’assaut final tombera avec la nuit.</li></ul>
<h3>Pendant la partie</h3><ul><li>Placez-vous vers le Mont des Arts ou la Monnaie, au centre, et bougez.</li><li>Jugez les photos et vidéos au fil de l’eau. Un coup de cœur vaut 30 points.</li><li>Un temps mort ? Un défi éclair, un blind test, ou la Praline d’or lâchée entre deux équipes : succès garanti. Une malédiction aussi, sans raison, pour le plaisir.</li><li>Tous les messages entre équipes passent sous vos yeux dans l’onglet Messages. Usez-en, abusez-en.</li><li>Un duel « face à face » en désaccord ? L’écran vous demande de désigner le vainqueur.</li><li>Une équipe s’envole ? Mettez une prime sur sa tête. Une équipe décroche ? Offrez-lui un objet ou une caisse toute proche.</li><li>Un GPS débloque ? Touchez le secteur sur la carte pour l’attribuer à la main. Deux équipes se voient mais pas leurs téléphones ? « Ordonner un duel ».</li></ul>
<h3>La fin</h3><ul><li>Pendant la Tempête, allez au Mont des Arts et rappelez le rendez-vous par une annonce.</li><li>Lancez l’assaut quand les trois équipes sont devant vous, puis « Terminer » pour révéler les scores et le bilan.</li><li>Regardez le film de la partie et l’album ensemble au chaud. Tout reste en ligne jusqu’à la remise à zéro.</li></ul>`;
const now = () => Date.now() / 1000 + dec, eq = i => d.teams.find(t => t.id === i), lien = c => `${location.origin}/#e=${c}`;
const gm = async (a, p = {}) => { let r; try { r = await rpc('sk_gm', { p_token: token, p_action: a, p }); } catch { toast('Réseau capricieux, réessayez.', 'err'); return { error: 1 }; } if (r.error) { toast(r.error, 'err'); son('non'); } else son('tic'); sync(true); return r; };

export async function consoleMJ(tk) {
  token = tk; app.className = 'gm';
  app.innerHTML = `<header class="haut"></header><div class="corps"><div id="carte"></div><div class="bandeau"></div><div class="outils"><button data-tout aria-label="Voir toute la carte">${IC.cible}</button><button data-3d>3D</button></div>${ONG.slice(1).map(([k]) => `<section class="vue" data-vue="${k}" hidden><div class="dedans ${k === 'equipes' ? 'large' : ''}"></div></section>`).join('')}</div><nav class="onglets">${ONG.map(([k, n, i]) => `<button data-o="${k}">${i}${n}</button>`).join('')}</nav>`;
  carte = creerCarte('carte', { surSecteur: secteur, surCarte: largage });
  duel = ecranDuel({ equipe: null, act: () => { }, fumi: () => false, annuler: () => gm('duel_cancel'), arbitrer: (id, team) => gm('arbitre', { id, team }) });
  $('.onglets', app).onclick = e => { const b = e.target.closest('[data-o]'); if (b) { activerSon(); onglet(b.dataset.o); } };
  $('[data-tout]', app).onclick = () => carte.tout(56); $('[data-3d]', app).onclick = () => carte.relief();
  carte.map.once('load', () => carte.tout(56)); $('.haut', app).onclick = entete; zones();
  await sync(); onglet(d?.game.status === 'lobby' ? 'equipes' : 'carte');
  const b = () => setTimeout(() => sync().then(b), ['live', 'defi'].includes(d?.duel?.status) ? 1000 : 2600); b(); setInterval(() => d && haut(), 1000);
  const recu = x => { pos = { lat: x.coords.latitude, lng: x.coords.longitude, acc: x.coords.accuracy, at: Date.now() }; carte.moi(pos.lat, pos.lng); }, o = { enableHighAccuracy: true, maximumAge: 8000 };
  let w = navigator.geolocation?.watchPosition(recu, () => { }, o); setInterval(() => { if (pos && Date.now() - pos.at > 20000) { navigator.geolocation.clearWatch(w); w = navigator.geolocation.watchPosition(recu, () => { }, o); } }, 15000);
}
function onglet(k) { tab = k; $('.corps', app).dataset.tab = k; for (const b of $$('[data-o]', app)) b.setAttribute('aria-current', b.dataset.o === k); for (const v of $$('.vue', app)) v.hidden = v.dataset.vue !== k; vues(); }
const ecrisSi = (n, x) => { if (n && n.dataset.k !== x) { n.dataset.k = x; n.innerHTML = x; return true; } };
const zone = k => $(`[data-vue="${k}"] .dedans`, app);

async function sync(force) { // la version de la base est vérifiée dans app.js
  if (enCours) { if (force) setTimeout(() => sync(), 350); return; } enCours = true;
  try {
    const p = pos && Date.now() - pos.at < 60000 ? pos : null, r = await rpc('sk_sync', { p_token: token, p_since: since, p_lat: p?.lat ?? null, p_lng: p?.lng ?? null, p_acc: p?.acc ?? null });
    if (r.error) { ecrire('token', null); location.reload(); return; }
    hors = 0; if (r.last < since) { ev = []; since = 0; } dec = r.now - Date.now() / 1000;
    for (const e of r.events) if (e.id > since) { ev.push(e); if (!premier && (e.k === 'photo' || e.k === 'alerte' || e.k === 'duel' || e.k === 'phase')) { toast(e.m, e.k); if (e.k !== 'duel') { son('alerte'); vibre(100); } } }
    since = Math.max(since, r.last); ev = ev.slice(-250); premier = false; d = r; peindre();
  } catch (e) { hors++; if (!(e instanceof TypeError) && e.name !== 'AbortError') console.error(e); } finally { enCours = false; }
}
function peindre() {
  haut(); carte.secteurs(d.sectors, d.teams); carte.gens(d.pos, d.teams); carte.caisses(d.drops); vues();
  const e = duel.maj(d.duel, d.teams, dec); if (e) setTimeout(() => duel.maj(d.duel, d.teams, dec), e + 30);
  const nm = tab === 'msgs' ? 0 : d.msgs.filter(m => m.mj && m.de && m.id > lum).length, bm = $('[data-o="msgs"]', app); $('.pastille', bm)?.remove(); if (nm) bm.append(el(`<span class="pastille">${nm}</span>`));
  const b = $('[data-o="photos"]', app); $('.pastille', b)?.remove(); if (d.photos.length) b.append(el(`<span class="pastille">${d.photos.length}</span>`));
}
function haut() {
  const g = d.game, left = g.status === 'live' ? Math.max(0, g.left - (now() - d.now)) : g.left, S = { lobby: 'Salle d’attente', paused: 'En pause', ended: 'Terminée' }[g.status];
  ecrisSi($('.haut', app), `<div class="l1"><div class="nom">Maître du jeu</div>${d.teams.map(t => `<div class="val"><b>${emb(t, false)} ${t.score}</b><span>${t.n} sect.</span></div>`).join('')}</div><div class="l2"><span>${hors > 1 ? 'Hors ligne…' : S || PHASES[g.phase][0]}</span><span class="t">${mmss(left)}</span></div><div class="rang" style="margin-top:8px;gap:7px">${g.status === 'lobby' ? '<button class="btn vert court" data-h="start">Lancer la partie</button>' : g.status === 'live' ? `<button class="btn clair court" data-h="pause">Pause</button><button class="btn clair court" data-h="plus">+5 min</button>${g.phase < 4 ? '<button class="btn clair court" data-h="next">Phase suivante</button>' : '<button class="btn rouge court" data-h="final">Assaut</button><button class="btn clair court" data-h="end">Terminer</button>'}` : g.status === 'paused' ? '<button class="btn vert court" data-h="resume">Reprendre</button>' : '<button class="btn court" data-h="bilan">Voir le bilan</button><button class="btn clair court" data-h="resume">Rouvrir</button>'}</div>`);
}
async function entete(e) {
  const k = e.target.closest('[data-h]')?.dataset.h; if (!k) return; activerSon();
  if (k === 'start') { const n = d.players.length; if (await confirmer('Lancer la partie ?', `${n} joueur${n > 1 ? 's' : ''} connecté${n > 1 ? 's' : ''}. Le déploiement commence tout de suite : ${d.game.plan[0]} minutes pour rejoindre les QG.`, 'Lancer', 'vert')) gm('start'); }
  if (k === 'next' && await confirmer('Passer à la phase suivante ?', `« ${PHASES[d.game.phase + 1][0]} » commence immédiatement pour tout le monde.`, 'Passer')) gm('next');
  if (k === 'end' && await confirmer('Terminer la partie ?', 'Les scores sont figés, tout le monde voit le bilan, et les positions sont effacées.', 'Terminer', 'rouge')) gm('end');
  if (k === 'final' && await confirmer('Lancer l’assaut ?', 'Vérifiez que les trois équipes sont là, téléphone en main. Bataille à trois, une seule fois.', 'À l’assaut', 'rouge')) gm('final');
  if (k === 'plus') gm('time', { n: 5 }); if (k === 'pause') gm('pause'); if (k === 'resume') gm('resume');
  if (k === 'bilan') voirBilan();
}
function voirBilan() { const p = plein('<div data-b></div>'); $('.dedans', p).style.cssText = 'margin:0 auto;max-width:720px'; bilan($('[data-b]', p), token, { quitter: () => p.remove(), lireFiche }); }

function choisir(titre, txt, opts) { return new Promise(r => { const p = plein(`<h2>${h(titre)}</h2>${txt ? `<p>${h(txt)}</p>` : ''}<div class="choix">${opts.map(([n], i) => `<button data-i="${i}">${n}</button>`).join('')}</div><button class="btn clair" data-q>Annuler</button>`); p.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { p.remove(); r(opts[+b.dataset.i][1]); } if (e.target.closest('[data-q]')) { p.remove(); r(undefined); } }; }); }
const lesEq = () => d.teams.map(t => [`${emb(t)} ${h(t.name)}`, t.id]);

async function secteur(id) {
  const l = L[id], s = d.sectors[id], t = s.t && eq(s.t);
  const v = await choisir(l.nom, `${t ? `${t.name}, niveau ${s.l}` : 'Neutre'}${s.m ? `, miné par ${eq(s.m).name}` : ''}${s.sh ? ', sous bouclier' : ''}. À utiliser si un GPS fait des siennes.`, [['Larguer une caisse ici', 'caisse'], ['Lire la fiche de visite', 'fiche'], ...(l.qg == null ? [...lesEq().map(([n, i]) => [`Donner à ${n}`, i]), ['Rendre neutre', 0]] : [])]);
  if (v === undefined) return; if (v === 'caisse') return largage(l.lat, l.lng); if (v === 'fiche') return lireFiche(id); gm('owner', { sector: id, team: v || null, n: 1 });
}
async function largage(lat, lng) { if (d.game.status !== 'live') return; const r = await choisir('Larguer quoi ici ?', 'Toutes les équipes sont prévenues. Une caisse disparaît après 15 minutes.', [['<b>La Praline d’or</b>', 'praline'], ...REC]); if (r === 'praline') return gm('praline', { lat, lng }); if (r) gm('drop', { lat, lng, reward: r, n: 15 }); }

function vues() {
  if (!d) return; const g = d.game;
  if (tab === 'equipes') {
    const lob = g.status === 'lobby';
    ecrisSi(zone('equipes'), d.teams.map(t => { const pl = d.players.filter(p => p.t === t.id); return `<div class="carte"><div style="display:flex;gap:12px;align-items:center"><span style="font-size:38px">${emb(t)}</span><div style="flex:1;min-width:0"><h2>${h(t.name)}</h2><span class="petit">QG : ${h(L[t.hq].nom)}</span></div><button class="btn clair court" data-e="rename" data-t="${t.id}">Renommer</button></div>
      ${lob ? `<div style="display:flex;gap:14px;margin-top:12px;align-items:center"><div class="qr">${qr(lien(t.code))}</div><div class="pile" style="flex:1"><div class="chiffre" style="font-size:30px">${t.code}</div><button class="btn court" data-e="lien" data-t="${t.id}">Partager le lien</button></div></div>` : `<p style="margin:10px 0 4px"><b class="chiffre" style="font-size:22px">${t.score}</b> points, <b class="chiffre" style="font-size:22px">${t.credits}</b> crédits${t.ko ? ', <b class="err">K.-O.</b>' : ''}${t.bounty ? ', <b class="err">prime</b>' : ''}${t.gage ? ', <b class="err">maudits</b>' : ''}</p><p class="petit">Objectif secret : ${h(t.obj.nom)}. Sac : ${Object.entries(t.inv).filter(x => x[1] > 0).map(([k, n]) => `${OBJETS.find(o => o[0] === k)?.[1]} × ${n}`).join(', ') || 'vide'}.</p><div class="puces">${[['points', 20, '+20 pts'], ['points', -20, '−20 pts'], ['credits', 50, '+50 cr.'], ['credits', -50, '−50 cr.']].map(([a, n, x]) => `<button data-e="${a}" data-n="${n}" data-t="${t.id}">${x}</button>`).join('')}<button data-e="${t.ko ? 'heal' : 'ko'}" data-t="${t.id}">${t.ko ? 'Relever' : 'K.-O. 3 min'}</button><button data-e="item" data-t="${t.id}">Offrir un objet</button><button data-e="${t.gage ? 'heal_gage' : 'gage'}" data-t="${t.id}">${t.gage ? 'Lever le sort' : 'Maudire'}</button><button data-e="msg" data-t="${t.id}">Message privé</button></div>`}
      <div style="margin-top:10px">${pl.length ? pl.map(p => `<div class="ligne" style="padding:8px 0"><span class="g">${h(p.n)}${p.bot ? ' (robot)' : ''}</span><span class="petit">${p.seen > 30 ? `vu il y a ${mmss(p.seen)}` : p.age == null ? 'connecté, sans GPS' : p.age > 60 ? 'GPS perdu' : 'connecté'}</span>${lob ? `<button class="quitter" style="padding:4px" data-e="kick" data-id="${p.id}">Retirer</button>` : ''}</div>`).join('') : '<p class="petit" style="margin:0">Personne pour l’instant.</p>'}</div></div>`; }).join('') + (lob ? '' : `<div class="carte"><h3>Codes pour revenir en jeu</h3>${d.teams.map(t => `<p style="margin:6px 0">${emb(t)} <b class="chiffre">${t.code}</b></p>`).join('')}<p class="petit">Même prénom, même code : le joueur retrouve sa place.</p></div>`));
  }
  if (tab === 'pouvoirs') ecrisSi(zone('pouvoirs'), `<h1>Vos pouvoirs</h1><button class="btn clair" style="margin-top:10px" data-p="guide">Mode d’emploi du maître du jeu</button>
    <div class="carte" style="margin-top:12px"><h2>Annonce</h2><textarea class="champ" rows="2" maxlength="300" placeholder="Message à toutes les équipes" style="margin:8px 0"></textarea><button class="btn" data-p="say">Envoyer à tous</button></div>
    ${d.challenge ? `<div class="carte" style="background:var(--or)"><h2>Défi en cours : ${h(d.challenge.title)}</h2><p>${h(d.challenge.txt)}</p><p><b>Qui gagne les ${d.challenge.pts} points ?</b></p><div class="puces">${d.teams.map(t => `<button data-p="gagnant" data-t="${t.id}">${emb(t)} ${h(t.name)}</button>`).join('')}<button data-p="gagnant">Personne</button></div></div>` : ''}
    <div class="carte"><h2>Animer</h2><div class="pile" style="margin-top:10px"><button class="btn" data-p="blind" ${d.blind && !d.blind.done ? 'disabled' : ''}>${d.blind && !d.blind.done ? `Blind test en cours, ${d.blind.n} réponse${d.blind.n > 1 ? 's' : ''}` : 'Lancer un blind test général'}</button><button class="btn" data-p="defi">Lancer un défi éclair</button><button class="btn" data-p="praline">Lâcher la Praline d’or</button><button class="btn" data-p="caisse">Larguer une caisse au hasard</button><button class="btn" data-p="moi" ${pos ? '' : 'disabled'}>Marché noir : une caisse à ma position</button></div></div>
    <div class="carte"><h2>Pimenter</h2><div class="puces" style="margin-top:10px"><button data-p="double">Revenus doublés, 10 min</button><button data-p="reveal">Projecteurs : tous visibles</button><button data-p="bounty">Mettre une prime</button><button data-p="duel">Ordonner un duel</button></div></div>
    <div class="carte"><h2>Sono</h2><p class="petit">Extraits de 30 secondes joués sur votre téléphone. Parfait avec une enceinte.</p><div class="puces">${SONO.map(([r, n]) => `<button data-p="sono" data-r="${r}">${h(n)}</button>`).join('')}<button data-p="stop">Couper</button></div></div>
    <div class="carte"><h2>Réglages</h2><div class="puces" style="margin-top:10px"><button aria-pressed="${g.autopilot}" data-p="auto">Caisses, blind tests et Praline automatiques</button><button aria-pressed="${g.sandbox}" data-p="sandbox">Mode répétition (sans GPS)</button>${g.sandbox ? '<button data-p="bots">Ajouter des robots</button>' : ''}</div>
      <p style="margin:16px 0 6px"><b>Durées en minutes</b>, total ${g.plan.reduce((a, b) => a + b, 0)}</p><form class="rang" data-plan>${g.plan.map((n, i) => `<label class="petit">${['Déploi.', 'Acte I', 'Acte II', 'Acte III', 'Assaut'][i]}<input class="champ" style="padding:8px;text-align:center" type="number" min="1" max="240" value="${n}"></label>`).join('')}</form><button class="btn clair" style="margin-top:8px" data-p="plan">Enregistrer les durées</button>
      <button class="btn clair" style="margin-top:18px" data-p="bilan">Ouvrir le bilan</button><button class="btn rouge" style="margin-top:12px" data-p="reset">Remettre la partie à zéro</button></div>`);
  if (tab === 'photos') { const f = d.photos[0]; if (ecrisSi(zone('photos'), f ? `<h1>À juger (${d.photos.length})</h1><div class="carte jugement" style="margin-top:12px"><p style="margin-bottom:8px">${emb(eq(f.t))} <b>${h(eq(f.t).name)}</b>, ${h(L[f.s].nom)}</p><p>${h(f.defi || L[f.s].photos[f.n])}</p><div data-img data-id="${f.id}"><p class="petit">Chargement…</p></div><div class="rang" style="margin-top:12px"><button class="btn rouge" data-v="no" data-id="${f.id}">Refuser</button><button class="btn" data-v="ok" data-id="${f.id}">Valider</button></div><button class="btn vert" style="margin-top:10px" data-v="love" data-id="${f.id}">Coup de cœur (+30)</button></div>` : '<h1>À juger</h1><p style="margin-top:8px">Rien en attente. Les photos et vidéos des équipes arrivent ici. La capture compte tout de suite : si vous refusez, le secteur perd un niveau et l’équipe des points.</p>') && f) charger(f.id); }
  if (tab === 'msgs') {
    lum = Math.max(lum, ...d.msgs.map(m => m.id)); const nom = i => i == null ? 'vous' : `${emb(eq(i))} ${h(eq(i).name)}`, G = { don: 'verse', offre: 'offre', demande: 'réclame', treve: 'propose une trêve' };
    ecrisSi(zone('msgs'), `<h1>Messages</h1><p style="margin-top:6px">Tout ce que les équipes se disent. Elles ne savent pas que vous lisez… ou alors elles s’en doutent.</p><div class="puces" style="margin-bottom:14px"><button data-r="">Écrire à tous</button>${d.teams.map(t => `<button data-r="${t.id}">${emb(t)} ${h(t.name)}</button>`).join('')}</div>${[...d.msgs].reverse().map(m => `<div class="bulle marche" style="max-width:none;margin-bottom:8px;${m.mj ? 'background:#FFF3CC' : ''}"><small>${hhmm(m.at)}, ${h(m.a)}</small><div>${nom(m.de)} → ${m.mj ? '<b>vous</b>' : m.vers == null ? 'tous' : nom(m.vers)}</div>${m.g !== 'msg' ? `<b>${G[m.g]}${m.c ? ` ${m.c} crédits` : ''}${m.g !== 'don' ? { ok: ', accepté', non: ', refusé', attente: ', en attente' }[m.e] || '' : ''}</b>` : ''}${h(m.x)}${m.mj ? `<div class="puces"><button data-r="${m.de}">Répondre</button></div>` : ''}</div>`).join('') || '<p>Rien pour l’instant.</p>'}`);
  }
  if (tab === 'journal') ecrisSi(zone('journal'), `<h1>Journal</h1><ul class="journal">${[...ev].reverse().map(e => `<li class="${e.k}"><time>${hhmm(e.at)}</time><span>${h(e.m)}</span></li>`).join('') || '<li>Rien pour l’instant.</li>'}</ul>`);
}
async function charger(id) { try { const f = cache[id] ||= await rpc('sk_photo', { p_token: token, p_id: id }); const z = $(`[data-img][data-id="${id}"]`, app); if (z) { z.innerHTML = rendu(f); const m = z.firstElementChild; m.style.aspectRatio = 'auto'; m.style.objectFit = 'contain'; m.style.maxHeight = '56vh'; } } catch { const z = $(`[data-img][data-id="${id}"]`, app); if (z) z.innerHTML = '<p class="err">Chargement impossible.</p>'; } }
function qr(t) { const q = qrcode(0, 'M'); q.addData(t); q.make(); const n = q.getModuleCount(); let p = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) p += `M${x} ${y}h1v1h-1z`; return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="QR code"><path d="${p}" fill="#0A1230"/></svg>`; }
function saisir(titre, val, max, bouton) { return new Promise(r => { const p = plein(`<h2>${h(titre)}</h2><input class="champ" maxlength="${max}" value="${h(val)}"><button class="btn">${bouton}</button><button class="btn clair" data-q>Annuler</button>`); $('input', p).focus(); $('[data-q]', p).onclick = () => { p.remove(); r(null); }; $('.btn', p).onclick = () => { const v = $('input', p).value.trim(); p.remove(); r(v || null); }; }); }

function zones() {
  zone('equipes').onclick = async e => {
    const b = e.target.closest('[data-e]'); if (!b) return; const a = b.dataset.e, t = +b.dataset.t || undefined, x = t && eq(t);
    if (a === 'lien') { const u = lien(x.code), m = `Tu joues avec ${x.name.replace(/^Les /, 'les ')} ! Ouvre ce lien sur ton téléphone :`; if (navigator.share) navigator.share({ title: 'SEKTOR', text: m, url: u }).catch(() => { }); else { await navigator.clipboard?.writeText(u).catch(() => { }); toast('Lien copié.', 'bonus'); } }
    if (a === 'rename') { const n = await saisir('Nom de l’équipe', x.name, 24, 'Renommer'); if (n) gm('rename', { team: t, name: n }); }
    if (a === 'points' || a === 'credits') gm(a, { team: t, n: +b.dataset.n }); if (a === 'ko') gm('ko', { team: t, n: 3 }); if (['heal', 'gage', 'heal_gage'].includes(a)) gm(a, { team: t });
    if (a === 'item') { const k = await choisir(`Offrir à ${x.name.replace(/^Les /, 'les ')}`, '', OBJETS.map(o => [o[1], o[0]])); if (k) gm('item', { team: t, item: k }); }
    if (a === 'msg') { const m = await saisir('Message privé', '', 200, 'Envoyer'); if (m) gm('say', { team: t, msg: m }); }
    if (a === 'kick' && await confirmer('Retirer ce joueur ?', 'Il pourra revenir avec le code de son équipe.', 'Retirer', 'rouge')) gm('kick', { id: +b.dataset.id });
  };
  zone('msgs').onclick = async e => { const b = e.target.closest('[data-r]'); if (!b) return; const t = +b.dataset.r || null, m = await saisir(t ? `Écrire à ${eq(t).name.replace(/^Les /, 'les ')}` : 'Écrire à tous', '', 300, 'Envoyer'); if (m) gm('say', { team: t, msg: m }); };
  zone('photos').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { b.disabled = true; gm('photo', { id: +b.dataset.id, v: b.dataset.v }); } };
  zone('pouvoirs').onclick = async e => {
    const b = e.target.closest('[data-p]'); if (!b || b.disabled) return; const a = b.dataset.p, z = zone('pouvoirs');
    if (a === 'guide') { const p = plein(`<div class="haute"><h1>Mode d’emploi</h1><button class="quitter" data-q>Fermer</button></div><div class="regles">${GUIDE}</div>`); $('.dedans', p).style.margin = '0 auto'; $('[data-q]', p).onclick = () => p.remove(); }
    if (a === 'say') { const x = $('textarea', z), m = x.value.trim(); if (m && !(await gm('say', { msg: m })).error) { x.value = ''; toast('Annonce envoyée.', 'bonus'); } }
    if (a === 'gagnant') gm('challenge_end', { team: +b.dataset.t || null }); if (a === 'blind') gm('blind');
    if (a === 'defi') { const x = await choisir('Défi éclair', 'Un chrono s’affiche chez toutes les équipes. Vous désignez le vainqueur ici.', ECLAIRS.map(x => [`<b>${h(x[0])}</b> (+${x[2]}, ${x[3]} min)<br><span class="petit">${h(x[1])}</span>`, x])); if (x) gm('challenge', { title: x[0], txt: x[1], pts: x[2], n: x[3] }); }
    if (a === 'caisse') { const c = LIEUX.filter(l => l.qg == null && (d.game.phase < 3 || l.zone === 'coeur')), l = c[Math.floor(Math.random() * c.length)]; largage(l.lat + (Math.random() - .5) * .0008, l.lng + (Math.random() - .5) * .0012); }
    if (a === 'moi' && pos) { const r = await choisir('Marché noir', 'Une caisse apparaît là où vous êtes. À vous de négocier.', REC); if (r) gm('drop', { lat: pos.lat, lng: pos.lng, reward: r, label: 'Marché noir du maître du jeu', n: 10 }); }
    if (a === 'praline' && await confirmer('Lâcher la Praline d’or ?', 'Elle apparaît au hasard dans le cœur de la ville. Si quelqu’un la porte déjà, elle lui échappe. Pour la poser à un endroit précis, touchez la carte.', 'Lâcher')) gm('praline');
    if (a === 'bots' && !(await gm('bots')).error) toast('Robots en place. Ils bougent dès que la partie est lancée.', 'bonus');
    if (a === 'double') gm('double', { n: 10 }); if (a === 'reveal') gm('reveal');
    if (a === 'bounty') { const t = await choisir('Prime sur quelle équipe ?', 'Qui la bat en duel gagne 120 points.', lesEq()); if (t) gm('bounty', { team: t }); }
    if (a === 'duel') { const P = []; for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) P.push([`${emb(d.teams[i])} ${h(d.teams[i].name)} contre ${emb(d.teams[j])} ${h(d.teams[j].name)}`, [d.teams[i].id, d.teams[j].id]]); const x = await choisir('Ordonner un duel', 'Utile si deux équipes se croisent sans que le GPS le voie.', P); if (!x) return; const k = await choisir('Quelle arme ?', '', Object.entries(ARMES).map(([k, [n, y]]) => [`<b>${n}</b><br><span class="petit">${y}</span>`, k])); if (k) gm('duel', { a: x[0], b: x[1], type: k }); }
    if (a === 'sono') { activerSon(); jouer(+b.dataset.r).catch(() => toast('L’extrait ne se charge pas.', 'err')); } if (a === 'stop') couper();
    if (a === 'auto') gm('autopilot', { on: !d.game.autopilot });
    if (a === 'sandbox' && (d.game.sandbox || await confirmer('Activer le mode répétition ?', 'Chaque joueur se déplace en touchant la carte. À couper avant la vraie partie.', 'Activer'))) gm('sandbox', { on: !d.game.sandbox });
    if (a === 'plan') { const v = $$('[data-plan] input', z).map(i => +i.value); if (!(await gm('plan', { plan: v })).error) toast('Durées enregistrées.', 'bonus'); }
    if (a === 'bilan') voirBilan();
    if (a === 'reset' && await confirmer('Tout remettre à zéro ?', 'Scores, photos, vidéos et trajets sont effacés définitivement. Les joueurs restent dans leurs équipes.', 'Tout effacer', 'rouge')) gm('reset');
  };
}
