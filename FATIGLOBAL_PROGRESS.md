# FATIGLOBAL — Suivi d'avancement FatiBillets

Dernière mise à jour : 16 novembre 2026

Statuts : TERMINÉ · PARTIEL · EN COURS · NON COMMENCÉ · BLOQUÉ · À VALIDER
Colonnes Backend / Frontend : Oui, Partiel, Non.
Colonne Tests : « Réel » = exécuté sur la vraie base avec résultat observé ; « Écran » = affichage vérifié seulement ; « Non » = jamais exécuté. Aucun test automatisé n'existe à ce jour.

Une ligne ne passe à TERMINÉ que si l'interface, le backend, la base, les permissions et un test réel sont tous réunis.

## Phase 1 — Audit et sécurisation

| Fonctionnalité | Statut | Backend | Frontend | Tests | Observations |
|---|---|---|---|---|---|
| Rapport d'audit | TERMINÉ | — | — | — | `FATIGLOBAL_AUDIT.md`, plan validé par la Direction le 16/11/2026 |
| Audit de l'ancienne plateforme | BLOQUÉ | — | — | — | Aucun accès fourni à l'ancien code ni à l'ancienne base |
| Sauvegardes de la base | BLOQUÉ | Non | — | Non | Demande l'offre payante Supabase |
| Environnement de test séparé | EN COURS | Partiel | Oui | Non | `config.js` gère production et test ; projet Supabase de test à créer |
| Code source dans un dépôt contrôlé | PARTIEL | — | — | — | Dépôt GitHub privé ; mises à jour manuelles, pas de Git local |
| Clés et secrets protégés | PARTIEL | Oui | — | Réel | Secrets côté serveur ; clé LengoPay à régénérer après exposition |
| Documentation de déploiement | À VALIDER | — | — | — | `DEPLOIEMENT.md` rédigé ; restauration jamais essayée |

## Phase 2 — Administration et fondations

| Fonctionnalité | Statut | Backend | Frontend | Tests | Observations |
|---|---|---|---|---|---|
| Création de compte, connexion | TERMINÉ | Oui | Oui | Réel | Confirmation par e-mail désactivée |
| Mot de passe oublié | BLOQUÉ | Oui | Oui | Non | Dépend de l'envoi d'e-mails |
| Rôle administrateur général | TERMINÉ | Oui | Oui | Réel | Attribué par commande SQL |
| Administration réservée à l'admin | TERMINÉ | Oui | Oui | Réel | Refus vérifié côté base |
| Consulter les comptes | TERMINÉ | Oui | Oui | Réel | |
| Changer un rôle, suspendre, réactiver | PARTIEL | Oui | Oui | Réel (rôle) | Suspension non testée |
| Supprimer un compte | NON COMMENCÉ | Non | Non | Non | Règles de conservation à définir |
| Administrateurs secondaires | NON COMMENCÉ | Non | Non | Non | Liste des permissions à valider |
| Rôle organisateur (demande, validation) | TERMINÉ | Oui | Oui | Réel | |
| Rôle scanner | PARTIEL | Oui | Oui | Non | Affectation non testée |
| Rôle vendeur | PARTIEL | Oui | Oui | Non | |
| Rôles gestionnaire, transporteur, chauffeur | NON COMMENCÉ | Non | Non | Non | |
| Séparation organisateur / participant | PARTIEL | Oui | Partiel | Non | Un organisateur achète avec son compte, sans privilège |
| Catégories configurables | PARTIEL | Oui | Oui | Écran | Pas de description ni d'image |
| Pays | PARTIEL | Oui | Oui | Non | Pas de drapeau, de régions ni de villes |
| Devises | PARTIEL | Oui | Oui | Non | Aucune conversion |
| Journal d'audit | TERMINÉ | Oui | Oui | Réel | Date, auteur, action, motif |
| Assistance à distance d'un organisateur | NON COMMENCÉ | Non | Non | Non | |
| Réclamations | NON COMMENCÉ | Non | Non | Non | |
| Tableau de bord Direction | PARTIEL | Oui | Oui | Réel | Pas de transactions, de périodes, de pays, de graphiques |
| Authentification renforcée admin | NON COMMENCÉ | Non | Non | Non | |
| Limitation des tentatives abusives | EN COURS | Oui | — | Non | 3 réservations impayées max par e-mail ou téléphone (`schema_v3.sql`, non déployé) ; pas de protection anti-robot |
| Modification du profil | NON COMMENCÉ | Non | Non | Non | |

## Phase 3 — Billetterie

