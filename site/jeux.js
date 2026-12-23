// Mini-jeux de piratage et écran de duel.
import { $, $$, h, el, plein, son, vibre, emb, IC, toast, confirmer } from './commun.js';
const COUL = ['#E03A2F', '#F2B400', '#0A9B6B', '#1C62E8', '#8A3FB8', '#E8751A'];
const SYM = ['▲', '●', '■', '◆', '★', '✚'];
const pause = ms => new Promise(r => setTimeout(r, ms));

export function pirater(jeu, diff, titre) {
  return new Promise(fin => {
    const p = plein(`<div class="haute"><h2>${{ coffre: 'Le coffre', simon: 'La mélodie', fils: 'Le désamorçage' }[jeu]}</h2><button class="quitter" data-q>Abandonner</button></div><p class="petit" data-c></p><div data-z class="pile"></div>`);
    let fini = false;
    const clore = async ok => { if (fini) return; fini = true; son(ok ? 'ok' : 'non'); vibre(ok ? 60 : [80, 60, 80]); $('[data-z]', p).insertAdjacentHTML('beforeend', `<h2 style="color:${ok ? 'var(--ok)' : 'var(--alerte)'}">${ok ? 'Piratage réussi' : 'Échec du piratage'}</h2>`); await pause(900); p.remove(); fin(ok); };
    $('[data-q]', p).onclick = () => clore(false);
    ({ coffre, simon, fils })[jeu](p, diff, clore, () => fini);
  });
}

function coffre(p, diff, clore, fini) { // Mastermind
  const n = 4, nc = diff >= 3 ? 6 : 5, max = diff >= 4 ? 7 : 8, code = Array.from({ length: n }, () => Math.floor(Math.random() * nc));
  $('[data-c]', p).innerHTML = `Trouvez la combinaison en ${max} essais. Rond noir : bonne couleur, bonne place. Rond jaune : bonne couleur, mauvaise place.`;
  let cur = [], essais = [];
  const z = $('[data-z]', p); z.innerHTML = '<div class="essais"></div><div class="touches"></div><div class="rang"><button class="btn clair" data-e>Effacer</button><button class="btn" data-v>Essayer</button></div>';
  const pas = i => i == null ? '<span class="c"></span>' : `<span class="c" style="background:${COUL[i]}">${SYM[i]}</span>`;
  const dessine = () => {
    $('.essais', z).innerHTML = essais.map(e => `<div class="essai">${e.c.map(pas).join('')}<span class="ind">${Array.from({ length: 4 }, (_, i) => `<i class="${i < e.n ? 'n' : i < e.n + e.b ? 'b' : ''}"></i>`).join('')}</span></div>`).join('') + (essais.length < max ? `<div class="essai">${Array.from({ length: n }, (_, i) => pas(cur[i])).join('')}<span class="petit" style="margin-left:6px">Essai ${essais.length + 1} sur ${max}</span></div>` : '');
    $('[data-v]', z).disabled = cur.length < n; $('[data-e]', z).disabled = !cur.length;
  };
  $('.touches', z).innerHTML = Array.from({ length: nc }, (_, i) => `<button style="background:${COUL[i]};color:#fff;font-size:24px" data-i="${i}" aria-label="couleur ${i + 1}">${SYM[i]}</button>`).join('');
  $('.touches', z).onclick = e => { const b = e.target.closest('[data-i]'); if (b && cur.length < n && !fini()) { cur.push(+b.dataset.i); son('tic'); dessine(); } };
  $('[data-e]', z).onclick = () => { cur.pop(); dessine(); };
  $('[data-v]', z).onclick = () => {
    if (fini()) return; let nn = 0; const rc = Array(nc).fill(0), rg = Array(nc).fill(0);
    cur.forEach((c, i) => { if (c === code[i]) nn++; else { rc[code[i]]++; rg[c]++; } });
    essais.push({ c: cur, n: nn, b: rc.reduce((s, v, i) => s + Math.min(v, rg[i]), 0) }); cur = []; dessine();
    if (nn === n) clore(true); else if (essais.length >= max) { $('[data-c]', p).innerHTML = 'La combinaison était : <span class="essai" style="display:inline-flex;gap:5px">' + code.map(pas).join('') + '</span>'; clore(false); }
  };
  dessine();
}

