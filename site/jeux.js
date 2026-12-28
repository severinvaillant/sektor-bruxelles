// Mini-jeux de piratage et écran de duel.
import { $, $$, h, plein, son, vibre, emb, IC, toast } from './commun.js';
import { jouer, couper } from './capture.js';
const COUL = ['#E03A2F', '#F2B400', '#0A9B6B', '#1C62E8', '#8A3FB8', '#E8751A', '#101B3F', '#C2185B'];
const SYM = ['▲', '●', '■', '◆', '★', '✚', '▼', '♥'];
const pause = ms => new Promise(r => setTimeout(r, ms));

export function pirater(jeu, diff, titre) {
  return new Promise(fin => {
    const p = plein(`<div class="haute"><h2>${{ coffre: 'Le coffre', simon: 'La mélodie', fils: 'Le désamorçage' }[jeu]}</h2><button class="quitter" data-q>Abandonner</button></div><p class="petit" data-c></p><div data-z class="pile"></div>`);
    let fini = false;
    const clore = async ok => { if (fini) return; fini = true; son(ok ? 'ok' : 'non'); vibre(ok ? 60 : [80, 60, 80]); $('[data-z]', p).insertAdjacentHTML('beforeend', `<h2 style="color:${ok ? 'var(--ok)' : 'var(--alerte)'}">${ok ? 'Piratage réussi' : 'Échec du piratage'}</h2>`); p.scrollTop = 1e6; await pause(ok ? 900 : 1900); p.remove(); fin(ok); };
    $('[data-q]', p).onclick = () => clore(false);
    ({ coffre, simon, fils })[jeu](p, diff, clore, () => fini);
  });
}
// Compte à rebours affiché en barre
function chrono(p, z, s, fini, bout) {
  z.insertAdjacentHTML('afterbegin', '<div class="chrono" style="background:var(--trait)"><i></i></div>'); const i = $('.chrono i', z), t0 = Date.now(); let tic = 0;
  const f = () => { if (fini() || !p.isConnected) return; const r = s - (Date.now() - t0) / 1000; i.style.width = Math.max(0, r / s * 100) + '%'; if (r < 15) { i.style.background = 'var(--alerte)'; if (Math.ceil(r) !== tic) { tic = Math.ceil(r); son('tic'); } } if (r <= 0) return bout(); requestAnimationFrame(f); }; f();
}

function coffre(p, diff, clore, fini) { // Mastermind à cinq positions
  const n = 5, nc = [6, 7, 7, 8][diff - 1] || 6, max = 8, duree = [210, 200, 180, 170][diff - 1] || 210, code = Array.from({ length: n }, () => Math.floor(Math.random() * nc));
  $('[data-c]', p).innerHTML = `Cinq cases, ${nc} symboles, ${max} essais, chrono en marche. Rond noir : bon symbole, bonne place. Rond jaune : bon symbole, mauvaise place. Un symbole peut revenir plusieurs fois.`;
  let cur = [], essais = [];
  const z = $('[data-z]', p); z.innerHTML = '<div class="essais"></div><div class="touches"></div><div class="rang"><button class="btn clair" data-e>Effacer</button><button class="btn" data-v>Essayer</button></div>';
  const pas = i => i == null ? '<span class="c"></span>' : `<span class="c" style="background:${COUL[i]}">${SYM[i]}</span>`;
  const perdu = () => { $('[data-c]', p).innerHTML = 'La combinaison était : <span class="essai" style="display:inline-flex;gap:5px">' + code.map(pas).join('') + '</span>'; p.scrollTop = 0; clore(false); };
  const dessine = () => {
    $('.essais', z).innerHTML = essais.map(e => `<div class="essai">${e.c.map(pas).join('')}<span class="ind">${Array.from({ length: n }, (_, i) => `<i class="${i < e.n ? 'n' : i < e.n + e.b ? 'b' : ''}"></i>`).join('')}</span></div>`).join('') + (essais.length < max ? `<div class="essai">${Array.from({ length: n }, (_, i) => pas(cur[i])).join('')}<span class="petit" style="margin-left:6px">${essais.length + 1} sur ${max}</span></div>` : '');
    $('[data-v]', z).disabled = cur.length < n; $('[data-e]', z).disabled = !cur.length;
  };
  $('.touches', z).style.gridTemplateColumns = 'repeat(4,1fr)';
  $('.touches', z).innerHTML = Array.from({ length: nc }, (_, i) => `<button style="background:${COUL[i]};color:#fff;font-size:22px;height:50px" data-i="${i}" aria-label="symbole ${i + 1}">${SYM[i]}</button>`).join('');
  $('.touches', z).onclick = e => { const b = e.target.closest('[data-i]'); if (b && cur.length < n && !fini()) { cur.push(+b.dataset.i); son('tic'); dessine(); } };
  $('[data-e]', z).onclick = () => { cur.pop(); dessine(); };
  $('[data-v]', z).onclick = () => {
    if (fini()) return; let nn = 0; const rc = Array(nc).fill(0), rg = Array(nc).fill(0);
    cur.forEach((c, i) => { if (c === code[i]) nn++; else { rc[code[i]]++; rg[c]++; } });
    essais.push({ c: cur, n: nn, b: rc.reduce((s, v, i) => s + Math.min(v, rg[i]), 0) }); cur = []; dessine();
    if (nn === n) clore(true); else if (essais.length >= max) perdu();
  };
  dessine(); chrono(p, z, duree, fini, perdu);
}

