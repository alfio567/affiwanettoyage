# Recevoir les demandes de devis (Google Sheets + email)

Chaque demande envoyée depuis le formulaire du site :
- s'ajoute comme une nouvelle ligne dans un tableau Google Sheets ;
- envoie un email d'alerte à `contact@afiwagroupe.com`.

C'est gratuit et il n'y a pas de limite de 50 demandes par mois. La seule limite concerne les emails d'alerte : environ 100 par jour avec un compte Gmail gratuit. Au-delà, les demandes continuent quand même d'arriver dans le tableau.

Installation : environ 10 minutes, une seule fois.

## 1. Créer le tableau
1. Va sur https://sheets.google.com et crée un tableau vide.
2. Nomme-le par exemple **AFIWA - Demandes de devis**.

## 2. Coller le script
1. Dans le tableau, ouvre le menu **Extensions > Apps Script**.
2. Efface tout le code présent, puis colle le contenu du fichier `google-apps-script/demandes.gs`.
3. Si besoin, change l'adresse `NOTIFY_EMAIL` en haut du script.
4. Clique sur l'icône **Enregistrer** (la disquette).

## 3. Mettre le script en ligne
1. Clique sur **Déployer > Nouveau déploiement**.
2. Clique sur la roue dentée à côté de « Sélectionner le type », puis choisis **Application Web**.
3. Remplis les réglages :
   - **Exécuter en tant que** : *Moi*
   - **Qui peut accéder** : *Tout le monde*
4. Clique sur **Déployer**, puis sur **Autoriser l'accès** et choisis ton compte Google.
   - Si Google affiche « Google n'a pas validé cette application », clique sur **Paramètres avancés**, puis **Accéder à … (non sécurisé)**. C'est normal : c'est ton propre script.
5. Copie l'**URL de l'application Web**. Elle se termine par `/exec`.

## 4. Brancher le site
Dans `file.js`, colle l'URL entre les guillemets :

```js
const FORM_ENDPOINT = "https://script.google.com/macros/s/XXXXXXXX/exec";
```

## 5. Tester
1. Ouvre le site, remplis le formulaire et envoie.
2. Une ligne doit apparaître dans l'onglet **Demandes** du tableau, et l'email d'alerte doit arriver.

## Utilisation au quotidien
- La colonne **Statut** vaut « Nouveau » au départ. Tu peux la changer à la main (« Rappelé », « Devis envoyé », « Signé »…) pour suivre chaque client.
- Pour partager le tableau avec ton ami ou ton équipe, utilise le bouton **Partager** de Google Sheets.
- Si tu modifies le script plus tard, va dans **Déployer > Gérer les déploiements**, clique sur le crayon, choisis la version **Nouvelle version**, puis **Déployer**. L'URL ne change pas.
