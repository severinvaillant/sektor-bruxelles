# SEKTOR Bruxelles

Grand jeu de conquête en équipes dans le centre de Bruxelles : secteurs à capturer au GPS, défis de rue, blind tests, duels et visite guidée.

- `site/` : l'app (téléphones et console du maître du jeu), publiée par Netlify à chaque envoi sur `main`
- `supabase/` : base de données et règles du jeu (exécuter 01, 02 puis 03), et la fonction `informateur`
- `data/` : lieux, fiches de visite, défis et blind test, à modifier ici
- `outils/construire.mjs` : régénère `site/lieux.js`, `site/extras.js` et `supabase/03_donnees.sql` depuis `data/` (nécessite `d3-delaunay`)

La clé Mistral est facultative. Elle se range dans les secrets des fonctions Supabase sous le nom `MISTRAL_API_KEY`, jamais dans ce dépôt.

Carte : © OpenStreetMap, OpenMapTiles, OpenFreeMap. Textes rédigés d'après Wikipédia (CC BY-SA) et la Régie des Bâtiments. Extraits musicaux : iTunes. Audioguide : voix de synthèse Piper, modèle français entraîné sur le corpus SIWIS (CC BY 4.0).