function simon(p, diff, clore, fini) {
  const but = 6 + diff; let seq = [], pos = 0, ecoute = false, limite = 0;
  $('[data-c]', p).textContent = `Répétez la suite, jusqu’à ${but} notes. Aucune erreur permise, et ça accélère.${diff >= 3 ? ' Les touches changent de place à chaque tour.' : ''}`;
  const z = $('[data-z]', p); z.innerHTML = `<h3 data-t>Regardez…</h3><div class="simon six">${[0, 1, 2, 3, 4, 5].map(i => `<button data-i="${i}" style="background:${COUL[i]}" aria-label="touche ${i + 1}">${SYM[i]}</button>`).join('')}</div>`;
  const G = $('.simon', z), B = [...G.children], T = $('[data-t]', z);
  const flash = async (i, ms) => { B[i].classList.add('on'); son('n' + i); await pause(ms); B[i].classList.remove('on'); };
  const tour = async () => {
    ecoute = false; seq.push(Math.floor(Math.random() * 6)); if (diff >= 3) for (const b of [...B].sort(() => Math.random() - .5)) G.append(b);
    T.textContent = 'Regardez…'; await pause(650); const v = Math.max(170, 370 - seq.length * 20);
    for (const i of seq) { if (fini()) return; await flash(i, v); await pause(v * .35); }
    pos = 0; ecoute = true; limite = Date.now() + 5000; T.textContent = `À vous (${seq.length} sur ${but})`;
  };
  const garde = setInterval(() => { if (fini() || !p.isConnected) return clearInterval(garde); if (ecoute && Date.now() > limite) { T.textContent = 'Trop lent'; clore(false); } }, 200);
  seq = [0, 0].map(() => Math.floor(Math.random() * 6)); tour();
  z.onclick = async e => {
    const b = e.target.closest('[data-i]'); if (!b || !ecoute || fini()) return; const i = +b.dataset.i; flash(i, 140); limite = Date.now() + 5000;
    if (i !== seq[pos]) { ecoute = false; T.textContent = `Raté : il fallait ${SYM[seq[pos]]}`; return clore(false); }
    if (++pos === seq.length) { ecoute = false; if (seq.length >= but) return clore(true); await pause(300); tour(); }
  };
}

