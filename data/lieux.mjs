// SEKTOR Bruxelles : les 20 secteurs, leurs fiches de visite, leurs missions photo et leurs questions.
// Coordonnées : Wikidata / Wikipédia (CC). Textes rédigés d'après Wikipédia FR, la Régie des Bâtiments et la Ville de Bruxelles.
// `quiz` : la bonne réponse est toujours la première ; elle est mélangée et reste côté serveur.
export const LIEUX = [
{ id:'grand-place', nom:'Grand-Place', nl:'Grote Markt', court:'Grand-Place', lat:50.84671, lng:4.35254, zone:'coeur',
  titre:'La place qui a brûlé puis tout reconstruit',
  texte:[
   "En août 1695, l'armée de Louis XIV, commandée par le maréchal de Villeroy, bombarde Bruxelles. Les maisons de la place, dont certaines encore en bois, partent en fumée. L'hôtel de ville, lui, garde sa façade et sa tour, et pour cause : les artilleurs s'en servaient comme point de repère pour viser le reste.",
   "Les corporations (brasseurs, bouchers, boulangers…) reconstruisent tout en pierre, en rivalisant de dorures. C'est ce décor, largement restauré à la fin du XIXe siècle sous le bourgmestre Charles Buls, que l'UNESCO a classé en 1998."],
  anecdote:"L'hôtel de ville est bancal : dix travées à gauche de la tour, sept à droite. On raconte que l'architecte se serait jeté du sommet en s'en apercevant. C'est faux : les deux ailes ont été bâties à des décennies d'écart, par des architectes différents.",
  reperer:"Au n° 9, la maison du Cygne : le Parti ouvrier belge y a tenu son congrès fondateur en 1885. Et tout en haut de la flèche, saint Michel terrassant le dragon.",
  photos:["Reconstituez une statue dorée de corporation : pose figée, métier reconnaissable, façades en fond.","Prouvez que l'hôtel de ville est bancal : une photo où l'on voit les deux ailes, avec vos bras qui en montrent la différence."],
  quiz:[
   {q:"Pourquoi la tour de l'hôtel de ville a-t-elle survécu au bombardement de 1695 ?",c:["Elle servait de repère aux artilleurs","Elle était protégée par un traité de paix","Elle était couverte de plaques de plomb","Elle n'était pas encore construite alors"]},
   {q:"Quel parti a tenu son congrès fondateur à la maison du Cygne en 1885 ?",c:["Le Parti ouvrier belge","Le Parti libéral belge","Le Parti communiste français","Le Parti catholique flamand"]}] },

{ id:'manneken', nom:'Manneken-Pis', nl:'Stoofstraat', court:'Manneken', lat:50.84498, lng:4.34999, zone:'coeur',
  titre:'55,5 centimètres de mauvaise conduite',
  texte:[
   "Tout ce monde pour une statuette de 55,5 cm. Une fontaine de ce nom existait déjà au XVe siècle et servait vraiment à distribuer l'eau du quartier. Le bronze actuel a été commandé en 1619 au sculpteur Jérôme Duquesnoy l'Ancien.",
   "Celui que vous voyez est une copie, en place depuis 1965. L'original est à l'abri au musée de la Ville, dans la Maison du Roi, sur la Grand-Place."],
  anecdote:"En 1747, des soldats français tentent de voler le petit bonhomme. Pour calmer la ville, Louis XV lui offre un habit de gentilhomme et le décore de la croix de Saint-Louis. En 1817, un repris de justice le vole pour de bon : la statue est brisée en onze morceaux.",
  reperer:"Est-il habillé aujourd'hui ? Sa garde-robe est immense et il change souvent de tenue.",
  photos:["Rejouez la scène avec une bouteille d'eau (bien fermée, on reste corrects) et la statue en arrière-plan.","Créez le prochain costume de Manneken-Pis avec ce que vous avez sur vous, et faites-le porter à l'un de vous devant la fontaine."],
  quiz:[
   {q:"Que reçoit Manneken-Pis de Louis XV en 1747, après une tentative de vol ?",c:["Un habit de gentilhomme","Une fontaine en marbre rose","Une garde de douze soldats","Une couronne en argent massif"]},
   {q:"Où se trouve la statue originale ?",c:["Au musée de la Ville, sur la Grand-Place","Au palais royal, dans la salle du trône","Au musée du Louvre, à Paris, depuis 1817","Dans la crypte de la cathédrale"]}] },

{ id:'bourse', nom:'Place de la Bourse', nl:'Beursplein', court:'Bourse', lat:50.84824, lng:4.34956, zone:'coeur',
  titre:'Un temple de l\'argent posé sur une rivière',
  texte:[
   "Le palais a été élevé entre 1868 et 1873 par Léon Suys, au moment où Bruxelles enterrait sa rivière, la Senne. Insalubre et sujette aux crues, elle a été voûtée de 1867 à 1871 pour faire place aux grands boulevards, dans le goût parisien.",
   "La Bourse elle-même avait été fondée en 1801 par un décret de Napoléon Bonaparte. Pendant des décennies, elle a déménagé de local en local avant d'obtenir ce palais."],
  anecdote:"Vous marchez sur une rivière. Pas une métaphore : la Senne traversait le centre à ciel ouvert, avec ses îles, ses moulins et ses odeurs.",
  musique:"À deux pas, sur le boulevard Anspach, l'Ancienne Belgique est la salle de concert mythique de la ville. En 1955, un certain Jacques Brel y jouait… en première partie.",
  reperer:"Les deux lions de l'escalier. L'un dresse la tête, l'autre la baisse : la hausse et la baisse des cours.",
  photos:["Krach boursier : mimez la panique totale de traders sur les marches ou devant le palais.","Un lion de la Bourse et sa parfaite imitation humaine, côte à côte."],
  quiz:[
   {q:"Quelle rivière coule, cachée, sous les boulevards du centre ?",c:["La Senne","La Dyle","L'Escaut","La Meuse"]},
   {q:"Qui a fondé la Bourse de Bruxelles, en 1801 ?",c:["Napoléon Bonaparte","Léopold Ier","Charles Buls","Guillaume d'Orange"]}] },

{ id:'saint-gery', nom:'Halles Saint-Géry', nl:'Sint-Gorikshallen', court:'Saint-Géry', lat:50.84798, lng:4.34731, zone:'faubourg',
  titre:'L\'île où Bruxelles est née',
  texte:[
   "Ici, il y avait une île : la plus grande de la Senne. La tradition y place une chapelle fondée vers 580 par saint Géry, évêque de Cambrai, puis, au Xe siècle, la forteresse des ducs qui marque la naissance de la ville. Aucun vestige n'en a été retrouvé.",
   "L'église gothique du lieu est rasée à la fin du XVIIIe siècle, sous le régime français. Le marché couvert en brique et en métal, de style néo-Renaissance flamande, ouvre en 1882. Il ferme en 1977 et revit depuis 1999 comme lieu d'exposition."],
  anecdote:"À deux pas, au coin de la rue des Chartreux, un chien de bronze lève la patte contre une borne : le Zinneke de Tom Frantzen. En 2015, une voiture l'a percuté ; il a passé quelques semaines en « convalescence » dans l'atelier de son sculpteur.",
  reperer:"À l'intérieur des halles, une fontaine surmontée d'un obélisque daté de 1767, récupérée dans la cour de l'abbaye de Grimbergen.",
  photos:["Trouvez le Zinneke (rue des Chartreux) et ajoutez un membre à la famille : même pose, même borne.","Naufragés sur l'île Saint-Géry : une photo de survie dramatique devant les halles."],
  quiz:[
   {q:"D'où vient la fontaine à obélisque des halles ?",c:["De l'abbaye de Grimbergen","Du château de Versailles","Du parc de Bruxelles","De l'hôtel de ville de Gand"]},
   {q:"Qu'était cet endroit au Moyen Âge ?",c:["Une île de la Senne","Un cimetière royal","Une colline fortifiée","Un port maritime"]}] },

{ id:'sainte-catherine', nom:'Place Sainte-Catherine', nl:'Sint-Katelijneplein', court:'Ste-Catherine', lat:50.85061, lng:4.34774, zone:'faubourg', qg:0,
  titre:'Une église les pieds dans l\'ancien port',
  texte:[
   "Difficile à croire, mais des bateaux accostaient ici. L'église Sainte-Catherine a été construite entre 1854 et 1874 sur un bassin comblé du port de Bruxelles. Juste à côté, le Marché aux Poissons (le « Vismet ») occupe un autre bassin, et ses quais ont gardé leurs noms : Briques, Bois à Brûler.",
   "De l'église précédente, il ne reste que la tour baroque, isolée sur la place. Son horloge à quatre cadrans, posée en 1745, indiquait les départs des barques pour Vilvorde, Malines et Anvers."],
  anecdote:"Derrière l'église, la tour Noire est un morceau de la première enceinte, du XIIIe siècle. Au XVIe siècle, c'était une taverne : « In de Toren ». Le bourgmestre Charles Buls l'a sauvée de la démolition en 1888.",
  reperer:"La tour Noire, coincée au milieu d'un hôtel moderne. On la rate facilement.",
  photos:["Retrouvez la tour Noire et défendez-la comme si l'ennemi arrivait.","Bateau à l'approche : formez une barque humaine sur l'ancien port."],
  quiz:[
   {q:"Sur quoi l'église Sainte-Catherine a-t-elle été bâtie ?",c:["Un bassin du port","Une ancienne prison","Un champ de bataille","Une carrière de pierre"]},
   {q:"Que devient la tour Noire au XVIe siècle ?",c:["Une taverne","Une poudrière","Un pigeonnier","Un phare"]}] },

{ id:'beguinage', nom:'Place du Béguinage', nl:'Begijnhof', court:'Béguinage', lat:50.85270, lng:4.35060, zone:'faubourg',
  titre:'La ville dans la ville, tenue par des femmes',
  texte:[
   "En 1252, l'évêque de Cambrai autorise les béguines à bâtir ici un vaste enclos. Ces femmes vivaient en communauté, chacune dans sa maison, avec leur blanchisserie, leur moulin sur la Senne et leur hôpital.",
   "L'enclos a disparu, l'église est restée. La gothique a été pillée par les calvinistes en 1579 ; la première pierre de celle-ci, une merveille baroque, date de 1657."],
  anecdote:"En 2000, un incendie ravage la charpente. L'église a été restaurée et elle est aujourd'hui connue pour son engagement auprès des sans-papiers, sous le nom de House of Compassion.",
  reperer:"Les volutes baroques de la façade, et le calme soudain à deux minutes des grands boulevards.",
  photos:["Le lieu est un refuge : faites une photo toute en symétrie, un de chaque côté de la façade, sans un bruit.","Trouvez l'angle où la façade paraît la plus immense par rapport à vous."],
  quiz:[
   {q:"Qui étaient les béguines ?",c:["Des femmes vivant en communauté","Des marchandes de poisson du port","Des soldates de la garde ducale","Des brodeuses de la cour d'Espagne"]},
   {q:"Qu'est-il arrivé à l'église en 2000 ?",c:["Un incendie de la charpente","Un vol de tous les vitraux","L'effondrement du clocher","Une grande inondation"]}] },

{ id:'brouckere', nom:'Place De Brouckère', nl:'De Brouckèreplein', court:'De Brouckère', lat:50.85139, lng:4.35250, zone:'faubourg',
  titre:'Le « petit Paris » des boulevards',
  texte:[
   "La place naît du grand chantier de voûtement de la Senne (1867-1871). Bruxelles s'offre alors de larges boulevards à la parisienne, bordés d'hôtels, de théâtres puis de cinémas. Elle porte le nom de Charles de Brouckère, bourgmestre et figure de la révolution de 1830.",
   "Une église se dressait encore en plein milieu, celle des Augustins. Elle a été démolie en 1893, mais sa façade a été remontée pierre par pierre à Ixelles, sur l'église de la Trinité."],
  anecdote:"L'hôtel Métropole a accueilli en 1911 le premier congrès Solvay de physique. Autour de la table : Albert Einstein, Marie Curie, Max Planck, Henri Poincaré…",
  musique:"« C'était au temps où Bruxelles bruxellait » : dans sa chanson de 1962, Jacques Brel plante justement son décor place De Brouckère, entre omnibus et crinolines.",
  reperer:"La façade du Métropole, et la perspective des boulevards qui se séparent en Y vers le nord.",
  photos:["Refaites la photo du congrès Solvay : poses sérieuses, regard de génie, moustaches bienvenues.","Tournage des années folles : une image de film muet au milieu de la place."],
  quiz:[
   {q:"Quel événement l'hôtel Métropole accueille-t-il en 1911 ?",c:["Le premier congrès Solvay","Le mariage d'Albert Ier","La signature d'un traité","Le premier festival de jazz"]},
   {q:"Qu'est devenue la façade de l'église des Augustins ?",c:["Elle a été remontée à Ixelles","Elle a été vendue à Londres","Elle a été enterrée sous la place","Elle a été intégrée au Métropole"]}] },

{ id:'monnaie', nom:'Place de la Monnaie', nl:'Muntplein', court:'Monnaie', lat:50.84972, lng:4.35333, zone:'coeur',
  titre:'L\'opéra qui a déclenché une révolution',
  texte:[
   "Le 25 août 1830, le théâtre de la Monnaie joue « La Muette de Portici », un opéra d'Auber sur un soulèvement à Naples. Un air sur l'amour sacré de la patrie électrise la salle, des spectateurs sortent en criant, et l'émeute gagne la ville. Quelques semaines plus tard, la Belgique est indépendante.",
   "La place doit son nom à l'atelier où l'on frappait la monnaie, installé ici au Moyen Âge. Le premier théâtre date de 1700 ; Napoléon jugeait que la ville en méritait un plus digne."],
  anecdote:"Un pays né d'une soirée à l'opéra : peu de nations peuvent en dire autant.",
  musique:"De 1960 à 1987, le chorégraphe Maurice Béjart a fait de la Monnaie la maison de son Ballet du XXe siècle. Son fameux « Boléro » a été créé ici même, en janvier 1961.",
  reperer:"La façade à colonnes : elle date de 1819 et a survécu à l'incendie qui a obligé Joseph Poelaert à reconstruire le reste en 1855.",
  photos:["Déclenchez la révolution : un chante, l'autre brandit le poing, le théâtre derrière.","Le grand final d'opéra : une mort interminable et très mal jouée sur la place."],
  quiz:[
   {q:"Quel opéra met le feu aux poudres le 25 août 1830 ?",c:["La Muette de Portici","Les Noces de Figaro","Le Barbier de Séville","La Flûte enchantée"]},
   {q:"D'où vient le nom de la place ?",c:["D'un atelier de frappe","D'une banque du XIXe siècle","D'un célèbre vol d'or","Du prix des places de théâtre"]}] },

{ id:'galeries', nom:'Galeries royales Saint-Hubert', nl:'Sint-Hubertusgalerijen', court:'Galeries', lat:50.84778, lng:4.35500, zone:'coeur',
  titre:'La rue sous verre',
  texte:[
   "Quand elles ouvrent en 1847, ces galeries changent l'échelle du genre : 213 mètres de long, plus de huit de large. Avant elles, les passages couverts étaient des couloirs ; ici, c'est une vraie rue. L'architecte Jean-Pierre Cluysenaar a organisé trois galeries : du Roi, de la Reine et des Princes.",
   "Le 1er mars 1896, quelques semaines après Paris, le cinématographe Lumière y donne sa première séance publique à Bruxelles."],
  anecdote:"C'est au n° 23 de la galerie de la Reine, dans la boutique familiale, que Jean Neuhaus invente la praline en 1912.",
  reperer:"Au milieu, la galerie n'est pas droite : la perspective se casse légèrement. Et tout près, au fond de l'impasse de la Fidélité, Jeanneke-Pis, la « petite sœur » installée en 1987.",
  photos:["Lèche-vitrine tragique : la vitrine de chocolats la plus belle, et votre visage le plus désespéré.","Rejouez « L'Arrivée d'un train en gare » sous la verrière, sans gêner les passants."],
  quiz:[
   {q:"Quelle gourmandise Jean Neuhaus invente-t-il ici en 1912 ?",c:["La praline","La gaufre","Le spéculoos","Le cuberdon"]},
   {q:"Quelle première bruxelloise a lieu ici le 1er mars 1896 ?",c:["Une séance de cinéma Lumière","Un défilé de haute couture","Un éclairage à l'électricité","Un concert enregistré"]}] },

{ id:'martyrs', nom:'Place des Martyrs', nl:'Martelaarsplein', court:'Martyrs', lat:50.85172, lng:4.35633, zone:'faubourg',
  titre:'Le silence à deux pas de la rue Neuve',
  texte:[
   "Tracée entre 1774 et 1776 par Claude Fisco, cette place a introduit le style néo-classique à Bruxelles. Les propriétaires devaient peindre leurs façades en gris cendre et leurs fenêtres en gris perle. Elle s'appelait alors place Saint-Michel.",
   "Pendant les combats de septembre 1830, alors que rien n'est encore gagné, on décide d'y enterrer les morts de la révolution. Plus de 460 d'entre eux reposent dans la crypte, sous le monument de Guillaume Geefs inauguré en 1838."],
  anecdote:"À quelques mètres, la rue Neuve est l'une des rues commerçantes les plus bondées du pays. Presque personne ne pousse jusqu'ici.",
  reperer:"Les noms gravés sur le marbre noir de la galerie, sous le niveau de la place. C'est un lieu de mémoire : on y joue en douceur.",
  photos:["Lieu de mémoire, photo sobre : trouvez la symétrie parfaite de la place, avec vous de dos.","Trouvez un détail sculpté que l'autre équipe ne remarquera pas, et photographiez-le en gros plan."],
  quiz:[
   {q:"Comment s'appelait la place avant 1830 ?",c:["Place Saint-Michel","Place du Marché","Place Napoléon","Place Marie-Thérèse"]},
   {q:"Qui repose dans la crypte ?",c:["Des combattants de 1830","Les ducs de Brabant","Des soldats de Waterloo","Les bourgmestres de la ville"]}] },

{ id:'bd', nom:'Centre belge de la BD', nl:'Belgisch Stripcentrum', court:'Centre BD', lat:50.85125, lng:4.36016, zone:'faubourg',
  titre:'Horta, les tissus et les Schtroumpfs',
  texte:[
   "Rue des Sables, derrière une façade discrète, se cache un bijou Art nouveau dessiné par Victor Horta en 1906. Ce n'était pas un musée mais un magasin de tissus en gros : les établissements Waucquez.",
   "Restauré de 1984 à 1989, le bâtiment a ouvert ses portes à la bande dessinée le 6 octobre 1989. Hergé, Franquin, Peyo : la Belgique y raconte sa plus célèbre industrie du rêve."],
  anecdote:"Le quartier est aussi une BD à ciel ouvert : des fresques de héros belges couvrent des pignons entiers dans tout le centre.",
  reperer:"Depuis l'entrée, le grand escalier et la lumière de la verrière : Horta voulait qu'on juge la couleur des tissus à la lumière du jour.",
  photos:["Faites une case de BD : expression exagérée, onomatopée écrite ou mimée.","Trouvez un personnage de BD dans la rue (fresque, vitrine, statue) et prenez la même pose."],
  quiz:[
   {q:"Que vendait-on dans ce bâtiment à l'origine ?",c:["Des tissus","Des jouets","Des locomotives","Des journaux"]},
   {q:"Quel architecte l'a dessiné ?",c:["Victor Horta","Joseph Poelaert","Léon Suys","Henri Beyaert"]}] },

{ id:'congres', nom:'Colonne du Congrès', nl:'Congreskolom', court:'Congrès', lat:50.85011, lng:4.36347, zone:'faubourg', qg:1,
  titre:'47 mètres pour une Constitution',
  texte:[
   "Ce n'est pas une victoire militaire que célèbre cette colonne, mais un texte : la Constitution écrite par le Congrès national de 1830-1831. Joseph Poelaert l'élève entre 1850 et 1859 en s'inspirant de la colonne Trajane, à Rome.",
   "Elle mesure 47 mètres et cache un escalier en colimaçon de 193 marches. Tout en haut, Léopold Ier, le premier roi des Belges, dans une statue de 4,70 mètres."],
  anecdote:"Léopold Ier n'était, semble-t-il, pas ravi de se voir perché là-haut : il a manqué l'inauguration, en se faisant représenter par le prince Philippe.",
  reperer:"Entre les deux lions, la flamme et la tombe du Soldat inconnu, inhumé ici en 1922. On reste à distance et on baisse d'un ton.",
  photos:["De loin et avec respect : jouez sur la perspective pour tenir la colonne entre deux doigts.","Le panorama derrière l'esplanade, avec chacun qui désigne un monument reconnu."],
  quiz:[
   {q:"Que commémore la colonne ?",c:["Le Congrès qui écrivit la Constitution","La bataille de Waterloo de 1815","Le mariage du roi Léopold Ier","L'Exposition universelle de 1958"]},
   {q:"Combien de marches compte son escalier intérieur ?",c:["193","99","251","365"]}] },

{ id:'cathedrale', nom:'Cathédrale Saints-Michel-et-Gudule', nl:'Sint-Michiel en Sint-Goedele', court:'Cathédrale', lat:50.84778, lng:4.36028, zone:'coeur',
  titre:'Presque trois siècles de chantier',
  texte:[
   "Le chœur est commencé en 1226 ; les tours ne sont terminées qu'à la fin du XVe siècle. La cathédrale est un modèle du gothique brabançon, avec deux tours de 64 mètres au sommet du Treurenberg, le « mont du chagrin ».",
   "C'est ici que se célèbrent les mariages et les funérailles de la famille royale. Pendant les combats de septembre 1830, la cloche d'alarme y a sonné sans relâche pour appeler les habitants."],
  anecdote:"Depuis 2004, un couple de faucons pèlerins revient nicher dans la tour gauche. Des caméras permettent de suivre la nichée, et les pigeons gardent leurs distances.",
  reperer:"Si vous entrez, la chaire baroque sculptée. Sinon, comptez les étages des tours et cherchez les faucons.",
  photos:["Mariage royal improvisé sur les marches (ou devant) : couple, témoin invisible et larme à l'œil.","Faucon pèlerin en approche : envol majestueux, façade en fond."],
  quiz:[
   {q:"Quels animaux nichent dans une tour depuis 2004 ?",c:["Des faucons pèlerins","Des chouettes effraies","Des cigognes blanches","Des chauves-souris"]},
   {q:"Quand commence la construction du chœur gothique ?",c:["En 1226","En 1047","En 1485","En 1695"]}] },

{ id:'parc', nom:'Parc de Bruxelles', nl:'Warandepark', court:'Parc', lat:50.84460, lng:4.36370, zone:'faubourg',
  titre:'Un champ de bataille bien taillé',
  texte:[
   "Avant d'être un parc à la française, c'était la réserve de chasse des ducs de Brabant. Les allées en patte-d'oie datent de 1776-1783 et couvrent 13 hectares, entre le palais royal et le Parlement.",
   "En septembre 1830, les troupes du prince Frédéric d'Orange s'y retranchent. Les insurgés tirent depuis les maisons alentour. Dans la nuit du 26 au 27, vers 3 heures, l'armée se retire en silence : au matin, le parc est vide et la révolution a gagné."],
  anecdote:"Des lettres mystérieuses, V.I.T.R.I.O.L., ornent un mur dans un creux du parc. Certains y voient un message des francs-maçons. En fait, c'est le reste d'une installation d'art contemporain.",
  reperer:"Le drapeau sur le palais royal, et les deux creux boisés du côté du palais.",
  photos:["Rejouez la bataille de 1830 : embuscade derrière un arbre, sans piétiner les massifs.","Vous êtes une statue du parc : trouvez un socle imaginaire et ne bougez plus."],
  quiz:[
   {q:"D'où viennent les lettres V.I.T.R.I.O.L. ?",c:["D'une installation d'art","D'un rituel des ducs de Brabant","D'une enseigne de pharmacie","D'un code de l'armée de 1830"]},
   {q:"Qui s'était retranché dans le parc en septembre 1830 ?",c:["Les troupes du prince Frédéric","Les grognards de Napoléon","Les étudiants de l'université","Les arbalétriers du Sablon"]}] },

{ id:'royale', nom:'Place Royale', nl:'Koningsplein', court:'Place Royale', lat:50.84222, lng:4.35944, zone:'coeur',
  titre:'Un palais sous vos pieds',
  texte:[
   "Pendant des siècles, le palais du Coudenberg a dominé la ville. Charles Quint y a vécu. Dans la nuit du 3 au 4 février 1731, un feu prend dans les cuisines où l'on préparait des confiseries pour le bal. Le palais brûle, et ses ruines restent là plus de quarante ans.",
   "On finit par tout niveler pour tracer cette place néo-classique, à partir de 1775. Les caves et une rue ancienne existent toujours dessous et se visitent."],
  anecdote:"À deux pas, le musée des Instruments de musique occupe l'ancien grand magasin Old England, une dentelle de fer et de verre de 1899. Il possède près de 10 000 instruments.",
  musique:"Parmi les trésors du musée, des instruments d'Adolphe Sax. L'inventeur du saxophone est belge, né à Dinant. Sans lui, pas de solo dans « Baker Street » ni dans « Careless Whisper ».",
  reperer:"Au centre, le croisé à cheval est Godefroid de Bouillon. En enfilade, au bout de la rue, la silhouette du palais de justice.",
  photos:["Godefroid de Bouillon et sa monture : l'un est le cheval, l'autre le chevalier.","Orchestre sans instruments devant la façade noire d'Old England."],
  quiz:[
   {q:"Où a pris le feu qui détruisit le palais en 1731 ?",c:["Dans les cuisines","Dans la chapelle","Dans les écuries","Dans la salle du trône"]},
   {q:"Qui est le cavalier au centre de la place ?",c:["Godefroid de Bouillon","Charles Quint","Léopold II","Charles de Lorraine"]}] },

{ id:'mont-des-arts', nom:'Mont des Arts', nl:'Kunstberg', court:'Mont des Arts', lat:50.84421, lng:4.35761, zone:'coeur',
  titre:'Le balcon de la ville basse',
  texte:[
   "Relier la ville haute, celle des rois, à la ville basse, celle des marchands : ce casse-tête a produit des centaines de projets abandonnés. Le jardin actuel, dessiné par le paysagiste René Pechère, offre l'une des plus belles vues de Bruxelles, jusqu'à la flèche de l'hôtel de ville.",
   "En contrebas, sur l'arche, une horloge en étoile à douze branches est entourée de douze niches. À l'heure, les personnages de l'histoire et du folklore bruxellois s'animent au son de 24 cloches."],
  anecdote:"Le mécanisme hydraulique du carillon tombait sans cesse en panne. Il a été remplacé par un système électrique et remis en marche en octobre 2025. Tout en haut, un bourgeois de bronze, le Jacquemart, frappe les heures.",
  reperer:"La flèche de l'hôtel de ville, dans l'axe du jardin. Pour l'assaut final, vous serez là à la tombée de la nuit, quand la ville s'allume.",
  photos:["La photo d'équipe officielle, avec la flèche de l'hôtel de ville entre vous.","Devenez la 13e figurine du carillon : pose d'automate au pied de l'horloge."],
  quiz:[
   {q:"Combien de personnages habitent les niches de l'horloge ?",c:["12","7","24","40"]},
   {q:"Qui a dessiné le jardin ?",c:["René Pechère","André Le Nôtre","Victor Horta","Joachim Zinner"]}] },

{ id:'sablon', nom:'Le Sablon', nl:'Zavel', court:'Sablon', lat:50.84028, lng:4.35611, zone:'faubourg',
  titre:'Arbalètes, chocolat et têtes coupées',
  texte:[
   "Hors des remparts, ce n'était qu'un terrain sablonneux avec un cimetière. En 1304, la guilde des arbalétriers y obtient une parcelle pour bâtir une chapelle. Une statuette de la Vierge, arrivée d'Anvers en 1348, attire les foules, et la chapelle devient cette grande église gothique.",
   "En face, le square du Petit Sablon est gardé par 48 statuettes de bronze, chacune pour un ancien métier. Vingt-neuf sculpteurs y ont travaillé, sur des dessins du peintre Xavier Mellery."],
  anecdote:"Au centre du square, les comtes d'Egmont et de Hornes, décapités sur la Grand-Place en 1568 pour avoir tenu tête à l'Espagne. Leur fontaine se trouvait d'ailleurs là-bas, avant de déménager.",
  reperer:"Les grilles du square : entre les piliers, chaque motif de ferronnerie est différent.",
  photos:["Choisissez une statuette de métier et devenez la 49e, avec votre vrai futur métier.","Arbalétriers en position devant l'église, cible imaginaire."],
  quiz:[
   {q:"Que représentent les 48 statuettes du Petit Sablon ?",c:["D'anciens métiers","Les ducs de Brabant","Les provinces du royaume","Des saints protecteurs"]},
   {q:"Quelle guilde a fait bâtir la première chapelle ?",c:["Les arbalétriers","Les brasseurs","Les chocolatiers","Les tisserands"]}] },

{ id:'chapelle', nom:'Église de la Chapelle', nl:'Kapellekerk', court:'Chapelle', lat:50.84153, lng:4.35111, zone:'coeur',
  titre:'La paroisse de Bruegel',
  texte:[
   "Une charte de 1134 mentionne déjà une chapelle à cet endroit, « hors les murs ». Le quartier grandit, la chapelle devient une église à partir de 1210. Incendies, saccages, bombardement : elle a été cassée et refaite tant de fois qu'on y lit le passage du roman au gothique.",
   "Pieter Bruegel l'Ancien s'y est marié en 1563 avec Mayken Coecke, la fille de son maître, et c'est ici qu'il a été enterré six ans plus tard."],
  anecdote:"Le bombardement de 1695 a emporté la flèche. Le clocher baroque en ardoise, posé pendant la restauration de 1699-1708, donne à l'église cette silhouette à cheval sur deux époques.",
  musique:"Place de la Vieille-Halle-aux-Blés, tout près, Jacques Brel chante les bras ouverts : c'est « L'Envol », un bronze de Tom Frantzen, le sculpteur du Zinneke.",
  reperer:"Un peu plus haut vers le boulevard de l'Empereur, la tour Anneessens : un angle de la première enceinte, avec ses meurtrières.",
  photos:["Rejouez un tableau de Bruegel à deux : noce paysanne, aveugles en file ou jeux d'enfants.","Trouvez la tour Anneessens, et faites-vous passer pour ses prisonniers."],
  quiz:[
   {q:"Quel peintre est enterré dans cette église ?",c:["Pieter Bruegel l'Ancien","Jan van Eyck","René Magritte","Pierre-Paul Rubens"]},
   {q:"Où se situait la chapelle mentionnée en 1134 ?",c:["Hors des remparts","Sur une île de la Senne","Dans le palais ducal","Au milieu du port"]}] },

{ id:'poelaert', nom:'Place Poelaert', nl:'Poelaertplein', court:'Poelaert', lat:50.83780, lng:4.35269, zone:'faubourg', qg:2,
  titre:'Le géant et ses échafaudages',
  texte:[
   "Avec 26 000 m² au sol, le palais de justice de Joseph Poelaert dépasse la basilique Saint-Pierre de Rome. Il est considéré comme le plus grand bâtiment construit au XIXe siècle.",
   "Les échafaudages posés en 1984 y sont restés si longtemps qu'il a fallu les rénover eux aussi. La façade principale en a enfin été libérée à la fin de l'été 2026 : vous êtes parmi les premiers visiteurs à la voir ainsi depuis plus de quarante ans."],
  anecdote:"Pour bâtir ce colosse, on a exproprié tout un morceau des Marolles. Les habitants ont inventé une insulte à la mesure du préjudice : « schieven architek », l'architecte de travers.",
  reperer:"La vue sur toute la ville depuis la balustrade, avec sa table d'orientation. Par temps clair, on aperçoit l'Atomium. L'ascenseur de verre, gratuit, plonge directement dans les Marolles : un raccourci précieux.",
  photos:["Trouvez l'Atomium (ou l'endroit où il devrait être) et montrez-le comme des explorateurs.","Procès express : un accusé, un avocat, devant les colonnes."],
  quiz:[
   {q:"Quelle insulte les Marolliens ont-ils inventée pour Poelaert ?",c:["Schieven architek","Dikke nek","Zotte zinneke","Vieux peï"]},
   {q:"Depuis quelle année les échafaudages étaient-ils en place ?",c:["1984","1958","2001","1944"]}] },

{ id:'jeu-de-balle', nom:'Place du Jeu de Balle', nl:'Vossenplein', court:'Jeu de Balle', lat:50.83702, lng:4.34581, zone:'faubourg',
  titre:'Le vieux marché de Tintin',
  texte:[
   "Avant la place, une usine de locomotives : la société du Renard. C'est ce que rappelle le nom néerlandais, Vossenplein, la « place des renards ». On y a ensuite joué à la balle pelote, d'où le nom français.",
   "Depuis 1873, le marché aux puces s'y tient tous les jours, en principe de 6 à 14 heures. Les Bruxellois disent simplement « den â met », le vieux marché."],
  anecdote:"C'est ici que Tintin achète la maquette de bateau qui lance toute l'aventure du « Secret de La Licorne ». Et sous vos pieds, les caves de l'ancienne usine ont servi d'abri pendant les deux guerres.",
  reperer:"La plaque en français et en bruxellois sur une façade de la rue Blaes, et les derniers brocanteurs qui remballent.",
  photos:["Dénichez l'objet le plus absurde du marché ou d'une vitrine, et vendez-le-nous en une photo.","Tintin et Milou en pleine découverte. Qui fait Milou ?"],
  quiz:[
   {q:"Qu'achète Tintin sur cette place ?",c:["Une maquette de bateau","Un fétiche en bois","Une boule de cristal","Un sceptre en or"]},
   {q:"Que rappelle le nom néerlandais « Vossenplein » ?",c:["Une usine de locomotives","Une chasse au renard","Une famille de brocanteurs","Une auberge médiévale"]}] },
];

export const DEVISES = [
 { idx:0, nom:'Les Zinnekes', couleur:'#E03A2F', forme:'triangle', qg:'sainte-catherine', devise:"Bâtards et fiers de l'être" },
 { idx:1, nom:'Les Iris', couleur:'#F2B400', forme:'cercle', qg:'congres', devise:"L'emblème de la ville, les épines en plus" },
 { idx:2, nom:'Les Géants', couleur:'#0A9B6B', forme:'carre', qg:'poelaert', devise:"Sortis du cortège pour en découdre" },
];
