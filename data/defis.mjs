// Défis de rue. media : 'photo' ou 'video' (15 secondes maximum).
// Règle affichée dans l'app : on demande l'accord des gens avant de filmer, et jamais d'enfants.
export const DEFIS = [
  // Avec des inconnus
  ['video', "Faites chanter un refrain de Stromae, l'enfant du pays, à quelqu'un que vous ne connaissez pas."],
  ['video', "Fredonnez un classique du rock à un passant, sans les paroles. Il doit trouver le titre."],
  ['video', "Demandez à un inconnu la chanson de ses 15 ans, et chantez-en un bout avec lui."],
  ['video', "Demandez le chemin de Manneken-Pis… en chantant. La réponse compte aussi."],
  ['video', "Faites dire à un passant le nom de votre équipe, suivi de « sont les plus forts », avec conviction."],
  ['video', "Apprenez un mot de bruxellois auprès de quelqu'un d'ici, et faites-lui répéter la définition."],
  ['video', "Interview express, micro imaginaire en main : « Si Bruxelles était une chanson, ce serait laquelle ? »"],
  ['video', "Lancez un « We Will Rock You » (boum, boum, clap) et embarquez au moins deux inconnus."],
  ['video', "Trouvez quelqu'un qui dit « santé » dans une langue qu'aucun de vous ne parle."],
  ['video', "Pierre-feuille-ciseaux contre un inconnu, commenté comme une finale de Coupe du monde."],
  ['photo', "Posez avec quelqu'un qui porte la couleur de votre équipe. Il doit tenir la pose héroïque avec vous."],
  ['photo', "Collectez cinq « tape m'en cinq » d'inconnus, et immortalisez le cinquième."],
  ['photo', "Faites-vous prendre en photo par un inconnu, à qui vous laissez toute la direction artistique."],
  ['photo', "Trouvez un Bruxellois et votez avec lui, main levée, pour la meilleure baraque à frites. Notez son nom."],
  ['photo', "Convainquez un commerçant de poser derrière son comptoir avec l'un de vous en nouvel employé."],
  ['photo', "Formez une fausse photo de famille avec au moins deux inconnus. Air gêné obligatoire."],
  // Musique
  ['video', "Solo d'air guitar à genoux. Quinze secondes, aucune retenue."],
  ['video', "Playback intégral du refrain de « Bohemian Rhapsody », chacun sa voix."],
  ['video', "Slow dramatique au milieu de la place, sur une chanson de variété que vous chantez vous-mêmes."],
  ['video', "« Alexandrie Alexandra » avec les bras. Synchronisation exigée."],
  ['video', "Refaites l'intro de « Seven Nation Army » avec la bouche et du mobilier urbain (sans rien abîmer)."],
  ['video', "Démarche « Stayin' Alive » sur vingt mètres, sans jamais rire."],
  ['photo', "Recréez une pochette d'album célèbre. Le maître du jeu doit la reconnaître sans indice."],
  ['photo', "Photo de presse d'un groupe de rock des années 70 en tournée mondiale. Personne ne sourit."],
  ['photo', "Affiche d'un duo de variété des années 80 : regards au loin, mains sur l'épaule."],
  // Comédie
  ['video', "Journal télévisé en direct : vous annoncez une nouvelle absurde sur ce lieu, l'autre est le témoin bouleversé."],
  ['video', "Pub de 15 secondes pour la frite belge, façon parfum de luxe."],
  ['video', "Visite guidée entièrement fausse du monument le plus proche. Trois faits inventés, ton très sérieux."],
  ['video', "Demande en mariage ratée, version telenovela."],
  ['video', "Scène d'adieu sur un quai de gare. Il n'y a pas de quai de gare."],
  ['video', "Commentez comme un documentaire animalier votre coéquipier dans son milieu naturel."],
  ['video', "Rejouez une scène de film culte en moins de quinze secondes. Le maître du jeu doit trouver le titre."],
  ['photo', "Perspective forcée : l'un de vous tient l'autre dans la paume de sa main."],
  ['photo', "Statue vivante : trouvez une statue et complétez l'œuvre."],
  ['photo', "Photo d'un crime parfait : la victime, le suspect et une gaufre."],
  ['photo', "Mannequin challenge : une scène de panique, totalement figée."],
  ['photo', "Le selfie le plus gênant possible devant le lieu le plus majestueux possible."],
  // Belgitude
  ['video', "Commandez (ou faites semblant de commander) des frites en néerlandais, avec la sauce."],
  ['video', "Prononcez « Sint-Katelijneplein » trois fois de suite, puis faites-vous corriger par quelqu'un d'ici."],
  ['photo', "Trouvez une fresque ou un détail de BD et prolongez l'histoire avec vos corps."],
  ['photo', "Dénichez une plaque de rue bilingue drôle, et illustrez-la."],
  ['photo', "Le plus beau compromis à la belge : vous n'êtes d'accord sur rien, et ça doit se voir."],
];

// Défis éclairs proposés au maître du jeu (toutes les équipes en même temps)
export const ECLAIRS = [
  ['Pyramide', 'Première équipe à envoyer sur le groupe une photo d’elle avec six inconnus (au moins).', 60, 10],
  ['Karaoké sauvage', 'Meilleure vidéo d’un refrain des années 80 chanté dans la rue. Le maître du jeu tranche.', 60, 12],
  ['La pochette', 'Meilleure recréation d’une pochette d’album célèbre, envoyée sur le groupe.', 50, 12],
  ['Chasse à la BD', 'Première équipe à photographier un héros de bande dessinée dans la rue.', 40, 12],
  ['Polyglotte', 'Faites dire « Joyeuse année » dans le plus de langues différentes, par des inconnus.', 60, 15],
  ['Mot de passe', 'Première équipe à venir murmurer « schieven architek » à l’oreille du maître du jeu.', 60, 15],
  ['Offrande', 'Première équipe à apporter au maître du jeu quelque chose de comestible et de belge.', 70, 15],
  ['Haute couture', 'Meilleur costume de Manneken-Pis, fait uniquement avec ce que vous avez sur vous.', 50, 10],
  ['Chorégraphie', 'Meilleure chorégraphie de quinze secondes sur un tube d’ABBA.', 50, 12],
  ['Silence', 'Plus un mot dans l’équipe pendant 5 minutes. Le maître du jeu peut appeler n’importe qui.', 40, 5],
];
