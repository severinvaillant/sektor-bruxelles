// Génère supabase/03_donnees.sql (serveur, avec les réponses) et site/lieux.js (téléphone, sans les réponses),
// plus les frontières de secteurs (Voronoï découpé dans le contour du centre-ville).
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { LIEUX, DEVISES } from '../data/lieux.mjs';
import { DEFIS, ECLAIRS, GAGES } from '../data/defis.mjs';
import { MUSIQUE, SONO, ALIAS } from '../data/musique.mjs';
import { PLUS, FACE } from '../data/approfondir.mjs';
const arr = a => `array[${(a || []).map(x => q(x)).join(',')}]::text[]`;
const require = createRequire(process.env.NODE_LIB || '/home/claude/sektor/');
const { Delaunay } = await import(require.resolve('d3-delaunay'));
const q = s => "'" + String(s).replace(/'/g, "''") + "'";

let sql = '-- Fichier généré par outils/construire.mjs\n';
sql += 'insert into sk.sectors(id,ord,name,short,lat,lng,inner_zone,hq_idx) values\n' + LIEUX.map((l, i) =>
  `(${q(l.id)},${i},${q(l.nom)},${q(l.court)},${l.lat},${l.lng},${l.zone === 'coeur'},${l.qg ?? 'null'})`).join(',\n') +
  '\non conflict(id) do update set ord=excluded.ord,name=excluded.name,short=excluded.short,lat=excluded.lat,lng=excluded.lng,inner_zone=excluded.inner_zone,hq_idx=excluded.hq_idx;\n';
sql += 'insert into sk.quiz(sector,n,q,choices,answer) values\n' + LIEUX.flatMap(l => PLUS[l.id].quiz.map((z, i) =>
  `(${q(l.id)},${i},${q(z.q)},${q(JSON.stringify(z.c))},0)`)).join(',\n') +
  '\non conflict(sector,n) do update set q=excluded.q,choices=excluded.choices,answer=excluded.answer;\n';
const RIDDLES = [
  ["Bâtard et fier de l'être, je lève la patte rue des Chartreux. Mon nom ?", ['zinneke']],
  ["On m'a enterrée vivante sous les boulevards, et je coule encore. Qui suis-je ?", ['senne', 'zenne']],
  ["55 centimètres et demi, et plus de costumes que toi. Qui suis-je ?", ['manneken', 'menneken']],
  ["Je suis née en 1912 dans une galerie sous verre, et je ne dure jamais longtemps. Qui suis-je ?", ['praline']],
  ["Un opéra a fait la révolution en 1830. La muette de quelle ville ?", ['portici']],
  ["Le palais de Charles Quint a brûlé à cause de quelle pièce de la maison ?", ['cuisine']],
  ["Quel reporter à houppette a trouvé un bateau au vieux marché ?", ['tintin']],
  ["Je niche dans la tour de la cathédrale et les pigeons me détestent. Qui suis-je ?", ['faucon']],
  ["Quel peintre de noces paysannes dort à la Chapelle ?", ['bruegel', 'breughel', 'brueghel']],
  ["Quel architecte de travers a posé un géant au-dessus des Marolles ?", ['poelaert', 'polaert']],
  ["Avant la BD, que vendait-on chez Waucquez ?", ['tissu', 'etoffe']],
  ["Au XVIe siècle, on ne se battait plus dans la tour Noire. On y faisait quoi ?", ['boi', 'taverne', 'bier', 'verre', 'boire', 'picol']],
];
sql += 'truncate sk.riddles restart identity;\ninsert into sk.riddles(q,a) values\n' + RIDDLES.map(([a, b]) => `(${q(a)},array[${b.map(q).join(',')}])`).join(',\n') + ';\n';
sql += 'insert into sk.songs(ref,artist,title,year,fr,at,aa) values\n' + MUSIQUE.map(m => `(${m[0]},${q(m[1])},${q(m[2])},${m[3]},${m[4]},${arr(ALIAS[m[0]]?.[0])},${arr(ALIAS[m[0]]?.[1])})`).join(',\n') + '\non conflict(ref) do update set artist=excluded.artist,title=excluded.title,year=excluded.year,fr=excluded.fr,at=excluded.at,aa=excluded.aa;\n';
sql += 'insert into sk.faces(txt) values\n' + FACE.map(t => `(${q(t)})`).join(',\n') + '\non conflict(txt) do nothing;\n';
sql += 'insert into sk.gages(media,txt) values\n' + GAGES.map(d => `(${q(d[0])},${q(d[1])})`).join(',\n') + '\non conflict(txt) do nothing;\n';
sql += 'insert into sk.defis(media,txt) values\n' + DEFIS.map(d => `(${q(d[0])},${q(d[1])})`).join(',\n') + '\non conflict(txt) do update set media=excluded.media;\n';
writeFileSync(new URL('../site/extras.js', import.meta.url), '// Fichier généré par outils/construire.mjs\nexport const ECLAIRS=' + JSON.stringify(ECLAIRS) + ';\nexport const SONO=' + JSON.stringify(SONO) + ';\n');
writeFileSync(new URL('../supabase/03_donnees.sql', import.meta.url), sql);

// Contour de jeu dessiné autour du centre (le « Pentagone » simplifié)
const CONTOUR = [[4.3432, 50.8528], [4.3462, 50.8551], [4.3530, 50.8556], [4.3615, 50.8544], [4.3668, 50.8531], [4.3692, 50.8492], [4.3690, 50.8428], [4.3650, 50.8398], [4.3605, 50.8368], [4.3555, 50.8348], [4.3470, 50.8339], [4.3414, 50.8352], [4.3418, 50.8400], [4.3428, 50.8450], [4.3408, 50.8490]];
const K = Math.cos(50.845 * Math.PI / 180), X = p => [p[0] * K * 1e4, p[1] * 1e4], U = p => [+(p[0] / K / 1e4).toFixed(6), +(p[1] / 1e4).toFixed(6)];
const clip = (poly, edge) => { // Sutherland-Hodgman : garde la partie de poly dans la cellule convexe
  let out = poly;
  const area = edge.reduce((s, p, i) => { const n = edge[(i + 1) % edge.length]; return s + p[0] * n[1] - n[0] * p[1]; }, 0);
  if (area < 0) edge = [...edge].reverse();
  for (let i = 0; i < edge.length; i++) {
    const a = edge[i], b = edge[(i + 1) % edge.length], ins = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0;
    const inp = out; out = [];
    for (let j = 0; j < inp.length; j++) {
      const p = inp[j], r = inp[(j + 1) % inp.length], ip = ins(p), ir = ins(r);
      if (ip) out.push(p);
      if (ip !== ir) { const d1 = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), d2 = (b[0] - a[0]) * (r[1] - a[1]) - (b[1] - a[1]) * (r[0] - a[0]); const t = d1 / (d1 - d2); out.push([p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t]); }
    }
  }
  return out;
};
const pts = LIEUX.map(l => X([l.lng, l.lat])), C = CONTOUR.map(X);
const vor = Delaunay.from(pts).voronoi([4.32 * K * 1e4, 50.82e4, 4.39 * K * 1e4, 50.87e4]);
const cells = {};
LIEUX.forEach((l, i) => { const cell = vor.cellPolygon(i).slice(0, -1).map(p => [...p]); const r = clip(C, cell).map(U); r.push(r[0]); cells[l.id] = r; });
const pub = LIEUX.map(({ quiz, ...l }) => ({ ...l, plus: PLUS[l.id].plus, bord: cells[l.id] }));
writeFileSync(new URL('../site/lieux.js', import.meta.url), '// Fichier généré par outils/construire.mjs\nexport const LIEUX=' + JSON.stringify(pub) + ';\nexport const DEVISES=' + JSON.stringify(DEVISES) + ';\nexport const CONTOUR=' + JSON.stringify([...CONTOUR, CONTOUR[0]]) + ';\n');
console.log('ok', LIEUX.length, 'secteurs,', Object.values(PLUS).flatMap(l => l.quiz).length, 'questions,', Object.values(cells).map(c => c.length).join(','));