| Fonctionnalité | Statut | Backend | Frontend | Tests | Observations |
|---|---|---|---|---|---|
| Création d'un événement | TERMINÉ | Oui | Oui | Réel | |
| Affiche en image | PARTIEL | Oui | Oui | Non | |
| Galerie d'images | NON COMMENCÉ | Non | Non | Non | |
| Région, public, conditions d'accès | PARTIEL | Oui | Oui | Réel | Pas de champ région |
| Modifier un événement, historique | NON COMMENCÉ | Non | Non | Non | |
| Annuler un événement | PARTIEL | Oui | Oui | Non | Les remboursements restent manuels |
| Artistes et invités | PARTIEL | Oui | Oui | Réel | Nom et rôle seulement |
| Catégories de billets et quotas | TERMINÉ | Oui | Oui | Réel | |
| Billets gratuits | PARTIEL | Oui | Oui | Non | |
| Plusieurs dates | PARTIEL | Oui | Oui | Non | 3 dates maximum, mêmes catégories |
| Catégories de public | PARTIEL | Oui | Oui | Réel | Une seule par événement |
| Anti-survente | PARTIEL | Oui | Oui | Réel | Stock vérifié ; achats simultanés non testés |
| Affichage SOLD OUT | TERMINÉ | Oui | Oui | Réel | |
| Réservation bloquée 30 minutes | PARTIEL | Oui | Oui | Réel | Blocage vérifié ; expiration non observée |
| Achat invité | TERMINÉ | Oui | Oui | Réel | |
| « Mes billets » | TERMINÉ | Oui | Oui | Réel | Pas de bouton de suppression |
| Envoi du billet par e-mail | BLOQUÉ | Non | Non | Non | Prestataire e-mail |
| Paiement en ligne LengoPay | TERMINÉ | Oui | Oui | Réel | Un paiement réussi observé |
| Paiement échoué, paiement tardif | PARTIEL | Oui | Oui | Non | |
| Notification serveur LengoPay | PARTIEL | Oui | — | Non | Jamais observée en réel |
| Paiement direct à l'organisateur | PARTIEL | Oui | Oui | Non | Confirmation manuelle |
| QR code unique | TERMINÉ | Oui | Oui | Réel | |
| Scan : validation unique | PARTIEL | Oui | Oui | Non | Seul un code inconnu a été testé en réel |
| Scan : contrôle de la date | EN COURS | Oui | Oui | Non | Plage réglable par la Direction (`schema_v3.sql`, non déployé) |
| Scan par caméra | PARTIEL | — | Oui | Non | Chrome Android uniquement |
| Journal des scans | PARTIEL | Oui | Non | Non | Enregistré, pas d'écran |
| Remboursement tracé | PARTIEL | Oui | Oui | Non | Statut et stock ; pas de remboursement d'argent |
| Règles de remboursement configurables | NON COMMENCÉ | Non | Non | Non | |
| Recherche et filtres | TERMINÉ | — | Oui | Réel | Pas de filtre prix, pays, date personnalisée |
| Statuts automatiques | TERMINÉ | Oui | Oui | Réel | |
| Impression du billet | PARTIEL | — | Oui | Non | Pas de formats personnalisés |
| Export | PARTIEL | — | Oui | Non | CSV ; pas de PDF |

## Phase 4 — Vendeurs et scanners

| Fonctionnalité | Statut | Backend | Frontend | Tests | Observations |
|---|---|---|---|---|---|
| Créer et affecter un vendeur | PARTIEL | Oui | Oui | Non | |
| Points de vente | PARTIEL | Oui | Oui | Non | Simple libellé par vendeur |
| Limiter le vendeur à ses événements | PARTIEL | Oui | Oui | Non | |
| Vente au guichet | PARTIEL | Oui | Oui | Non | |
| Suspendre un vendeur | PARTIEL | Oui | Oui | Non | |
| Statistiques par vendeur | PARTIEL | Oui | Oui | Non | Pas de filtres |
| Historique côté vendeur | NON COMMENCÉ | Non | Non | Non | |
| Impression par lot | NON COMMENCÉ | Non | Non | Non | |
| Affecter un scanner | PARTIEL | Oui | Oui | Non | |
| Points de contrôle | NON COMMENCÉ | Non | Non | Non | |
| Désactiver un scanner | NON COMMENCÉ | Non | Non | Non | |
| Opérations du scanner | NON COMMENCÉ | Partiel | Non | Non | |

## Phase 5 — Services complémentaires

| Fonctionnalité | Statut | Backend | Frontend | Tests | Observations |
|---|---|---|---|---|---|
| Créer un concours | TERMINÉ | Oui | Oui | Réel | |
| Photos et catégories de candidats | NON COMMENCÉ | Non | Non | Non | |
| Vote payé | PARTIEL | Oui | Oui | Non | |
| Classement | PARTIEL | Oui | Oui | Écran | À 0 vote |
| Annulation ciblée de votes | PARTIEL | Oui | Oui | Non | |
| Créer une cagnotte | TERMINÉ | Oui | Oui | Réel | |
| Image de cagnotte | NON COMMENCÉ | Non | Non | Non | |
| Contribution payée | PARTIEL | Oui | Oui | Non | |
| Sommes collectées, disponibles, retirées | PARTIEL | Oui | Oui | Non | Par organisateur, pas par cagnotte |
| Formulaire d'inscription | PARTIEL | Oui | Oui | Non | Rubriques activables, pas de constructeur |
| Dépôt de documents | NON COMMENCÉ | Non | Non | Non | Stockage protégé à concevoir |
| Numéro de dossier et suivi | PARTIEL | Oui | Oui | Non | |
| Accepter, refuser, mettre en attente | PARTIEL | Oui | Oui | Non | |
| Export des candidatures | PARTIEL | — | Oui | Non | CSV |
| Demande de retrait | PARTIEL | Oui | Oui | Non | |
| Décision de la Direction | PARTIEL | Oui | Oui | Non | |
| Taux de commission | EN COURS | Oui | Oui | Non | Plus de taux en dur : réglé par la Direction dans Administration > Paramètres (non déployé). Valeur à décider |
| Registre unique des transactions | NON COMMENCÉ | Non | Non | Non | |
| Notifications e-mail | BLOQUÉ | Non | Non | Non | Prestataire à choisir |
| Notifications SMS | BLOQUÉ | Non | Non | Non | Prestataire à choisir |
| Notifications internes, préférences | NON COMMENCÉ | Non | Non | Non | |
| Tickets de support | NON COMMENCÉ | Non | Non | Non | |

