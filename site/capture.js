// Photo compressée, vidéo de 15 secondes, extraits musicaux.
import { $, el, plein, toast, h } from './commun.js';

export function prendrePhoto() {
  return new Promise(fin => {
    const i = el('<input type="file" accept="image/*" capture="environment" style="display:none">'); document.body.append(i);
    i.onchange = async () => { const f = i.files[0]; i.remove(); if (!f) return fin(null); try { fin(await compresser(f)); } catch { toast('Photo illisible, réessayez.', 'err'); fin(null); } };
    i.oncancel = () => { i.remove(); fin(null); };
    i.click();
  });
}
async function compresser(f) {
  const url = URL.createObjectURL(f), im = new Image(); im.src = url; await im.decode();
  let m = 1280, q = .78, d;
  do { const k = Math.min(1, m / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = im.naturalWidth * k; c.height = im.naturalHeight * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); d = c.toDataURL('image/jpeg', q); m *= .82; q -= .06; } while (d.length > 520000 && m > 400);
  URL.revokeObjectURL(url); return d;
}

const MIMES = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'];
export async function filmer(consigne) {
  const mime = window.MediaRecorder && navigator.mediaDevices?.getUserMedia && MIMES.find(m => MediaRecorder.isTypeSupported(m));
  const ouvrir = face => navigator.mediaDevices.getUserMedia({ video: { facingMode: face, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24 } }, audio: true });
  let flux = null, face = 'environment';
  if (mime) try { flux = await ouvrir(face); } catch { flux = null; }
  return new Promise(fin => {
    const p = plein(`<div class="haute"><h2>${flux ? 'Ça tourne' : 'Vidéo'}</h2><button class="quitter" data-q>Retour</button></div><p>${h(consigne)}</p>
      ${flux ? '<video playsinline muted autoplay style="width:100%;max-height:50vh;border-radius:12px;background:#000;object-fit:contain"></video><div class="chrono" style="background:var(--trait)"><i style="width:0"></i></div><div class="rang" data-b></div>' : '<p class="petit">La caméra n’est pas accessible depuis l’app. Filmez avec votre téléphone (15 secondes), envoyez la vidéo sur votre groupe, puis validez ici.</p>'}
      <button class="btn clair" data-ext>${flux ? 'J’ai filmé autrement, envoyé sur le groupe' : 'Vidéo envoyée sur le groupe'}</button>`);
    const v = $('video', p), b = $('[data-b]', p); let rec, morceaux = [], t0, timer, url;
    const stop = () => { clearInterval(timer); flux?.getTracks().forEach(t => t.stop()); if (url) URL.revokeObjectURL(url); };
    const sortir = r => { stop(); p.remove(); fin(r); };
    $('[data-q]', p).onclick = () => sortir(null); $('[data-ext]', p).onclick = () => sortir({ media: 'ext' });
    if (!flux) return;
    const pret = () => {
      v.srcObject = flux; v.muted = true; v.controls = false; v.play().catch(() => { });
      b.innerHTML = '<button class="btn clair" data-r>Retourner</button><button class="btn rouge" data-go>Filmer</button>';
      $('[data-r]', b).onclick = async () => { face = face === 'environment' ? 'user' : 'environment'; flux.getTracks().forEach(t => t.stop()); try { flux = await ouvrir(face); } catch { flux = await ouvrir('environment').catch(() => null); if (!flux) return sortir(null); } v.srcObject = flux; };
      $('[data-go]', b).onclick = demarrer;
    };
    const demarrer = () => {
      morceaux = []; rec = new MediaRecorder(flux, { mimeType: mime, videoBitsPerSecond: 900000, audioBitsPerSecond: 64000 });
      rec.ondataavailable = e => e.data.size && morceaux.push(e.data); rec.onstop = relire; rec.start(500); t0 = Date.now();
      b.innerHTML = '<button class="btn" data-stop>Couper</button>'; $('[data-stop]', b).onclick = () => rec.state === 'recording' && rec.stop();
      timer = setInterval(() => { const s = (Date.now() - t0) / 1000; $('.chrono i', p).style.width = Math.min(100, s / 15 * 100) + '%'; if (s >= 15 && rec.state === 'recording') rec.stop(); }, 100);
    };
    const relire = () => {
      clearInterval(timer); const blob = new Blob(morceaux, { type: mime.split(';')[0] }); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob);
      v.srcObject = null; v.src = url; v.muted = false; v.controls = true; v.play().catch(() => { });
      b.innerHTML = '<button class="btn clair" data-re>Refaire</button><button class="btn vert" data-ok>Envoyer</button>';
      $('[data-re]', b).onclick = () => { v.removeAttribute('src'); $('.chrono i', p).style.width = 0; pret(); };
      $('[data-ok]', b).onclick = () => { if (blob.size > 4300000) return toast('Vidéo trop lourde : refaites-la un peu plus courte.', 'err'); const r = new FileReader(); r.onload = () => sortir({ media: 'video', data: r.result }); r.readAsDataURL(blob); };
    };
    pret();
  });
}

