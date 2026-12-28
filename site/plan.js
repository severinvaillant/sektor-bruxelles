// La carte : fond OpenStreetMap (tuiles OpenFreeMap) redessiné dans le style du jeu, secteurs et marqueurs par-dessus.
import { LIEUX, L, emb, niv, el, h, IC } from './commun.js';
import { CONTOUR } from './lieux.js';

const C = { sol: '#E3E8F3', bati: '#CBD3E6', batiB: '#AFBAD4', parc: '#B5DDB9', eau: '#8FC0EE', rue: '#FFFFFF', bord: '#A3AECB', rail: '#8590B0', txt: '#3A4569' };
const larg = (a, b, c) => ['interpolate', ['exponential', 1.6], ['zoom'], 12, a, 15, b, 18, c];
const src = { source: 'osm' };
const STYLE = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: { osm: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
  layers: [
    { id: 'sol', type: 'background', paint: { 'background-color': C.sol } },
    { id: 'parc', type: 'fill', ...src, 'source-layer': 'park', paint: { 'fill-color': C.parc, 'fill-opacity': .5 } },
    { id: 'vert', type: 'fill', ...src, 'source-layer': 'landcover', filter: ['in', ['get', 'class'], ['literal', ['grass', 'wood']]], paint: { 'fill-color': C.parc } },
    { id: 'eau', type: 'fill', ...src, 'source-layer': 'water', paint: { 'fill-color': C.eau } },
    { id: 'place', type: 'fill', ...src, 'source-layer': 'transportation', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': '#F6F8FC' } },
    { id: 'rail', type: 'line', ...src, 'source-layer': 'transportation', filter: ['in', ['get', 'class'], ['literal', ['rail', 'transit']]], paint: { 'line-color': C.rail, 'line-width': larg(.4, 1, 2), 'line-dasharray': [3, 2] } },
    { id: 'rue-bord', type: 'line', ...src, 'source-layer': 'transportation', filter: ['all', ['==', ['geometry-type'], 'LineString'], ['in', ['get', 'class'], ['literal', ['primary', 'secondary', 'tertiary', 'trunk', 'motorway', 'minor', 'service']]], ['!=', ['get', 'brunnel'], 'tunnel']], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.bord, 'line-width': ['match', ['get', 'class'], ['primary', 'secondary', 'trunk', 'motorway'], 1, 1] } },
    { id: 'rue', type: 'line', ...src, 'source-layer': 'transportation', filter: ['all', ['==', ['geometry-type'], 'LineString'], ['in', ['get', 'class'], ['literal', ['minor', 'service', 'tertiary']]], ['!=', ['get', 'brunnel'], 'tunnel']], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.rue, 'line-width': larg(.6, 3, 16) } },
    { id: 'pieton', type: 'line', ...src, 'source-layer': 'transportation', filter: ['all', ['==', ['geometry-type'], 'LineString'], ['==', ['get', 'class'], 'path']], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#F8FAFD', 'line-width': larg(.3, 1.6, 8) } },
    { id: 'axe', type: 'line', ...src, 'source-layer': 'transportation', filter: ['all', ['==', ['geometry-type'], 'LineString'], ['in', ['get', 'class'], ['literal', ['primary', 'secondary', 'trunk', 'motorway']]], ['!=', ['get', 'brunnel'], 'tunnel']], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.rue, 'line-width': larg(1.5, 6, 24) } },
    { id: 'bati', type: 'fill', ...src, 'source-layer': 'building', minzoom: 13, paint: { 'fill-color': C.bati, 'fill-outline-color': C.batiB } },
    { id: 'bati3d', type: 'fill-extrusion', ...src, 'source-layer': 'building', minzoom: 14, layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': C.bati, 'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 8], 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0], 'fill-extrusion-opacity': .85 } },
    { id: 'nom-rue', type: 'symbol', ...src, 'source-layer': 'transportation_name', minzoom: 15, layout: { 'symbol-placement': 'line', 'text-field': ['coalesce', ['get', 'name:fr'], ['get', 'name']], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 15, 10, 18, 14] }, paint: { 'text-color': C.txt, 'text-halo-color': '#fff', 'text-halo-width': 1.4 } },
  ],
};

