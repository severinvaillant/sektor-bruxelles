// Bilan : podium, film de la partie, album photo, statistiques, fiches.
import { rpc, h, $, $$, emb, L, LIEUX, hhmm, plein, toast, son } from './commun.js';
import { creerCarte } from './plan.js';
import { jouer, couper } from './capture.js';

export async function bilan(z, token, { quitter, lireFiche }) {
  z.innerHTML = '<p>Chargement du bilan…</p>';
  let r; try { r = await rpc('sk_recap', { p_token: token }); } catch { z.innerHTML = '<p>Pas de réseau.</p><button class="btn">Fermer</button>'; $('.btn', z).onclick = quitter; return; }
  const T = Object.fromEntries(r.teams.map(t => [t.id, t])), fini = r.status === 'ended' && r.all, st = (t, k) => t.stats[k] || 0;
  const LIG = [['Secteurs capturés', t => st(t, 'captures') + st(t, 'vols')], ['Duels gagnés', t => st(t, 'duels')], ['Blind tests trouvés', t => st(t, 'blind')], ['Défis de rue', t => st(t, 'defis_rue')], ['Bonnes réponses', t => st(t, 'quiz')], ['Piratages', t => st(t, 'piratages')], ['Mines qui ont sauté', t => st(t, 'mines')], ['Sorts jetés', t => st(t, 'maledictions')], ['Lieux visités', t => t.visites], ['Coups de cœur', t => st(t, 'coups_de_coeur')]];
  z.innerHTML = `<div class="haute"><h1>${fini ? 'Le bilan' : 'Bilan provisoire'}</h1><button class="quitter" data-q>Fermer</button></div>
  ${fini ? `<div class="podium" style="margin:14px 0">${r.teams.map((t, i) => `<div class="p${i + 1}">${emb(t)}<b>${h(t.name)}</b><span class="s">${t.score}</span></div>`).join('')}</div><button class="btn clair" data-hymne>Jouer l’hymne des vainqueurs</button>` : ''}
  ${r.tracks.length > 2 ? `<h2 style="margin:24px 0 8px">Le film de la partie</h2><div style="height:360px;position:relative;border:2px solid var(--encre);border-radius:12px;overflow:hidden"><div id="film" style="position:absolute;inset:0"></div></div><div class="rang" style="margin-top:8px;align-items:center"><button class="btn court" data-play style="flex:none;min-width:110px">Lecture</button><input type="range" min="0" max="1000" value="1000" aria-label="Moment de la partie"><b class="chiffre" data-h style="flex:none;font-size:20px;width:58px"></b></div>` : ''}
  <h2 style="margin:24px 0 8px">Les chiffres</h2><div style="overflow-x:auto"><table class="stats"><tr><th></th>${r.teams.map(t => `<th title="${h(t.name)}">${emb(t)}</th>`).join('')}</tr>${LIG.map(([n, f]) => `<tr><td>${n}</td>${r.teams.map(t => `<td>${f(t)}</td>`).join('')}</tr>`).join('')}${fini ? `<tr><td>Objectif secret</td>${r.teams.map(t => `<td>${h(t.obj)}<br>${t.obj_done ? '<b style="color:var(--ok)">rempli</b>' : 'manqué'}</td>`).join('')}</tr>` : ''}</table></div>
  <h2 style="margin:24px 0 8px">L’album (${r.photos.length})</h2>${r.photos.length ? `<div class="album">${r.photos.map(f => `<figure data-p="${f.id}"><div data-media style="aspect-ratio:3/4;background:var(--trait)"></div><figcaption>${emb(T[f.t])} ${h(L[f.s].court)}${f.loved ? ' <span style="color:var(--alerte)">♥</span>' : ''}${f.defi ? `<br><span class="petit" style="font-family:B;font-weight:400">${h(f.defi)}</span>` : ''}</figcaption></figure>`).join('')}</div>` : '<p>Aucune photo pour l’instant.</p>'}
  <h2 style="margin:24px 0 8px">Le carnet de visite</h2><div class="puces">${LIEUX.filter(l => fini || r.visited.includes(l.id)).map(l => `<button data-f="${l.id}">${h(l.court)}</button>`).join('')}</div><div style="height:20px"></div>`;
  $('[data-q]', z).onclick = () => { couper(); obs.disconnect(); clearInterval(tm); film?.map.remove(); quitter(); };
  z.addEventListener('click', e => { const f = e.target.closest('[data-f]'); if (f) lireFiche(f.dataset.f); if (e.target.closest('[data-hymne]')) jouer(6781080602).catch(() => toast('L’extrait ne se charge pas.', 'err')); });
  if (fini) son('gagne');

  // Photos et vidéos chargées seulement quand elles deviennent visibles
  const obs = new IntersectionObserver(es => es.forEach(async e => {
    if (!e.isIntersecting) return; obs.unobserve(e.target); const id = +e.target.dataset.p, m = $('[data-media]', e.target);
    try { const f = await rpc('sk_photo', { p_token: token, p_id: id }); m.outerHTML = rendu(f); } catch { m.textContent = 'Indisponible'; }
  }), { rootMargin: '300px' });
  $$('[data-p]', z).forEach(f => obs.observe(f));
  $('.album', z)?.addEventListener('click', e => { const i = e.target.closest('img'); if (!i) return; const p = plein(`<img src="${h(i.src)}" alt="" style="width:100%;max-height:78vh;object-fit:contain"><a class="btn" download="sektor-${i.closest('[data-p]').dataset.p}.jpg" href="${h(i.src)}" style="text-decoration:none">Enregistrer</a><button class="btn clair" data-x>Fermer</button>`, 'nuit'); $('[data-x]', p).onclick = () => p.remove(); });

  // Film : positions et conquêtes rejouées
  let film = null, tm = null; if (r.tracks.length > 2) {
    film = creerCarte('film'); const t0 = r.tracks[0][1], t1 = Math.max(r.tracks.at(-1)[1], t0 + 1), sl = $('input[type=range]', z), teams = r.teams;
    const base = Object.fromEntries(LIEUX.map(l => [l.id, { t: null, l: 0, a: true }]));
    const voir = k => { const t = t0 + (t1 - t0) * k; $('[data-h]', z).textContent = hhmm(t); const s = structuredClone(base); for (const l of LIEUX) if (l.qg != null) { const q = teams.find(x => x.shape === ['triangle', 'cercle', 'carre'][l.qg]); if (q) s[l.id] = { t: q.id, l: 1, a: true }; } for (const [at, id, tid, lv] of r.caps) if (at <= t) s[id] = { t: tid, l: lv, a: true }; film.secteurs(s, teams); film.trace(teams.map(x => ({ type: 'Feature', properties: { c: x.color }, geometry: { type: 'LineString', coordinates: r.tracks.filter(p => p[0] === x.id && p[1] <= t).map(p => [p[3], p[2]]) } })).filter(f => f.geometry.coordinates.length > 1)); };
    film.map.on('load', () => { film.tout(20); voir(1); }); voir(1); sl.oninput = () => voir(sl.value / 1000);
    const B = $('[data-play]', z); B.onclick = () => { if (tm) { clearInterval(tm); tm = null; B.textContent = 'Lecture'; return; } if (+sl.value >= 1000) sl.value = 0; B.textContent = 'Pause'; tm = setInterval(() => { sl.value = +sl.value + 4; voir(sl.value / 1000); if (+sl.value >= 1000) B.click(); }, 80); };
  }
}
export const rendu = f => !f.data ? '<div style="aspect-ratio:3/4;display:grid;place-items:center;text-align:center;padding:10px;background:var(--fond)">Vidéo envoyée sur votre groupe</div>' : f.media === 'video' ? `<video src="${h(f.data)}" controls playsinline preload="metadata" style="width:100%;aspect-ratio:3/4;object-fit:cover;background:#000;display:block"></video>` : `<img src="${h(f.data)}" alt="">`;