## Phase 6 — Expansion

| Fonctionnalité | Statut | Backend | Frontend | Tests | Observations |
|---|---|---|---|---|---|
| FatiBillets Live | BLOQUÉ | Non | Non | Non | Fournisseur de streaming et coûts |
| FATI-TRANSPORT | NON COMMENCÉ | Non | Non | Non | Modèle à valider |
| Espaces transporteur et chauffeur | NON COMMENCÉ | Non | Non | Non | |
| Hôtels et tourisme | NON COMMENCÉ | Non | Non | Non | |
| Multilingue | NON COMMENCÉ | Non | Non | Non | |
| Fuseaux horaires | NON COMMENCÉ | Non | Non | Non | Heure locale du navigateur |
| Conversions de devises | NON COMMENCÉ | Non | Non | Non | |
| Applications Android et iOS | NON COMMENCÉ | Non | Non | Non | Site adapté au mobile |

## Transverse

| Fonctionnalité | Statut | Backend | Frontend | Tests | Observations |
|---|---|---|---|---|---|
| Permissions vérifiées côté serveur | TERMINÉ | Oui | — | Réel | |
| Isolation entre organisateurs | PARTIEL | Oui | Oui | Non | Non testé avec deux organisateurs |
| Affichage mobile | PARTIEL | — | Oui | Écran | Pages publiques vérifiées ; tableaux de bord non |
| Tests automatisés | NON COMMENCÉ | Non | Non | Non | |
| Tests de charge | NON COMMENCÉ | Non | Non | Non | |
| Surveillance des erreurs | NON COMMENCÉ | Non | Non | Non | |
| Documentation technique et utilisateur | NON COMMENCÉ | — | — | — | |

## Mise à jour du 16/11/2026 — rôles et administration (base v4, `modules2.js`)

Codé, non déployé, non exécuté sur la vraie base (la Direction a demandé de ne pas passer par un environnement de test). Statut : EN COURS jusqu'au premier essai réel.

| Fonctionnalité | Statut | Backend | Frontend | Tests | Observations |
|---|---|---|---|---|---|
| Administrateurs secondaires | EN COURS | Oui | Oui | Non | Rôle dédié, aucune permission par défaut, 9 rubriques cochables par l'administrateur général |
| Permissions vérifiées côté base | EN COURS | Oui | Oui | Non | Chaque fonction d'administration contrôle la permission ; onglets filtrés |
| Gestion des comptes administrateurs réservée au général | EN COURS | Oui | Oui | Non | |
| Recherche dans les comptes, effectifs par rôle | EN COURS | — | Oui | Non | |
| Notifications internes | EN COURS | Oui | Oui | Non | Déclenchées automatiquement : billets prêts, paiement à vérifier, rôle, suspension, retraits, candidatures, affectations, réclamations |
| Préférences de notification | EN COURS | Oui | Oui | Non | E-mail et SMS enregistrés mais non envoyés (prestataire à choisir) |
| Réclamations et tickets de support | EN COURS | Oui | Oui | Non | Numéro de dossier, fil de messages, statut, responsable |
| Assistance à distance | EN COURS | Oui | Oui | Non | Autorisée par l'organisateur (1 à 24 h), lecture seule, journalisée, sans mot de passe |
| Modifier un événement, historique | EN COURS | Oui | Oui | Non | Prix, quotas et dates non modifiables après publication |
| Artistes complets | EN COURS | Oui | Oui | Non | Photo, profession, pays, biographie, date de prestation, lien |
| Scanner : événements attribués, point de contrôle, historique | EN COURS | Oui | Oui | Non | |
| Retirer un scanner | EN COURS | Oui | Oui | Non | |
| Historique du vendeur | EN COURS | Oui | Oui | Non | |
| Transactions de l'organisateur et de la Direction | EN COURS | Oui | Oui | Non | Export CSV |
| Statistiques par période et par pays | EN COURS | Oui | Oui | Non | 7, 30 ou 90 jours |

Toujours absents : galerie d'images, tarifs différents par date, formats d'impression et PDF, dépôt de documents personnels, e-mails et SMS, multilingue, authentification renforcée des administrateurs, Live, transport, hôtels et tourisme.

## Mise à jour du 17/11/2026 — reprise de fatibarabilletterie.com (base v5, `modules3.js`)

Codé, non déployé, non exécuté sur la vraie base. Détail de la comparaison : `ANALYSE_FATIBARABILLETTERIE.md`.

