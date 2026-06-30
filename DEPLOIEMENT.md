# LGV TopoCHANTIER — Guide de déploiement mobile (équipes terrain)

Ce document décrit la mise en production de l'application pour un usage
quotidien par les équipes terrain sur smartphone (Android / iPhone).

---

## 1. Solution retenue : PWA + Supabase + hébergement Vercel

L'application est **déjà** une **Progressive Web App** (PWA) offline-first
(React + Vite + IndexedDB + Service Worker). C'est la solution la plus simple,
robuste et économique :

| Solution | Verdict |
| --- | --- |
| Web responsive simple | ❌ pas de hors-ligne |
| **PWA (déjà construite)** | ✅ **retenue** — installable sans store, hors-ligne, sync, notifications |
| Natif Android/iOS | ❌ 2 codebases, stores payants, maintenance lourde, sans bénéfice ici |

> ⚠️ État actuel : les données sont **locales à chaque appareil** (IndexedDB).
> Pour le **login**, le **filtrage par équipe**, la **synchronisation** entre
> téléphones et l'**historique centralisé**, il faut ajouter un backend.
> Recommandation : **Supabase** (Postgres + Auth + Storage + sécurité par
> rôle), **gratuit** pour démarrer, **zéro serveur à administrer**.

---

## 2. Architecture cible

```
Téléphones (PWA installée)
  • IndexedDB = cache + file d'attente hors-ligne (déjà en place)
  • Service Worker = offline + mises à jour auto (déjà en place)
  • Couche de sync (à ajouter) ⇄ Supabase
        │ HTTPS
        ▼
Supabase
  • Auth (email + mot de passe, rôle)
  • Postgres : taches, archives, equipes, profils, photos
  • Storage : photos géolocalisées
  • RLS : un opérateur ne voit que sa zone
  • Realtime : synchronisation live
        │ Webhook
        ▼
N8N : exports automatiques + notifications Telegram (déjà préparées)

Front hébergé sur Vercel ou Netlify (HTTPS + domaine automatiques, gratuit)
```

---

## 3. Procédure de mise en production

### A. Backend Supabase (~1 h)
1. Créer un projet sur https://supabase.com (offre gratuite).
2. **SQL Editor** → exécuter les migrations (section 5).
3. **Storage** → créer le bucket `photos` (lecture publique, écriture
   authentifiée).
4. **Authentication** → créer les comptes (section 4).

### B. Front (~30 min)
1. `npm run build` (déjà fonctionnel — PWA générée dans `dist/`).
2. Pousser le dépôt sur GitHub, puis le connecter à **Vercel** (ou Netlify) :
   déploiement automatique, **HTTPS et URL fournis gratuitement**.