function simon(p, diff, clore, fini) {
  const but = 4 + Math.min(diff, 3); let seq = [], pos = 0, ecoute = false;
  $('[data-c]', p).textContent = `Mémorisez la suite et répétez-la, jusqu’à ${but} notes. Une seule erreur permise.`;
  const z = $('[data-z]', p); z.innerHTML = `<h3 data-t>Regardez…</h3><div class="simon">${[0, 1, 2, 3].map(i => `<button data-i="${i}" style="background:${COUL[i]}" aria-label="touche ${i + 1}">${SYM[i]}</button>`).join('')}</div>`;
  const B = $$('.simon button', z), T = $('[data-t]', z); let err = 0;
  const flash = async (i, ms) => { B[i].classList.add('on'); son('tic'); await pause(ms); B[i].classList.remove('on'); };
  const jouer = async () => { ecoute = false; T.textContent = 'Regardez…'; await pause(600); for (const i of seq) { if (fini()) return; await flash(i, 380); await pause(150); } pos = 0; ecoute = true; T.textContent = `À vous (${seq.length} sur ${but})`; };
  const suite = () => { seq.push(Math.floor(Math.random() * 4)); jouer(); };
  seq = [0, 0].map(() => Math.floor(Math.random() * 4)); suite();
  z.onclick = async e => {
    const b = e.target.closest('[data-i]'); if (!b || !ecoute || fini()) return; const i = +b.dataset.i; flash(i, 160);
    if (i !== seq[pos]) { ecoute = false; vibre(120); if (++err > 1) return clore(false); T.textContent = 'Raté, dernière chance'; son('non'); await pause(900); return jouer(); }
    if (++pos === seq.length) { ecoute = false; if (seq.length >= but) return clore(true); await pause(350); suite(); }
  };
}

function fils(p, diff, clore, fini) {
  const but = 4 + diff; let ok = 0, err = 0, x = 0, sens = 1, t0 = performance.now(), zone = 0, l = 0, v = 0;
  $('[data-c]', p).textContent = `Coupez quand l’aiguille est dans le vert : ${but} fois. Deux erreurs permises.`;
  const z = $('[data-z]', p); z.innerHTML = '<div class="jauge"><div class="zone"></div><div class="aig"></div></div><h3 data-t></h3><button class="btn rouge" style="min-height:110px;font-size:30px" data-x>COUPER</button>';
  const neuf = () => { l = Math.max(10, 23 - ok * 1.8 - diff * 1.2); zone = Math.random() * (100 - l); v = 52 + ok * 9 + diff * 7; const Z = $('.zone', z); Z.style.left = zone + '%'; Z.style.width = l + '%'; $('[data-t]', z).textContent = `${ok} sur ${but} fils coupés${err ? `, ${err} erreur${err > 1 ? 's' : ''}` : ''}`; };
  neuf();
  const boucle = t => { if (fini() || !p.isConnected) return; const dt = Math.min(.05, (t - t0) / 1000); t0 = t; x += sens * v * dt; if (x > 100) { x = 100; sens = -1; } if (x < 0) { x = 0; sens = 1; } $('.aig', z).style.left = x + '%'; requestAnimationFrame(boucle); };
  requestAnimationFrame(boucle);
  $('[data-x]', z).onpointerdown = () => { if (fini()) return; if (x >= zone - 1 && x <= zone + l + 1) { ok++; son('ok'); vibre(30); if (ok >= but) { $('[data-t]', z).textContent = 'Tout est coupé'; return clore(true); } } else { err++; son('non'); vibre(150); if (err > 2) return clore(false); } neuf(); };
}