export function creerCarte(cible, { surSecteur, surCarte } = {}) {
  const map = new maplibregl.Map({ container: cible, style: STYLE, center: [4.3545, 50.8462], zoom: 13.9, minZoom: 12.5, maxZoom: 18.5, maxBounds: [[4.28, 50.80], [4.43, 50.89]], attributionControl: { compact: true }, pitchWithRotate: false, touchPitch: false });
  map.touchZoomRotate.disableRotation?.();
  const mq = {}, gens = {}, caisses = {}; let moi = null, zonesA = null, pret = false, attente = null, d3 = false;
  const geo = (etat, teams) => ({ type: 'FeatureCollection', features: LIEUX.map(l => { const s = etat?.[l.id], t = s?.t && teams?.find(x => x.id === s.t); return { type: 'Feature', properties: { id: l.id, c: t ? t.color : '#8D98B8', o: s && s.a === false ? .1 : t ? .2 + .11 * s.l : .06, hors: s?.a === false ? 1 : 0 }, geometry: { type: 'Polygon', coordinates: [l.bord] } }; }) });

  const poser = () => {
    if (pret) return; pret = true;
    const monde = [[4.1, 50.7], [4.6, 50.7], [4.6, 51], [4.1, 51], [4.1, 50.7]];
    map.addSource('sec', { type: 'geojson', data: geo() });
    map.addSource('hors', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [monde, CONTOUR] } } });
    map.addLayer({ id: 'hors', type: 'fill', source: 'hors', paint: { 'fill-color': '#0A1230', 'fill-opacity': .22 } });
    map.addLayer({ id: 'sec', type: 'fill', source: 'sec', paint: { 'fill-color': ['get', 'c'], 'fill-opacity': ['get', 'o'] } });
    map.addLayer({ id: 'sec-bord', type: 'line', source: 'sec', layout: { 'line-join': 'round' }, paint: { 'line-color': '#0A1230', 'line-width': 1.6, 'line-dasharray': [3, 2], 'line-opacity': .7 } });
    map.addSource('zones', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({ id: 'zones', type: 'fill', source: 'zones', paint: { 'fill-color': ['get', 'c'], 'fill-opacity': .26 } });
    map.addLayer({ id: 'zones-bord', type: 'line', source: 'zones', paint: { 'line-color': ['get', 'c'], 'line-width': 3, 'line-dasharray': [1.5, 1.5] } });
    map.addSource('trace', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({ id: 'trace', type: 'line', source: 'trace', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'c'], 'line-width': 5 } });
    if (attente) api.secteurs(...attente); if (zonesA) api.zones(...zonesA);
  };
  // Le fond peut manquer (réseau) : les secteurs doivent s'afficher quand même.
  map.on('styledata', () => { if (map.isStyleLoaded() || map.getLayer('sol')) try { poser(); } catch { pret = false; } });
  map.on('error', () => { });
  map.on('click', e => { surCarte?.(e.lngLat.lat, e.lngLat.lng); });

  for (const l of LIEUX) {
    const d = el(`<div class="mq" role="button" aria-label="${h(l.nom)}"><div class="rond"></div><div class="nv"></div><div class="pl">${h(l.court)}</div></div>`);
    d.onclick = e => { e.stopPropagation(); surSecteur?.(l.id); };
    mq[l.id] = d; new maplibregl.Marker({ element: d, anchor: 'center' }).setLngLat([l.lng, l.lat]).addTo(map);
  }
  const taille = () => { const z = map.getZoom(); for (const d of Object.values(mq)) $pl(d).style.display = z < 14.3 ? 'none' : ''; };
  const $pl = d => d.querySelector('.pl');
  map.on('zoom', taille); taille();

  const api = {
    map,
    secteurs(etat, teams) {
      attente = [etat, teams];
      for (const l of LIEUX) {
        const s = etat[l.id], t = teams.find(x => x.id === s.t), d = mq[l.id], cle = JSON.stringify([s, t?.color]);
        if (d.dataset.k === cle) continue; d.dataset.k = cle;
        d.classList.toggle('hors', s.a === false && l.qg == null);
        d.querySelector('.rond').innerHTML = (t ? emb(t) : '<span style="font:700 18px BC;color:#5A6483">?</span>') + (s.sh ? '<span class="sh"></span>' : '') + (s.m ? '<span class="mi"></span>' : '');
        d.querySelector('.nv').innerHTML = t ? (l.qg != null ? '' : niv(s.l, t.color)) : '';
      }
      if (pret) map.getSource('sec')?.setData(geo(etat, teams));
    },
    moi(lat, lng) { if (!moi) moi = new maplibregl.Marker({ element: el('<div class="moi"></div>') }).setLngLat([lng, lat]).addTo(map); else moi.setLngLat([lng, lat]); },
    // Où rôdent les ennemis : des disques d'environ 200 m, décalés au hasard par le serveur
    zones(liste, teams) {
      zonesA = [liste, teams]; if (!pret) return;
      map.getSource('zones')?.setData({ type: 'FeatureCollection', features: liste.map(z => ({ type: 'Feature', properties: { c: teams.find(t => t.id === z.t)?.color || '#000' }, geometry: { type: 'Polygon', coordinates: [Array.from({ length: 41 }, (_, i) => { const a = i / 40 * 2 * Math.PI; return [z.lng + Math.cos(a) * 210 / 70230, z.lat + Math.sin(a) * 210 / 111195]; })] } })) });
    },
    gens(liste, teams) {
      const vus = new Set();
      for (const p of liste) {
        vus.add(p.id); const t = teams.find(x => x.id === p.t);
        if (!gens[p.id]) gens[p.id] = new maplibregl.Marker({ element: el(`<div class="lui">${t ? emb(t) : '<span class="moi" style="background:#0A1230"></span>'}<span class="n">${h(p.n)}</span></div>`), anchor: 'top' }).setLngLat([p.lng, p.lat]).addTo(map);
        const e = gens[p.id].setLngLat([p.lng, p.lat]).getElement(); e.style.opacity = p.age > 90 ? .45 : 1; e.classList.toggle('dore', !!p.pr);
      }
      for (const k of Object.keys(gens)) if (!vus.has(+k)) { gens[k].remove(); delete gens[k]; }
    },
    caisses(liste, clic) {
      const vus = new Set();
      for (const c of liste) { vus.add(c.id); if (!caisses[c.id]) { const d = el(`<div class="caisse ${c.pr ? 'praline' : ''}" role="button" aria-label="${h(c.label)}">${c.pr ? IC.praline : IC.caisse}</div>`); d.onclick = e => { e.stopPropagation(); clic?.(c.id); }; caisses[c.id] = new maplibregl.Marker({ element: d }).setLngLat([c.lng, c.lat]).addTo(map); } }
      for (const k of Object.keys(caisses)) if (!vus.has(+k)) { caisses[k].remove(); delete caisses[k]; }
    },
    cacherMoi() { moi?.remove(); moi = null; },
    trace(feats) { map.getSource('trace')?.setData({ type: 'FeatureCollection', features: feats }); },
    aller(lat, lng, z = 16) { map.easeTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), z), duration: 600 }); },
    tout(bas = 30) { map.fitBounds([[4.3408, 50.8339], [4.3692, 50.8556]], { padding: { top: 24, bottom: bas, left: 12, right: 12 }, duration: 500 }); },
    relief() { d3 = !d3; try { map.setLayoutProperty('bati3d', 'visibility', d3 ? 'visible' : 'none'); } catch { } map.easeTo({ pitch: d3 ? 55 : 0, bearing: d3 ? -18 : 0, duration: 700 }); return d3; },
  };
  return api;
}
export { L };