| Fonctionnalité | Statut | Observations |
|---|---|---|
| Commissions par service | EN COURS | Billets en ligne 5 %, guichet 0 %, votes 20 %, candidatures 10 %, dons 6 % (repris de la plateforme actuelle) ; écart 4,5 % / 5 % à trancher |
| Lieux : annuaire, fiche, création par l'organisateur, demande de devis, modération | EN COURS | Types de lieux gérés par l'admin |
| Brouillon / publication d'un événement | EN COURS | |
| Billets : description, maximum par commande, période de vente, ajout de catégorie | EN COURS | Prix promotionnel non fait : il fausserait tous les calculs de recettes existants |
| Avis des participants et modération | EN COURS | Réservés aux acheteurs d'un billet |
| Favoris, abonnements aux organisateurs | EN COURS | Les abonnés sont notifiés des nouveaux événements |
| Profil public de l'organisateur | EN COURS | Logo, présentation, réseaux sociaux |
| Profil complet du participant, changement de mot de passe | EN COURS | |
| Filtres avancés des événements | EN COURS | Pays, ville, prix, gratuits, week-end |
| Partage, ajout au calendrier | EN COURS | |
| Pages du site, centre d'aide, contact | EN COURS | Textes à fournir par la Direction |
| Votes et dons anonymes, message de don, montants proposés | EN COURS | |
| Images des concours et cagnottes, photos et présentations des candidats | EN COURS | |

Toujours absents par rapport à la plateforme actuelle : panier multi-événements, plan de salle, bracelets, langues et traduction, blog, slider de la page d'accueil, mode maintenance, paramètres e-mail/reCAPTCHA/Google Maps/connexion Facebook-Google/newsletter, corbeille des événements, reprise des données existantes.

## Mise à jour du 17/11/2026 — base v6, `modules4.js`

Codé, non déployé, non exécuté sur la vraie base.

| Fonctionnalité | Statut | Observations |
|---|---|---|
| Prix réellement payé enregistré sur chaque billet | EN COURS | Les billets existants reçoivent le prix de leur commande ; recettes, soldes et billets calculés sur ce prix |
| Prix promotionnel | EN COURS | Inférieur au prix normal, retirable, historisé |
| Statistiques par date et par catégorie | EN COURS | Vendus, scannés, remboursés, disponibles, recettes, remplissage, canaux |
| Liste des participants et export | EN COURS | Organisateur (ses événements) et Direction |
| Impression personnalisée (§31) | EN COURS | 8 formats : classique, souche, bracelets Standard/VIP/VVIP, badge, cinéma, transport ; dimensions en mm, couleurs, affiche, QR, numéro ; dates de création, d'événement et d'impression distinguées ; PDF par la fenêtre d'impression ; modèle enregistré par événement |
| Mode maintenance | EN COURS | L'équipe d'administration garde l'accès |
| Contacts et réseaux en pied de page | EN COURS | |
| Page d'accueil : titre, sous-titre, événements à la une | EN COURS | |
| Corbeille des événements | EN COURS | Rien n'est supprimé, restauration possible |
| Blog | EN COURS | Rédaction par la permission « Pages et centre d'aide » |

## Mise à jour du 17/11/2026 — base v7, `modules5.js`

Codé, non déployé. Panier vérifié à l'écran (ajout, quantités, récapitulatif) sans paiement ; version anglaise vérifiée à l'écran.

| Fonctionnalité | Statut | Observations |
|---|---|---|
| Panier multi-événements | EN COURS | Jusqu'à 3 dates d'événement, même devise ; une commande par date (stock et comptabilité inchangés) ; si une réservation échoue, aucune place n'est gardée |
| Paiement groupé LengoPay | EN COURS | Un seul paiement pour tout le panier ; notification et vérification du statut gérées ; paiement tardif traité commande par commande sans survente |
| Version anglaise | EN COURS | Sélecteur FR / EN (en-tête sur ordinateur, pied de page partout) ; dates et nombres au format anglais ; les contenus saisis par les organisateurs ne sont pas traduits ; certains messages restent en français |

## Mise à jour du 18/11/2026 — base v8, `modules6.js`, fonction `admin-impersonate`

Codé, non déployé. Plan de salle vérifié à l'écran avec des données fictives.

