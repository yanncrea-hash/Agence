# Agence 101 — site vitrine indépendant

Site multipage HTML/CSS/JavaScript sans Shopify, basé sur le squelette Campus 101. Il ne nécessite ni CMS ni bibliothèque JavaScript tierce. Roboto est hébergée localement (licence SIL OFL incluse). L'identité a été retravaillée : bleu encre, vert sauge, ivoire et tons minéraux non fluorescents. Les visuels du site sont des maquettes d'interface réalisées en HTML et CSS, pas des captures ou des résultats clients.

## Voir le site immédiatement

1. Décompresser l'archive.
2. Ouvrir le dossier `agence101/public`.
3. Double-cliquer sur `index.html`. La navigation, les liens d'expertise, les filtres et les accordéons fonctionnent localement.
4. Le formulaire ne transmet rien en mode fichier : il affiche explicitement un message d'aperçu.

Tout est modifiable dans `public/` avec un éditeur de texte. Les pages HTML sont autonomes et peuvent être adaptées. Le script optionnel `build_pages.py` (Python 3.12+) régénère leurs modèles et contenus ; **si vous éditez directement les HTML, ne relancez pas ce script sans sauvegarder vos modifications**.

## Démarrer le vrai serveur de développement

Prérequis : Node.js 22.13+ (aucun package npm additionnel).

```bash
cd agence101
npm start
```

Ouvrir http://localhost:3000. En mode développement, les envois valides déclenchent un message de test ; aucune donnée n'est stockée ou envoyée en l'absence de webhook. L'indexation est empêchée en développement.

```bash
npm test
```

## Les pages du site

- Page d'accueil : expertises filtrables, références, méthode, formats d'accompagnement, ressources, FAQ et formulaire.
- Huit pages dédiées : SEO, SEA/social ads, création et refonte web, e-commerce/CRO, CRM/emailing, data/analytics, IA/automatisation, formation/consulting.
- Mentions légales et politique de confidentialité à compléter.
- Page 404 personnalisée.

## Configuration avant la mise en ligne

1. Choisir un nom de domaine et un hébergeur Node.js compatible (ou un VPS avec reverse proxy HTTPS). Le ZIP n'est pas encore publié. L'archive est un site Node, non un thème Shopify.
2. Configurer les variables d'environnement sur l'hébergeur, **jamais dans public/** (le fichier .env.example ne contient aucun secret). Exemple :

```
NODE_ENV=production
HOST=127.0.0.1
PORT=3000
PUBLIC_ORIGIN=https://votre-domaine.fr
CONTACT_WEBHOOK_URL=
CONTACT_WEBHOOK_TOKEN=
```

Sur un hébergeur Node managé, utiliser le HOST et PORT prescrits par la plateforme ; sur VPS, n'exposer que le proxy HTTPS et conserver le processus Node sur une interface privée. Activer HTTPS et rediriger HTTP vers HTTPS au niveau de l'hébergeur. Configurer les limites de trafic par adresse au niveau du proxy : le serveur Node utilise son adresse distante réelle, sans se fier aux en-têtes X-Forwarded-For envoyés par le navigateur. Derrière un proxy unique, le limiteur Node est partagé entre visiteurs ; régler le dispositif d'hébergement en conséquence.

3. Renseigner les mentions légales et la politique de confidentialité : identité, coordonnées professionnelles, responsable, hébergement, gestion des données, destinataires et conservation. Vérifier les références professionnelles et le droit de les citer ; aucun logo de client n'est fourni. Le texte relatif aux 15 ans d'expérience et les marques proviennent des informations antérieurement communiquées par le porteur du projet et doivent être validés avant publication.
4. Configurer le formulaire : définir une destination HTTPS de réception de prospects (CRM, service de notification ou automatisation privée), et un token si le prestataire le requiert. Tester la réception effective et les erreurs sur l'environnement de production. Aucun token n'est fourni ni présent dans le frontend. Le contact ne transmet rien en production sans configuration et signale l'indisponibilité. Le service destinataire doit être autorisé à traiter ces données personnelles.
5. Pour utiliser un hébergement purement statique (Netlify, etc.), publier seulement `public/` pour l'affichage, mais adapter le formulaire et les redirections/headers/sitemap aux fonctionnalités de cet hébergeur avant la publication. La version Node ci-dessus est celle testée avec ses protections ; ne pas publier le dossier complet du projet via un hébergement statique.

## SEO et performances

HTML sémantique, un titre H1 par page, titles et descriptions distincts, contenu spécialisé, maillage interne, URLs de service stables, Open Graph, sitemap XML et robots.txt dynamiques côté serveur, canonical et og:url dérivés de PUBLIC_ORIGIN sur l'environnement de production. Deux polices WOFF locales et aucun chargeur tiers. Pas de tracker ou cookie publicitaire intégré.

Après publication, inspecter les URL dans Search Console, soumettre /sitemap.xml, faire un audit Lighthouse mobile et desktop, vérifier les Core Web Vitals et compléter les contenus réels (études de cas, légitimité locale, témoignages validés). Le référencement naturel dépend aussi de la concurrence, des contenus et de l'autorité du domaine. Aucun score Lighthouse ni classement n'est promis.

## Sécurité du socle

- Route de formulaire standard POST /contact, sans clé, token ou URL de prestataire exposés au navigateur. Elle reste volontairement accessible aux visiteurs : aucune route publique ne peut être rendue secrète par le simple masquage de son nom.
- Fichiers statiques publics servis par liste d'autorisation ; sources serveur, variables d'environnement et documentation hors racine web.
- Vérification d'origine, méthode et type de contenu, validation serveur par liste de champs, tailles et options, honeypot, limites de volume et de fréquence.
- CSP restrictive sans scripts inline, protections contre embedding, MIME sniffing et accès aux fonctionnalités sensibles du navigateur ; HSTS en production.
- Aucun stockage local de prospects par ce modèle ; aucun log de formulaire. Transfert optionnel HTTPS côté serveur avec temporisation et sans redirection.

Ces mesures réduisent la surface d'attaque mais ne garantissent pas une sécurité absolue. La sécurité réelle dépend du déploiement, des mises à jour Node/hébergeur, du proxy, de la gestion des secrets, du service de réception, de la configuration TLS et des audits de production. Faire une recette de sécurité et un test d'intrusion autorisé avant exploitation si besoin.

## Structure

```
agence101/
  public/
    index.html
    expertises/*.html
    mentions-legales.html
    confidentialite.html
    404.html
    styles.css
    main.js
    assets/
  server.mjs
  test.mjs
  package.json
  .env.example
  build_pages.py
  README.md
```

## Validation réalisée

- Tests Node : routes et en-têtes, fichiers privés inaccessibles, absence de token dans le JS, refus de formulaire invalide, origine étrangère, honeypot, champ inattendu, limite de fréquence, mode démo.
- Vérification statique des contenus, liens, ressources et H1, ainsi que syntaxe JS.
- Aucun test de livraison réelle (pas de destination de contact configurée) ni audit externe en production. Le navigateur graphique local n'étant pas installé dans cet environnement, la recette visuelle effective sur desktop/mobile reste à effectuer.