function fils(p, diff, clore, fini) {
  const but = 6 + diff; let ok = 0, err = 0, x = 0, sens = 1, t0 = performance.now(), zone = 0, l = 0, v = 0, dz = 0;
  $('[data-c]', p).textContent = `Coupez quand l’aiguille est dans le vert : ${but} fils. Une seule erreur permise. Le vert rétrécit, puis se met à bouger.`;
  const z = $('[data-z]', p); z.innerHTML = '<div class="jauge"><div class="zone"></div><div class="aig"></div></div><h3 data-t></h3><button class="btn rouge" style="min-height:110px;font-size:30px" data-x>COUPER</button>';
  const neuf = () => { l = Math.max(9, 17 - ok * .9 - diff); zone = Math.random() * (100 - l); v = Math.min(128, 66 + ok * 7 + diff * 6); dz = ok >= 3 || diff >= 3 ? (Math.random() < .5 ? -1 : 1) * (8 + ok * 1.6) : 0; $('.zone', z).style.width = l + '%'; $('[data-t]', z).textContent = `${ok} sur ${but} fils coupés${err ? ', plus aucune erreur permise' : ''}`; };
  neuf();
  const boucle = t => { if (fini() || !p.isConnected) return; const dt = Math.min(.05, (t - t0) / 1000); t0 = t; x += sens * v * dt; if (x > 100) { x = 100; sens = -1; } if (x < 0) { x = 0; sens = 1; } zone += dz * dt; if (zone < 0 || zone > 100 - l) { dz = -dz; zone = Math.max(0, Math.min(100 - l, zone)); } $('.zone', z).style.left = zone + '%'; $('.aig', z).style.left = x + '%'; requestAnimationFrame(boucle); };
  requestAnimationFrame(boucle);
  $('[data-x]', z).onpointerdown = () => { if (fini()) return; if (x >= zone - .8 && x <= zone + l + .8) { ok++; son('ok'); vibre(30); if (ok >= but) { $('[data-t]', z).textContent = 'Tout est coupé'; return clore(true); } } else { err++; son('non'); vibre(150); if (err > 1) return clore(false); } neuf(); };
}