| Fonctionnalité | Statut | Observations |
|---|---|---|
| Plan de salle | EN COURS | Rangées × places par catégorie, allées, choix des places par l'acheteur ; une place ne peut être prise qu'une fois (contrôle en base) ; places libérées à l'expiration ou au remboursement ; place imprimée sur le billet, affichée au scan et dans les statistiques ; non disponible au guichet ni dans le panier |
| Connexion de l'administrateur en tant qu'utilisateur | EN COURS | Décision de la Direction du 18/11/2026, qui remplace la règle du cahier (§5) interdisant à la Direction d'agir à la place d'un organisateur. Garde-fous : administrateur général uniquement, sans mot de passe, motif obligatoire, journalisé, utilisateur notifié, interdit vers un autre administrateur, bandeau visible pendant la session |
| Tous les pays | EN COURS | 198 pays avec indicatif et devise, tous actifs |
| Devises | EN COURS | 142 devises ajoutées, inactives par défaut |
| Villes | EN COURS | 227 villes (Guinée complète par région, Afrique de l'Ouest, grandes villes d'Afrique, d'Europe, d'Amérique, d'Asie) ; proposées dans les formulaires ; gérées par l'admin |
| Catégories | EN COURS | 33 catégories ajoutées (dont celles de fatibarabilletterie.com) |

## Mise à jour du 23/11/2026 — FATI-TRANSPORT (base v9, `modules7.js`)

Codé, non déployé. Pages et plan du véhicule vérifiés à l'écran en local, sans données réelles.

| Fonctionnalité (§ 26) | Statut | Observations |
|---|---|---|
| Module intégré à FatiBillets | EN COURS | Menu « Transport », tuile sur l'accueil |
| Modèle hybride : flotte FATIGLOBAL et transporteurs partenaires | EN COURS | Espace ouvert par la Direction à partir d'un compte existant |
| Espace transporteur | EN COURS | Tableau de bord, trajets, réservations, embarquement, guichet, colis, véhicules, chauffeurs, gares, profil |
| Véhicules : bus, minibus, taxi, voiture, location, privé, bateau, autre | EN COURS | Nombre de places et disposition des sièges |
| Chauffeurs et espace chauffeur | EN COURS | Missions, liste des passagers, validation de l'embarquement |
| Gares, arrêts, ports, points d'embarquement | EN COURS | |
| Trajets : voyage, événementiel, excursion, touristique | EN COURS | Départs répétés chaque jour jusqu'à 30 jours |
| Recherche : villes, date (aujourd'hui, demain, date précise), aller simple ou aller-retour, type de véhicule | EN COURS | Pays, région et gare affichés mais pas encore filtrables |
| Choix du siège, sans double réservation | EN COURS | Index unique en base ; sièges bloqués 30 minutes |
| Paiement LengoPay et billet à QR code | EN COURS | Un billet par passager ; paiement tardif sans double réservation |
| Embarquement contrôlé | EN COURS | Une seule validation par billet, contrôle du départ |
| Vente au guichet | EN COURS | |
| Colis : enregistrement, statuts, suivi public | EN COURS | Suivi par code + téléphone |
| Annulation d'un départ | EN COURS | Passagers notifiés ; remboursements listés pour la Direction |
| Supervision par la Direction | EN COURS | Nouvelle permission « FATI-TRANSPORT » |
| Commission sur le transport | BLOQUÉ | Taux non fixé par la Direction |

## Mise à jour du 23/11/2026 — demandes de la Direction (base v10, `modules8.js`, fonction `org-create-seller`)

Codé, non déployé. Page des votes et page candidat vérifiées à l'écran avec le concours réel.

| Demande | Statut | Observations |
|---|---|---|
| Commissions modifiables à tout moment par l'admin | EN COURS | 6 taux dont le transport ; journalisés |
| Vote : nombre de votes libre | EN COURS | Saisie libre + boutons rapides, total affiché, plafond par paiement réglable |
| Classement public, podium, pourcentages | EN COURS | |
| Page candidat et lien de partage | EN COURS | Partage WhatsApp/Facebook (ou copie du lien) |
| Ajout de candidats avec photo et présentation | EN COURS | |
| Export de chaque vote et impression du classement général | EN COURS | CSV pour Excel ; impression ou PDF |
| Points de vente de l'organisateur | EN COURS | Statistiques par point de vente |
| Comptes vendeurs créés par l'organisateur | EN COURS | Identifiant et mot de passe choisis par l'organisateur ; événements autorisés |
| Comptes vendeurs et scanners sans achat | EN COURS | Refus en base pour billets, votes, dons, transport ; menu réduit à la vente |
| Profil organisateur : logo, affiche, catégories | EN COURS | Rappel affiché tant que le profil est incomplet |
| Paiement direct | EN COURS | Après « Réserver », redirection immédiate vers la page LengoPay |

## Lot 13 — Connexion par téléphone, formulaires complets, localisation, cagnottes, suppression de comptes (24/11/2026)
- Connexion avec le **numéro de téléphone + mot de passe** (ou l'e-mail) : fonction serveur `login-phone`, 5 essais par numéro et par quart d'heure, l'e-mail n'est jamais révélé. À l'inscription, refus d'un numéro déjà utilisé.
- **Formulaires d'inscription** : date d'ouverture et date de clôture ; 24 champs au choix de l'organisateur (Non / Facultatif / Obligatoire) : région, ville, établissement, compétences, stages, emplois, projets, certifications, langues, photo, CV, pièce d'identité (type + document), vidéo de présentation, disponibilité, aspirations, motivation… Formulaires modifiables. Documents dans le stockage privé `candidatures`, ouverts par l'organisateur via lien temporaire (10 min). Anciens formulaires conservés (conversion automatique).
- **Localisation en temps réel** : bouton « Utiliser ma position actuelle » sur les formulaires d'événement, de lieu, de gare et de point de vente ; adresse retrouvée via OpenStreetMap ; position enregistrée (`set_geo`) et lien « Voir sur la carte » sur les pages événement et lieu.
- **Cagnottes** : l'organisateur modifie nom, description, objectif, minimum, date de fin, visibilité, affiche et jusqu'à 12 photos (galerie publique). Contribution : nom et téléphone obligatoires, option anonyme conservée.
- **Administration** : bouton « Supprimer » (administrateur général) — suppression définitive si aucun historique, sinon anonymisation + fermeture (historique financier conservé). « Se connecter en tant que » : accès complet au compte, retour **direct** au compte administrateur sans se reconnecter. Journalisé.
- Fichiers : `schema_v11.sql`, `supabase/functions/login-phone`, `supabase/functions/admin-delete-user`, `modules9.js`, `style.css`, `index.html` (v=13).
- Testé en local : écrans publics, constructeur de champs, localisation (Conakry / Guinée). Non testé avant déploiement : écrans organisateur/admin connectés et fonctions serveur (à vérifier après mise en ligne).
## Lot 14-15 — Création d'événement et profils à l'inscription (25/11/2026)
- Paiement direct à l'organisateur retiré (création, modification, page de commande) : paiement en ligne LengoPay uniquement.
- Création d'événement : dates et catégories de billets/quotas ajoutables et supprimables sans limite (+ / −).
- Création de compte : choix du profil Participant, Organisateur ou Transport & logistique (`schema_v12.sql`, `modules10.js`). Participant actif tout de suite ; Organisateur et Transport & logistique envoient automatiquement leur demande à la Direction, avec une page d'attente dédiée. Direction → Comptes : « Demandes de profil à valider » (Valider / Refuser, motif journalisé, demandeur notifié). Un participant peut aussi faire la demande Transport & logistique depuis son compte.
## Lot 16 — Espace organisateur complet (25/11/2026)
- **Correctif** : « Mes billets » et la confirmation de commande affichaient une erreur — deux fonctions portaient le même nom `ticketCard` (billet et dossier d'assistance). La fonction d'assistance s'appelle désormais `supportCard`. Vérification : aucun autre doublon de nom dans les fichiers.
- Tableau de bord organisateur : indicateurs (recettes, billets vendus/places, commandes passées et payées, événements, entrées), graphique 30 jours, détail par événement et par billet, commandes avec filtres et export.
- Création d'événement : un seul bouton « Enregistrer l'événement » ; billet gratuit ou payant, prix, quantité, début et fin de vente ; lieu saisi enregistré dans « Mes lieux » et rattaché.
- Dates modifiables même en ligne (acheteurs notifiés), ajout et suppression de dates (jusqu'à 60).
- Concours : créer, modifier, supprimer (refusé si votes payés), en ligne/hors ligne, payant ou gratuit, dates, image, bannière, logo, candidats illimités (photo, ville, profession, âge, réseau, présentation), rapport PDF imprimable.
- Cagnottes : créer, modifier, supprimer (refusé si contributions), en ligne/hors ligne, minimum et maximum par contribution, dates, affiche, photos, export.
- Candidatures : liées à un événement ou un concours, gratuites ou payantes (paiement LengoPay), nombre maximum de candidats, en ligne/hors ligne, suppression, filtres.
- Scanners : comptes créés par l'organisateur (fonction `org-scanner`), modification, mot de passe, activer/désactiver, supprimer, événements et points de contrôle, paramètres (son, vibration, nom du titulaire, saisie manuelle), statistiques et derniers scans.
- Fichiers : `schema_v13.sql`, `supabase/functions/org-scanner`, `modules11.js`, `app.js`, `modules2.js`, `modules9.js`, `modules10.js`, `style.css`, `index.html` (v=16).
## Lot 17 — Création d'événement refaite, vendeurs, lieux avec carte (25/11/2026)
- « Mes événements » : nouvel onglet de l'espace organisateur et lien dans le menu (filtres À venir / Brouillons / Passés / Annulés, recherche, ventes, recettes, accès rapide à Modifier, Statistiques, Impression).
- Création d'événement refaite en 6 étapes numérotées (informations, lieu, dates, billets, accès et artistes, publication) avec un seul bouton « Enregistrer l'événement » :
  dates avec date et heure de début **et** de fin ; public concerné à choix multiples ; billets gratuits ou payants avec prix promotionnel, quantité, maximum par commande, période de vente, description et **plan de salle** dès la création ; publication immédiate ou brouillon.
- Lieu : localisation automatique dès la saisie du nom et de l'adresse (OpenStreetMap), carte affichée à côté, aussi dans « Mes lieux ».
- Vendeurs : modifier (nom, téléphone, point de vente, événements, mot de passe), suspendre, supprimer (compte fermé si des ventes existent). Points de vente : modifier, ouvrir/fermer, supprimer.
- Concours : enregistrement possible sans candidat ; numéro d'ordre de chaque candidat (les suivants sont décalés automatiquement).
- Fichiers : `schema_v14.sql`, `supabase/functions/org-create-seller` (mise à jour), `modules12.js`, `modules11.js`, `app.js`, `style.css`, `index.html` (v=17).
## Lot 18 — Concours, candidats et transport terminés (26/11/2026)
- Concours : après la création, l'organisateur arrive sur la page « Mes candidats » du concours (nouvel onglet) : classement par votes, numéro ou nom, photo, ville, profession, âge, part des votes, montant, modification et retrait dans un formulaire dédié, ajout à la chaîne.
- Page publique d'un concours refaite (cartes avec grande photo, rang et numéro ; vue « Classement » ; recherche par nom ou numéro ; tri) et profil candidat (photo, informations, score, écart avec le précédent, vote, candidat précédent/suivant, bouton « Voter » fixe sur mobile).
- Vote anonyme : en cochant « Rester anonyme », le nom et l'e-mail disparaissent du formulaire ; seul le téléphone reste (paiement), jamais affiché.
- FATI-TRANSPORT : billets de transport du voyageur dans « Mes billets » (compte connecté, ou réservations faites sur l'appareil) ; onglet « Paiements » du transporteur : ventes en ligne, commission FATIGLOBAL (`commission_transport`), solde, demandes de paiement traitées par la Direction, ventes par mois.
- Fichiers : `schema_v15.sql`, `modules13.js`, `modules11.js`, `modules12.js`, `style.css`, `index.html` (v=18).
## Lot 19 — FATI-TRANSPORT SCANNER et concours en un clic (26/11/2026)
- Concours : à la création, seul le titre est obligatoire (prix, dates, description et images dans « Options facultatives » ; dates vides = maintenant → 30 jours). Bouton « Enregistrer et ajouter les candidats → » qui ouvre directement « Mes candidats ».
- Écran de contrôle `#/controle` (compagnie, responsable de gare, agent, chauffeur) : logo, agent connecté et profil, état de connexion, compagnie, gare, ligne et destination, véhicule, heure de départ et retard, bouton SCANNER UN BILLET (caméra) ou saisie du code, compteurs (validés, embarqués, refusés, non embarqués, places libres), alertes, fiche du passager après le scan, liste des passagers.
- Validation serveur `transport_scan` : billet existant, payé, valide, déjà utilisé, annulé, remboursé, bonne date, bon départ, bonne destination, bonne compagnie, départ suspendu ou clôturé, capacité atteinte, agent ou appareil non autorisé. Verrou contre les scans simultanés ; chaque scan est enregistré (`trip_scans` : billet, passager, agent, compagnie, gare, départ, véhicule, appareil, heure, résultat, mode en ligne/hors ligne). Alertes au responsable de la compagnie.
- Mode hors connexion : billets du départ téléchargés automatiquement, contrôle local, file d'attente, synchronisation automatique au retour d'Internet, conflits signalés, historique hors connexion sur l'appareil.
- Espace transporteur : Suivi en temps réel (filtres gare, destination, ligne, véhicule, agent, date ; mise à jour toutes les 30 s), Départs (statuts programmé / embarquement / en route / suspendu / clôturé, retard annoncé aux passagers, changement de véhicule avec contrôle de capacité), Lignes (arrêts, distance, durée, tarif), fiches Véhicules (statuts, chauffeur, ligne, gare) et Chauffeurs (véhicules autorisés, lignes, historique), Agents et appareils (comptes créés par la compagnie, gares, activer, supprimer, appareils bloquables), Historique des scans avec export.
- Direction : supervision par compagnie (scans, refus, fraudes, conflits), agents (suspendre/réactiver avec motif), anomalies sur 7 jours, export des scans.
- Fichiers : `schema_v16.sql`, `supabase/functions/carrier-agent` (nouvelle), `modules14.js` (nouveau), `modules11.js`, `modules13.js`, `modules7.js`, `style.css`, `index.html` (v=19).
## Lot 20 — Annonces glissantes, nouveau logo, application installable, Fati-Transport voyageur (27/11/2026)
- Mobile : les annonces (cartes d'événements) passent en carrousel horizontal plus compact dès qu'il y en a 2 ou plus (glisser, flèches ‹ ›, compteur). Les cartes 3D de l'accueil ne changent pas.
- Nouveau logo (`logo.png`, fond transparent, recadré) en haut à gauche, aussi sur mobile ; icônes de l'application (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, `favicon.png`).
- Application installable (`manifest.webmanifest`, `sw.js`) : invitation « Installer l'application » après 12 s, puis de nouveau 1, 3 et 7 jours après chaque « Plus tard » ; jamais pendant un paiement ou un contrôle ; consignes Safari sur iPhone ; lien permanent dans le pied de page.
- Fati-Transport côté voyageur : prochains départs proposés quand une date est vide, lignes populaires, services (voyages, colis, transport vers les événements, mes billets), nos compagnies et leur page `#/compagnie/<id>` (lignes, départs, gares), comment ça marche, « Devenir partenaire » ; transport proposé sur la page d'un événement.
- Fichiers : `modules15.js` (nouveau), `modules14.js`, `style.css`, `index.html` (v=20), `manifest.webmanifest`, `sw.js`, `logo.png` et icônes (nouveaux).

## Lot 21 — Nouvelle page d'accueil et menu latéral organisateur (affichage uniquement)
- `modules16.js` (nouveau, appelle `boot()`), `style.css` (blocs v21), `index.html` (?v=21, police Plus Jakarta Sans), `sw.js` (cache v21), `modules15.js` (n'appelle plus `boot()`).
- Accueil : héros « Vos billets. Vos voyages. Votre destination. » avec diaporama des événements à la une, carte de recherche à onglets (Transport / Événements / Votes / Inscriptions), Nos services (5), Événements à la une, liste complète avec filtres (inchangée), Trajets populaires, 3 étapes, bloc application + espace pro, paiements acceptés. Version mobile façon application (Commencer / J'ai déjà un compte).
- Titre et sous-titre réglés par la Direction (`home_title`, `home_subtitle`) toujours pris en compte.
- Espace organisateur : menu à gauche groupé (Pilotage, Activités, Ventes et contrôle, Mon organisation), repliable sur ordinateur (choix mémorisé), tiroir sur téléphone.
- Aucune modification de base de données.

## Lot 22 — Mon compte et Paramètres (maquette « Site & application »)
- `supabase/schema_v17.sql` (ajouts seulement) : colonnes `profiles.avatar_url` et `profiles.user_prefs`, compartiment `avatars` (dossier par compte, 1 Mo), fonctions `set_my_avatar` et `set_user_prefs`.
- `modules17.js` (nouveau, appelle `boot()`), `modules16.js` (n'appelle plus `boot()`), `style.css` (blocs v22), `index.html` (?v=22), `sw.js` (cache v22).
- En-tête : barre du haut (langue, espaces pro, aide), « Mes billets », menu du compte déroulant. Mobile : Accueil, Billets, Transport, Réservations (ou l'espace pro), Compte.
- Mon compte : tableau de bord, Mes billets, Mes réservations, Mes votes, Mes cagnottes, Mes inscriptions, favoris, historique et reçus.
- Paramètres : profil + photo, mot de passe, déconnexion des autres appareils, numéros mobile money, notifications par type et canal, heures calmes, langue, économie de données, ville de départ par défaut, téléchargement des données, demande de suppression du compte (dossier d'assistance), aide, espace professionnel.
- Non faits volontairement : code PIN, biométrie, validation en deux étapes par SMS, enregistrement des cartes bancaires, plafond par achat, thème sombre. Envoi SMS/WhatsApp/e-mail : en attente du prestataire.

## Lot 23 (première partie) — En-tête et création de compte
- `modules17.js`, `style.css`, `index.html` (?v=23), `sw.js` (cache v23).
- En haut, sur téléphone et ordinateur : seulement la cloche. « Mes billets » et « Mon compte » / « Se connecter » sont dans le menu (ordinateur) et dans la barre du bas (téléphone).
- Création de compte : mot de passe à saisir deux fois, refus si différents.
- Reste du lot 23 : billets détaillés (en attente de l'image modèle). Lots suivants : menu gauche et statistiques de l'administration (24), guichets des gares (25), MOHTRA AI (26+, en attente d'une clé API).

## Lot 24 — Administration : menu latéral et statistiques
- `supabase/schema_v18.sql` (lecture seule) : fonction `admin_dashboard_stats(p_days)` réservée à la permission « événements ».
- `modules18.js` (nouveau, appelle `boot()`), `modules17.js` (n'appelle plus `boot()`), `style.css` (blocs v24), `index.html` (?v=24), `sw.js` (cache v24).
- Menu à gauche groupé : Pilotage (Vue d'ensemble, Statistiques, Journal), Comptes et assistance, Billetterie et activités, Argent, FATI-TRANSPORT, Site et réglages (Paramètres, Pages, Blog, Pays). Repliable sur ordinateur, tiroir sur téléphone. Les rubriques restent filtrées par les permissions.
- Page Statistiques : recettes par période (7 j, 30 j, 90 j, 12 mois), billets, entrées, commandes, événements, comptes, courbe des recettes, recettes par activité, état des événements, meilleurs événements et organisateurs, catégories, villes, votes, cagnottes, inscriptions, transport, comptes par rôle.
- Modèles de billets reçus (planche 210×74, billet mobile, billet de car, e-billet A4, carte d'embarquement) : lot suivant.

## Lot 25 — Billets détaillés (modèles 210×74 et « Site & application » 2)
- `modules19.js` (nouveau, appelle `boot()`), `modules18.js` (n'appelle plus `boot()`), `style.css` (blocs v25), `index.html` (?v=25, police Playfair Display), `sw.js` (cache v25). Aucun SQL.
- Billet d'événement à l'écran (Mes billets, page de commande) : affiche, catégorie, date, début et fin, lieu, placement, titulaire, prix, QR, bande « billet authentique », statut, boutons Billet PDF, Itinéraire, Calendrier, Organisateur.
- E-billet A4 imprimable / PDF (un billet ou toute la commande), avec informations importantes, accès, organisateur et assistance.
- Impression organisateur : nouveau format « Billet officiel FatiBillet, recto-verso » 210 × 74 mm, 4 par page A4, verso avec coupon de contrôle et conditions d'accès.
- Billet de car à l'écran (départ, arrivée, gares, durée, véhicule, immatriculation, siège, passager, prix, QR, « départ dans N h ») et carte d'embarquement 80 mm avec coupon bagage.
- Volontairement absents tant qu'ils n'existent pas : code dynamique toutes les 30 s, portefeuille, transfert, revente, suivi du car, changement de date, annulation par le voyageur, porte, rang, quai, heure d'ouverture des portes, programme, objets interdits.