// Extrait officiel de 30 secondes (iTunes). Aucun fichier musical n'est stocké dans le jeu.
const cache = {};
export async function extrait(ref) {
  if (cache[ref]) return cache[ref];
  const u = `https://itunes.apple.com/lookup?country=FR&id=${ref}`; let d;
  try { d = await fetch(u, { signal: AbortSignal.timeout(8000) }).then(r => r.json()); }
  catch { d = await new Promise((ok, no) => { const k = '_it' + ref, s = document.createElement('script'); window[k] = x => { ok(x); s.remove(); delete window[k]; }; s.onerror = no; s.src = u + '&callback=' + k; document.head.append(s); setTimeout(no, 8000); }); }
  const p = d.results?.[0]?.previewUrl; if (!p) throw new Error('extrait'); return cache[ref] = p;
}
let lecteur;
export const couper = () => { lecteur?.pause(); };
export async function jouer(ref) { const src = await extrait(ref); lecteur ??= new Audio(); if (lecteur.src !== src) lecteur.src = src; lecteur.currentTime = 0; await lecteur.play(); return lecteur; }

// Écran de blind test. repondre(i) → {ok, right|message}. Renvoie le résultat, ou null si l'on quitte.
export function blindtest(ref, choix, titre, repondre) {
  return new Promise(fin => {
    const p = plein(`<div class="haute"><h2>${h(titre)}</h2><button class="quitter" data-q>Quitter</button></div><button class="btn" data-play>Écouter l’extrait</button><div class="chrono" style="background:var(--trait)"><i style="width:0"></i></div><div class="choix">${choix.map((c, i) => `<button data-i="${i}">${h(c)}</button>`).join('')}</div><p class="petit" data-m>Une seule réponse. Montez le son ou partagez les écouteurs.</p>`);
    extrait(ref).catch(() => { }); let a, fini = false;
    const maj = () => { if (!p.isConnected) return; if (a) $('.chrono i', p).style.width = (a.currentTime / (a.duration || 30) * 100) + '%'; requestAnimationFrame(maj); }; maj();
    const sortir = r => { couper(); p.remove(); fin(r); };
    $('[data-q]', p).onclick = () => sortir(null);
    $('[data-play]', p).onclick = async () => { const b = $('[data-play]', p); b.textContent = 'Chargement…'; try { a = await jouer(ref); b.textContent = 'Réécouter'; } catch { b.textContent = 'Réessayer'; $('[data-m]', p).textContent = 'L’extrait ne se charge pas. Vérifiez le réseau, ou quittez : la mission n’est pas perdue.'; } };
    $('.choix', p).onclick = async e => {
      const b = e.target.closest('[data-i]'); if (!b || fini) return; fini = true; b.style.opacity = .6;
      const r = await repondre(+b.dataset.i); b.style.opacity = '';
      if (!r || r.error) { fini = false; $('[data-m]', p).textContent = r?.error || 'Réseau capricieux, réessayez.'; $('[data-m]', p).className = 'err'; return; }
      b.classList.add(r.ok ? 'bon' : 'mauvais');
      if (!r.ok) for (const x of p.querySelectorAll('[data-i]')) if (x.textContent === r.right || +x.dataset.i === r.right) x.classList.add('bon');
      setTimeout(() => sortir(r), 1700);
    };
  });
}