// ── Duels ───────────────────────────────────────────────────────────
export const ENJEUX = { bourse: ['La bourse', '40 % des crédits du perdant'], secteur: ['Un territoire', 'Le vainqueur prend un secteur au perdant'], double: ['Quitte ou double', 'Points doublés, K.-O. de 8 minutes au lieu de 5'] };
export const ARMES = { tir: ['Fusillade', 'Recharger, tirer, se protéger : du bluff pur', IC.cible], reflexe: ['Réflexe', 'Le premier qui dégaine gagne la manche', IC.eclair], musique: ['Blind test', 'Titre et artiste, à toute vitesse', IC.audio], face: ['Face à face', 'Une épreuve en vrai, les yeux dans les yeux', IC.equipes] };
const COUPS = { R: ['Recharger', '+1 munition', IC.recharge], F: ['Tirer', '1 munition, −1 vie', IC.cible], S: ['Bouclier', 'bloque un tir', IC.bouclier], B: ['Bazooka', '3 munitions, −2 vies', IC.bazooka] };
const DIT = { R: 'recharge', F: 'tire', S: 'se protège', B: 'BAZOOKA', G: 'souffle une munition', '-': '…' };
export function ecranDuel(ctx) { // ctx : {act, equipe (id ou null), fumi(), annuler?, arbitrer?}
  let p = null, id = null, vuR = 0, cible = null, ferme = null, revele = 0, anim = 0, fin = false, vue = '', D = null, T = null, dec = 0, minut = [];
  const moi = ctx.equipe, now = () => Date.now() / 1000 + dec, z = () => $('[data-d]', p);
  const oublier = () => { minut.forEach(clearTimeout); minut = []; };
  const clore = () => { cancelAnimationFrame(anim); oublier(); if (D?.type === 'musique') couper(); p?.remove(); p = null; vue = ''; };
  const poser = (cle, html) => { if (vue === cle) return false; vue = cle; oublier(); z().innerHTML = html; return true; };
  const barre = dur => { cancelAnimationFrame(anim); const b = $('.chrono i', p), d = D; if (!b) return; const tic = () => { if (!b.isConnected) return; b.style.width = Math.max(0, Math.min(100, (d.deadline - now()) / dur * 100)) + '%'; anim = requestAnimationFrame(tic); }; tic(); };
  const lui = () => T(D.teams.find(i => i !== moi)), nm = t => h(t.name.replace(/^Les /, 'les '));
  const vies = i => { const s = D.st[i]; return `<div class="pv" role="img" aria-label="${s.hp} vies">${Array.from({ length: s.max }, (_, k) => `<i class="${k < s.hp ? 'on' : ''}"></i>`).join('')}</div>`; };
  const face2 = extra => { const o = moi && D.teams.includes(moi) ? [moi, ...D.teams.filter(i => i !== moi)] : D.teams; return `<div class="arene">${o.map(i => `<div class="lutteur ${D.st[i]?.hp <= 0 ? 'mort' : ''}"><div class="nn">${i === moi ? 'Vous' : h(T(i).name)}</div>${emb(T(i))}${D.st[i] ? vies(i) : ''}<div class="coupj">${extra?.(i) || h(D.gens?.[i] || '')}</div></div>`).join('')}</div>`; };
  const spect = () => !moi || !D.teams.includes(moi);
  const basMJ = () => ctx.annuler ? '<button class="btn clair" data-ok>Réduire</button><button class="quitter" data-ann>Annuler le duel</button>' : '';

  function defi() {
    const [en, ex] = ENJEUX[D.stake] || ENJEUX.bourse, choisir = !spect() && D.par !== moi, fumi = !spect() && ctx.fumi();
    if (poser('defi' + fumi, `<h2 class="vs">${spect() ? 'Un duel se prépare' : choisir ? `${h(T(D.par).name)} vous défient !` : 'Défi lancé !'}</h2>${face2()}<div class="chrono"><i></i></div><p class="mise">Enjeu : <b>${en}</b><br>${ex}</p>${choisir ? `<h3 style="text-align:center">À vous de choisir l’arme</h3><div class="coups">${Object.entries(ARMES).map(([k, [n, x, ic]]) => `<button data-arme="${k}">${ic}${n}<small>${x}</small></button>`).join('')}</div>` : `<p style="text-align:center">${spect() ? '' : `${h(lui().name)} choisissent l’arme. Rejoignez-les et soutenez leur regard.`}</p>`}${fumi ? '<button class="btn clair" data-fumi>Lancer un fumigène et fuir</button>' : ''}${spect() ? basMJ() : ''}`)) barre(40);
  }
  function reflexe() {
    const R = D.last && performance.now() < revele ? D.last : null, ms = v => v >= 99999 ? 'faux départ' : v >= 9000 ? 'rien' : `${v} ms`;
    if (R) { poser('rr' + R.r, `<h2 class="vs">Manche ${R.r}</h2>${face2(i => ms(R.ms[i]))}<h1 style="text-align:center">${R.perdant == null ? 'Égalité' : R.perdant === moi ? 'Touchés !' : spect() ? `${h(T(R.perdant).name)} touchés` : 'Dans le mille !'}</h1>`); return; }
    if (spect()) { poser('rs' + D.round, `<h2 class="vs">Duel au réflexe, manche ${D.round}</h2>${face2()}${basMJ()}`); return; }
    if (!poser('r' + D.round, `<h2 class="vs">Manche ${D.round}</h2>${face2()}<button class="gachette" data-tir>Doigt en l’air…</button><p style="text-align:center;margin:0">Touchez dès que c’est <b>vert</b>, pas avant. Un seul essai.</p>`)) return;
    const b = $('[data-tir]', p), r = D.round, did = D.id; let vert = 0, joue = false; const reste = Math.max(0, (D.meta.go - now()) * 1000);
    const dans = (t, f) => minut.push(setTimeout(f, t));
    if (reste > 3200) for (let t = 1600 + Math.random() * 1200; t < reste - 1300; t += 1500 + Math.random() * 1500) { const l = ['PAS ENCORE', 'TIREZ… PAS', 'ORANGE', 'JAUNE', 'BLUFF'][Math.floor(Math.random() * 5)]; dans(t, () => { if (joue) return; b.className = 'gachette leurre'; b.textContent = l; son('tic'); }); dans(t + 520, () => { if (joue) return; b.className = 'gachette'; b.textContent = 'Attendez…'; }); }
    dans(reste, () => { if (joue) return; b.className = 'gachette vert'; b.textContent = 'FEU !'; vert = performance.now(); son('tir'); });
    b.onpointerdown = () => { if (joue) return; joue = true; const v = vert ? Math.round(performance.now() - vert) : -1; b.className = 'gachette ' + (v < 0 ? 'rate' : 'fait'); b.textContent = v < 0 ? 'Faux départ !' : `${v} ms`; son(v < 0 ? 'non' : 'tir'); vibre(v < 0 ? 300 : 40); ctx.act('move', { duel: did, round: r, ms: v }); };
  }
  function musique() {
    const R = D.last && performance.now() < revele ? D.last : null;
    if (R) { couper(); poser('mr' + R.r, `<h2 class="vs">Manche ${R.r}</h2>${face2(i => `${R.nb[i]} sur 2`)}<p class="mise">C’était <b>${h(R.c)}</b></p><h1 style="text-align:center">${R.perdant == null ? 'Égalité' : R.perdant === moi ? 'Manche perdue' : spect() ? `${h(T(R.perdant).name)} perdent la manche` : 'Manche gagnée !'}</h1>`); return; }
    if (spect()) { poser('ms' + D.round + JSON.stringify(D.st), `<h2 class="vs">Duel musical, manche ${D.round}</h2>${face2()}${D.meta.c ? `<p class="mise">${h(D.meta.c)}</p>` : ''}<div class="chrono"><i></i></div>${basMJ()}`); barre(55); return; }
    const neuf = poser('m' + D.round, `<h2 class="vs">Manche ${D.round}</h2>${face2()}<div class="chrono"><i></i></div><button class="btn clair" data-play>Écouter</button><form class="pile"><input class="champ" name="t" placeholder="Titre" autocomplete="off" autocorrect="off" maxlength="60" enterkeyhint="send"><input class="champ" name="a" placeholder="Artiste" autocomplete="off" autocorrect="off" maxlength="60" enterkeyhint="send"><button class="btn vert">Valider</button></form><p style="text-align:center;margin:0" data-m>Les deux avant eux : la manche est à vous. Autant d’essais que vous voulez.</p>`);
    const f = $('form', p), st = D.st[moi];
    for (const [k, n] of [['ft', 't'], ['fa', 'a']]) if (st[k] && !f[n].disabled) { f[n].disabled = true; f[n].classList.add('trouve'); }
    if (!neuf) return; barre(55); const b = $('[data-play]', p), ref = D.meta.ref, did = D.id, r = D.round;
    const go = async () => { b.textContent = 'Chargement…'; try { await jouer(ref); b.textContent = 'Réécouter'; } catch { b.textContent = 'Écouter l’extrait'; } }; b.onclick = go; go();
    f.onsubmit = async e => { e.preventDefault(); const t = f.t.disabled ? '' : f.t.value.trim(), a = f.a.disabled ? '' : f.a.value.trim(); if (!t && !a) return; const x = await ctx.act('move', { duel: did, round: r, titre: t, artiste: a }); if (x.error || !f.isConnected) return; son(x.titre && t || x.artiste && a ? 'ok' : 'non'); for (const [k, n] of [['titre', 't'], ['artiste', 'a']]) if (x[k]) { f[n].disabled = true; f[n].classList.add('trouve'); } else if (f[n].value) { f[n].value = ''; } $('[data-m]', p).textContent = x.titre ? 'Titre trouvé. Et l’artiste ?' : x.artiste ? 'Artiste trouvé. Et le titre ?' : 'Raté, encore !'; };
  }
  function enVrai() {
    const m = D.mine?.m, arb = D.meta.arbitre;
    poser('f' + m + arb, `<h2 class="vs">Face à face</h2>${face2()}<p class="epreuve">${h(D.meta.txt)}</p>${arb ? '<p class="mise">Désaccord : le maître du jeu tranche.</p>' : ''}${spect() ? (ctx.arbitrer ? `<p style="text-align:center">Qui gagne ?</p><div class="rang">${D.teams.map(i => `<button class="btn clair" data-arb="${i}">${emb(T(i))} ${h(T(i).name)}</button>`).join('')}</div>${basMJ()}` : '') : `<p style="text-align:center;margin:0">Rangez les téléphones, jouez, puis dites ce qu’il en est.</p><div class="rang"><button class="btn vert" data-f="W" ${m === 'W' ? 'disabled' : ''}>On a gagné</button><button class="btn rouge" data-f="L" ${m === 'L' ? 'disabled' : ''}>On a perdu</button></div>${m && !arb ? `<p style="text-align:center">Noté. On attend la version ${/^Les /.test(lui().name) ? 'des ' + h(lui().name.slice(4)) : 'de ' + h(lui().name)}.</p>` : ''}`}`);
  }
  function tir() {
    const d = D, R = performance.now() < revele && d.last?.mv ? d.last : null, st = d.st, S = i => st[i], vivants = d.teams.filter(i => S(i).hp > 0), sp = spect();
    const mort = moi && !sp && S(moi).hp <= 0, final = d.kind === 'final';
    if (cible && !vivants.includes(cible)) cible = null;
    const autres = vivants.filter(i => i !== moi); if (!cible && autres.length) cible = autres[0];
    const ordre = sp ? d.teams : [moi, ...d.teams.filter(i => i !== moi)];
    const lut = i => { const t = T(i), s = S(i), m = R ? R.mv[i] : null, dmg = R ? R.dmg[i] : 0; return `<button class="lutteur ${s.hp <= 0 ? 'mort' : ''} ${dmg ? 'touche' : ''} ${final && !sp && i === cible && i !== moi ? 'vise' : ''}" data-cible="${i}" ${final && !sp && i !== moi && s.hp > 0 ? '' : 'tabindex="-1"'}><div class="nn">${i === moi ? 'Vous' : h(t.name)}</div>${emb(t)}${vies(i)}<div class="mun" role="img" aria-label="${s.ammo} munitions">${'<i></i>'.repeat(s.ammo)}</div><div class="coupj">${R ? DIT[m.m] + (dmg ? ` (−${dmg})` : '') : s.hp <= 0 ? 'éliminés' : d.ready.includes(String(i)) ? 'prêts' : ''}</div></button>`; };
    let bas = '';
    if (sp) bas = `<p style="text-align:center">Manche ${d.round}. ${d.ready.length} équipe${d.ready.length > 1 ? 's' : ''} sur ${vivants.length} ${d.ready.length > 1 ? 'ont' : 'a'} joué.</p>${basMJ()}`;
    else if (mort) bas = `<h3 style="text-align:center">Vous êtes des fantômes</h3><p style="text-align:center">Une manche sur deux, soufflez une munition à l’équipe de votre choix.</p>${d.round % 2 === 0 ? `<div class="rang">${vivants.map(i => `<button class="btn clair" data-g="${i}" ${d.mine ? 'disabled' : ''}>${h(T(i).name)}</button>`).join('')}</div>` : ''}`;
    else { const s = S(moi); bas = `<div class="coups">${Object.entries(COUPS).map(([k, [n, x, ic]]) => `<button data-m="${k}" class="${d.mine?.m === k ? 'pris' : ''}" ${(k === 'F' && s.ammo < 1) || (k === 'B' && s.ammo < 3) || (k === 'S' && s.sh >= 2) ? 'disabled' : ''}>${ic}${n}<small>${k === 'S' && s.sh >= 2 ? 'en surchauffe' : x}</small></button>`).join('')}</div><p style="text-align:center;margin:0;min-height:24px">${d.mine ? 'Coup verrouillé, on attend les autres.' : final && autres.length > 1 ? 'Touchez une équipe pour la viser.' : 'Choisissez votre coup.'}</p>${!final && d.round <= 2 && ctx.fumi() ? '<button class="btn clair" data-fumi>Lancer un fumigène et fuir</button>' : ''}`; }
    const html = `<h2 class="vs">${final ? 'L’assaut final' : 'Fusillade'}, manche ${R ? R.r : d.round}</h2><div class="arene">${ordre.map(lut).join('')}</div><div class="chrono"><i></i></div>${bas}`;
    poser(html, html); barre(d.round === 1 ? 20 : 12);
  }
  function issue() {
    const w = T(D.winner), g = D.winner === moi, sp = spect(), final = D.kind === 'final', l = D.last, dbl = D.stake === 'double';
    const recit = l?.c ? `<p class="mise">C’était <b>${h(l.c)}</b></p>` : l?.ms ? `<p class="mise">Dernière manche : ${D.teams.map(i => `${i === moi ? 'vous' : h(T(i).name)} ${l.ms[i] >= 9000 ? 'raté' : l.ms[i] + ' ms'}`).join(', ')}</p>` : '';
    poser('fin', `<h2 class="vs">${final ? 'L’assaut final' : 'Duel terminé'}</h2>${face2()}<h1 class="verdict">${g ? 'Victoire !' : sp ? h(w.name) + ' gagnent' : 'Défaite'}</h1>${recit}<p style="text-align:center">${final ? (g ? '300 points et la gloire.' : `L’assaut final revient ${/^Les /.test(w.name) ? 'aux ' + h(w.name.slice(4)) : 'à ' + h(w.name)}.`) : `${g || sp ? `+${D.meta.pts || 0} points. ` : `Vous êtes K.-O. pour ${dbl ? 8 : 5} minutes. `}${h(D.meta.extra || '')}`}</p><button class="btn clair" data-ok>Continuer</button>`);
    if (!fin) { fin = true; couper(); son(g ? 'gagne' : sp ? 'ok' : 'non'); vibre(g ? [80, 50, 80, 50, 200] : 400); }
  }

  return {
    ouvert: () => !!p,
    maj(d, teams, dc) {
      dec = dc; T = i => teams.find(t => t.id === +i);
      if (!d || ferme === d.id) { if (!d && p && !fin) clore(); return 0; }
      if (id !== d.id) { clore(); D = d; id = d.id; vuR = d.status === 'live' ? d.round - 1 : 0; cible = null; revele = 0; fin = false; if (!['defi', 'live'].includes(d.status)) { ferme = d.id; return 0; } son('duel'); vibre([200, 100, 200]); $('#toasts')?.replaceChildren(); }
      D = d;
      if (d.status === 'fled') { clore(); ferme = d.id; toast('Duel annulé.'); return 0; }
      if (!p) { p = plein('<div data-d class="pile" style="gap:14px"></div>', 'nuit'); z().onclick = clic; }
      if (d.last && d.last.r > vuR) { vuR = d.last.r; revele = performance.now() + (d.last.mv ? 2600 : 3000); if (d.last.mv) { const dm = Object.values(d.last.dmg).some(Boolean); son(dm ? 'tir' : 'tic'); if (moi && d.last.dmg[moi]) vibre(300); } else { son(d.last.perdant === moi ? 'non' : 'ok'); if (d.last.perdant === moi) vibre(300); } }
      if (d.status === 'defi') defi(); else if (d.status === 'done' && !(d.last?.mv && performance.now() < revele)) issue(); else ({ tir, reflexe, musique, face: enVrai })[d.type]();
      return performance.now() < revele ? revele - performance.now() : 0;
    },
  };
  async function clic(e) {
    const q = s => e.target.closest(s), d = D; let b;
    if (q('[data-ok]')) { ferme = d.id; return clore(); }
    if (q('[data-ann]')) { ferme = d.id; clore(); return ctx.annuler(); }
    if ((b = q('[data-arb]'))) { b.disabled = true; return ctx.arbitrer(d.id, +b.dataset.arb); }
    if ((b = q('[data-arme]'))) { $$('[data-arme]', p).forEach(x => x.classList.toggle('pris', x === b)); son('tic'); return ctx.act('arme', { duel: d.id, type: b.dataset.arme }); }
    if ((b = q('[data-cible]')) && d.kind === 'final' && !spect() && +b.dataset.cible !== moi) { cible = +b.dataset.cible; $$('.lutteur', p).forEach(x => x.classList.toggle('vise', x === b)); return; }
    if (q('[data-fumi]')) return ctx.act('use', { item: 'fumigene' });
    if ((b = q('[data-f]')) && !b.disabled) return ctx.act('move', { duel: d.id, m: b.dataset.f });
    if ((b = q('[data-g]'))) return ctx.act('move', { duel: d.id, round: d.round, m: 'G', t: +b.dataset.g });
    if ((b = q('[data-m]')) && b.tagName === 'BUTTON' && !b.disabled) { $$('button[data-m]', p).forEach(x => x.classList.toggle('pris', x === b)); son('tic'); vibre(25); await ctx.act('move', { duel: d.id, round: d.round, m: b.dataset.m, t: cible }); }
  }
}