// ── Duel ────────────────────────────────────────────────────────────
const COUPS = { R: ['Recharger', '+1 munition', IC.recharge], F: ['Tirer', '1 munition, −1 vie', IC.cible], S: ['Bouclier', 'bloque un tir', IC.bouclier], B: ['Bazooka', '3 munitions, −2 vies', IC.bazooka] };
const DIT = { R: 'recharge', F: 'tire', S: 'se protège', B: 'BAZOOKA', G: 'souffle une munition', '-': '…' };
export function ecranDuel(ctx) { // ctx : {act, equipe (id ou null), fumi()}
  let p = null, id = null, vuR = 0, cible = null, ferme = null, revele = 0, anim = 0, fin = false;
  const clore = () => { cancelAnimationFrame(anim); p?.remove(); p = null; };
  return {
    ouvert: () => !!p,
    maj(d, teams, dec) {
      if (!d || (ferme === d.id)) { if (!d && p && !fin) clore(); return; }
      const T = i => teams.find(t => t.id === +i), moi = ctx.equipe, spect = !moi || !d.teams.includes(moi);
      if (id !== d.id) { id = d.id; vuR = d.round - 1; cible = null; revele = 0; fin = false; clore(); if (d.status !== 'live') { ferme = d.id; return; } son('alerte'); vibre([200, 100, 200]); }
      if (d.status === 'fled') { clore(); ferme = d.id; toast('Duel annulé.'); return; }
      if (!p) p = plein('<div data-d class="pile" style="gap:14px"></div>', 'nuit');
      if (d.last && d.last.r > vuR) { vuR = d.last.r; revele = performance.now() + 2600; const dm = Object.values(d.last.dmg).some(Boolean); son(dm ? 'tir' : 'tic'); if (moi && d.last.dmg[moi]) vibre(300); }
      const R = performance.now() < revele && d.last, st = d.st, S = i => st[i], vivants = d.teams.filter(i => S(i).hp > 0);
      const mort = moi && !spect && S(moi).hp <= 0, final = d.kind === 'final';
      if (cible && (!vivants.includes(cible))) cible = null;
      const autres = vivants.filter(i => i !== moi); if (!cible && autres.length) cible = autres[0];
      const ordre = spect ? d.teams : [moi, ...d.teams.filter(i => i !== moi)];
      const lut = i => { const t = T(i), s = S(i), m = R ? d.last.mv[i] : null, dmg = R ? d.last.dmg[i] : 0; return `<button class="lutteur ${s.hp <= 0 ? 'mort' : ''} ${dmg ? 'touche' : ''} ${final && !spect && i === cible && i !== moi ? 'vise' : ''}" data-cible="${i}" ${final && !spect && i !== moi && s.hp > 0 ? '' : 'tabindex="-1"'}><div class="nn">${i === moi ? 'Vous' : h(t.name)}</div>${emb(t)}<div class="pv" role="img" aria-label="${s.hp} vies">${Array.from({ length: s.max }, (_, k) => `<i class="${k < s.hp ? 'on' : ''}"></i>`).join('')}</div><div class="mun" role="img" aria-label="${s.ammo} munitions">${'<i></i>'.repeat(s.ammo)}</div><div class="coupj">${R ? DIT[m.m] + (dmg ? ` (−${dmg})` : '') : s.hp <= 0 ? 'éliminés' : d.status === 'live' && d.ready.includes(String(i)) ? 'prêts' : ''}</div></button>`; };
      let bas = '';
      if (d.status === 'done') {
        const w = T(d.winner), g = d.winner === moi;
        bas = `<h1 style="text-align:center">${g ? 'Victoire !' : spect ? h(w.name) + ' gagnent' : 'Défaite'}</h1><p style="text-align:center">${final ? (g ? '300 points et la gloire.' : `L’assaut final revient ${/^Les /.test(w.name) ? 'aux ' + h(w.name.slice(4)) : 'à ' + h(w.name)}.`) : g ? 'Vous raflez des points et un quart de leurs crédits.' : spect ? '' : 'Vous êtes K.-O. pour 5 minutes. Profitez-en pour lire une fiche de visite.'}</p><button class="btn clair" data-ok>Continuer</button>`;
        if (!fin) { fin = true; son(g ? 'gagne' : 'non'); }
      } else if (spect) bas = `<p style="text-align:center">Manche ${d.round}. ${d.ready.length} équipe${d.ready.length > 1 ? 's' : ''} sur ${vivants.length} ${d.ready.length > 1 ? 'ont' : 'a'} joué.</p>${ctx.annuler ? '<button class="btn clair" data-ok>Réduire</button><button class="quitter" data-ann>Annuler le duel</button>' : ''}`;
      else if (mort) bas = `<h3 style="text-align:center">Vous êtes des fantômes</h3><p style="text-align:center">Une manche sur deux, soufflez une munition à l’équipe de votre choix.</p>${d.round % 2 === 0 ? `<div class="rang">${vivants.map(i => `<button class="btn clair" data-g="${i}" ${d.mine ? 'disabled' : ''}>${h(T(i).name)}</button>`).join('')}</div>` : ''}`;
      else {
        const s = S(moi); bas = `<div class="coups">${Object.entries(COUPS).map(([k, [n, x, ic]]) => `<button data-m="${k}" class="${d.mine?.m === k ? 'pris' : ''}" ${(k === 'F' && s.ammo < 1) || (k === 'B' && s.ammo < 3) || (k === 'S' && s.sh >= 2) ? 'disabled' : ''}>${ic}${n}<small>${k === 'S' && s.sh >= 2 ? 'en surchauffe' : x}</small></button>`).join('')}</div><p style="text-align:center;margin:0;min-height:24px">${d.mine ? 'Coup verrouillé, on attend les autres.' : final && autres.length > 1 ? 'Touchez une équipe pour la viser.' : 'Choisissez votre coup.'}</p>${!final && d.round <= 2 && ctx.fumi() ? '<button class="btn clair" data-fumi>Lancer un fumigène et fuir</button>' : ''}`;
      }
      const html = `<h2 style="text-align:center">${final ? 'L’assaut final' : 'Duel'}${d.status === 'live' ? `, manche ${R ? d.last.r : d.round}` : ''}</h2><div class="arene">${ordre.map(lut).join('')}</div>${d.status === 'live' ? '<div class="chrono"><i></i></div>' : ''}${bas}`;
      const z = $('[data-d]', p); if (z.dataset.k !== html) { z.dataset.k = html; z.innerHTML = html; }
      cancelAnimationFrame(anim);
      if (d.status === 'live') { const dur = d.round === 1 ? 25 : 12, b = $('.chrono i', p); const tic = () => { if (!b?.isConnected) return; b.style.width = Math.max(0, Math.min(100, (d.deadline - (Date.now() / 1000 + dec)) / dur * 100)) + '%'; anim = requestAnimationFrame(tic); }; tic(); }
      z.onclick = async e => {
        const q = s => e.target.closest(s); let b;
        if (q('[data-ok]')) { ferme = d.id; return clore(); }
        if (q('[data-ann]')) { ferme = d.id; clore(); return ctx.annuler(); }
        if ((b = q('[data-cible]')) && final && !spect && +b.dataset.cible !== moi) { cible = +b.dataset.cible; $$('.lutteur', z).forEach(x => x.classList.toggle('vise', x === b)); return; }
        if (q('[data-fumi]')) return ctx.act('use', { item: 'fumigene' });
        if ((b = q('[data-g]'))) return ctx.act('move', { duel: d.id, round: d.round, m: 'G', t: +b.dataset.g });
        if ((b = q('[data-m]')) && !b.disabled) { $$('[data-m]', z).forEach(x => x.classList.toggle('pris', x === b)); son('tic'); vibre(25); await ctx.act('move', { duel: d.id, round: d.round, m: b.dataset.m, t: cible }); }
      };
      return performance.now() < revele ? revele - performance.now() : 0;
    },
  };
}