3. Domaine : URL gratuite `votreprojet.vercel.app`, ou domaine personnalisé
   (~10 €/an) en CNAME — HTTPS automatique (Let's Encrypt).

### C. Mises à jour
Chaque `git push` redéploie. Le Service Worker (`registerType: autoUpdate`)
pousse la nouvelle version aux téléphones au prochain lancement.

---

## 4. Comptes & droits

| Rôle | Droits |
| --- | --- |
| **Administrateur** | Tout : toutes zones, **clôture journalière**, exports, **historique archivé**, gestion comptes + PIN. |
| **Chef d'équipe** | Toutes zones, planification (créer/éditer), Telegram. Pas de gestion des comptes. |
| **Opérateur terrain** | **Sa seule zone** : saisie réalisation / statut / commentaire / **photo géolocalisée**. Ni planification, ni suppression, ni paramètres, ni clôture. |

Création : Supabase → Authentication → Add user (email + mot de passe), puis
une ligne `profils` avec `role` et `zone`.

---

## 5. Migrations SQL (Supabase / Postgres)

```sql
create type role_app as enum ('admin','chef','operateur');

create table profils (
  id uuid primary key references auth.users(id) on delete cascade,
  nom text not null,
  role role_app not null default 'operateur',
  zone text check (zone in ('Z1','Z2','Z3'))
);

create table taches (
  id text primary key,
  zone text not null, lot text, ouvrage text, nature text,
  pk_depart text, pk_fin text, pa bool, pc bool,
  description text, priorite text, statut text, note text,
  source text, date date not null, statut_at text, cree_at timestamptz
);

create table photos (
  id uuid primary key default gen_random_uuid(),
  tache_id text references taches(id),
  url text not null, lat double precision, lng double precision,
  prise_a timestamptz default now(), par uuid references profils(id)
);

create table archives (
  date date primary key, marche text, cloture_a timestamptz,
  donnees jsonb not null
);

-- Sécurité : un opérateur ne voit/édite que sa zone
alter table taches enable row level security;
create policy lecture_zone on taches for select using (
  exists (select 1 from profils p where p.id = auth.uid()
          and (p.role in ('admin','chef') or p.zone = taches.zone)));
create policy maj_realisation on taches for update using (
  exists (select 1 from profils p where p.id = auth.uid()
          and (p.role in ('admin','chef') or p.zone = taches.zone)));

-- Archives : lecture admin, jamais de modification après clôture (immuable)
alter table archives enable row level security;
create policy archives_admin on archives for select using (
  exists (select 1 from profils p where p.id=auth.uid() and p.role='admin'));
```

---

## 6. Accès mobile — pour les équipes (jour 1)

1. **Installer** : ouvrir l'URL dans Chrome (Android) ou Safari (iOS) →
   menu → **« Ajouter à l'écran d'accueil »**. L'app s'installe (icône,
   plein écran), **sans passer par un store**.
2. **Se connecter** : email + mot de passe fournis.
3. **Travailler** : l'opérateur voit **uniquement sa zone**, remplit les
   formulaires, ajoute commentaires et **photos géolocalisées** (appareil
   photo + GPS depuis la page).
4. **Hors-ligne** : tout est enregistré localement immédiatement ; **dès le
   retour du réseau, la file d'attente se synchronise** automatiquement.
5. **Mises à jour** : automatiques au prochain lancement.

---

## 7. Sécurité

- **Authentification** : Supabase Auth (mots de passe hachés, JWT).
- **Sessions** : jetons à expiration + rafraîchissement automatique.
- **Protection des données** : Row Level Security (chaque opérateur cloisonné
  à sa zone) ; archives en lecture admin seule, non modifiables.
- **Sauvegarde** : sauvegardes automatiques Postgres (Supabase) ; côté
  appareil, IndexedDB conserve les saisies non synchronisées.
- **Transport** : HTTPS de bout en bout (Vercel + Supabase).
- **Accès admin local** : un **code PIN** protège déjà le mode CHEF dans
  l'app (le mode TERRAIN reste libre pour les équipes).

---

## 8. Réinitialisation quotidienne (déjà implémentée côté app)

Le cycle est **déjà** opérationnel localement (clôture + archive immuable +
reset N+1 + cycle de dates) :
1. L'admin clique **« Clôturer la journée »** → exports **Excel + PDF**.
2. Snapshot archivé (immuable) ; tâches/réalisations/commentaires du jour
   vidés → **programme N+1 vierge** sur les téléphones à la sync suivante.
3. L'historique reste **consultable par l'admin** (Tableau de bord +
   table `archives` côté backend).
4. (Optionnel) N8N déclenche la clôture à heure fixe + récap Telegram.

Lors du branchement backend, cette logique sera **mirrorée** vers la table
`archives` (aucune réécriture de la logique métier existante).

---

## 9. Modifications restantes côté application

À **ajouter** (sans rien casser) pour passer de « local » à
« multi-équipes synchronisé » :

1. `@supabase/supabase-js` + client (`src/services/supabase.ts`).
2. Écran de **login** + garde de route par rôle.
3. **Couche de synchronisation** `src/services/sync.service.ts`
   (IndexedDB ⇄ Supabase ; push de la file quand online, pull de la zone).
4. **Upload des photos** vers Supabase Storage (déjà capturées et stockées
   localement — voir `photo.service.ts` ; champ `synchronisee`).
5. Miroir de la clôture vers la table `archives`.
6. (Optionnel) Web Push (Telegram couvre déjà les notifications).

Effort estimé : **3 à 5 jours**. Tout le reste (offline, clôture, reset N+1,
tableau de bord, exports, Telegram, photos géolocalisées) **existe déjà**.

---

## 10. Déjà livré dans cette version

- ✅ PWA installable + hors-ligne (Service Worker, manifest).
- ✅ Mode TERRAIN par zone (saisie statut + commentaires).
- ✅ **Photos terrain géolocalisées** (capture appareil photo + GPS,
  compression, stockage IndexedDB, galerie, lien Google Maps) — prêtes à
  synchroniser.
- ✅ Clôture journalière (Excel + PDF), archive immuable, reset N+1, cycle
  de dates, alerte d'ouverture si journée précédente non clôturée.
- ✅ Tableau de bord (programmées / réalisées / taux / bloquées / rendement
  par équipe / historique des journées clôturées).
- ✅ Accès admin protégé par PIN.
