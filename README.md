# LGV TopoCHANTIER

Application web progressive (PWA) de gestion des équipes topographiques sur le
chantier LGV **KENITRA / MARRAKECH — TOARC 2**. Conçue pour un usage quotidien
sur tablette (techniciens terrain) et desktop (chef de chantier).

## Stack

React 18 · TypeScript · Vite · Tailwind CSS v3 (pur, sans librairie de
composants) · Zustand · React Query · React Router v6 · PDF.js · Recharts ·
IndexedDB (`idb`) · jsPDF · lucide-react · Vite PWA.

## ⚠️ Prérequis : installer Node.js

Node.js **n'est pas installé** sur cette machine — il est indispensable.

1. Télécharger la version **LTS** depuis <https://nodejs.org> (installeur `.msi`).
2. Installer, **cocher « Add to PATH »**, puis **rouvrir le terminal**.
3. Vérifier :

   ```powershell
   node -v   # doit afficher v20.x ou plus
   npm -v
   ```

## Démarrage

```powershell
npm install     # installe les dépendances
npm run dev     # serveur de dev → http://localhost:5173
```

Autres scripts :

```powershell
npm run build     # build de production (tsc + vite)
npm run preview   # prévisualise le build
npm run lint      # vérification TypeScript (tsc --noEmit)
```

## Utilisation

- Bascule **TERRAIN / CHEF** en haut à droite (persistée).
- **Chef** : Import PDF · Flux en direct · Zones · Bilan · Programme · Telegram.
- **Terrain** : sélection de zone (Z1/Z2/Z3) → Programme (workflow
  Achevée / Conforme / NC) et + Ajouter.

L'application **démarre vide** : les données proviennent de l'import du PDF
« Plan de Contrôle Topographique Journalier » ou de la saisie manuelle. Toutes
les données sont persistées hors-ligne dans IndexedDB.

### Jeu d'essai (développement)

Pour peupler l'interface sans PDF, ouvrir la console du navigateur (mode dev)
et lancer :

```js
seedDemo();
```

## Telegram

Configurer dans **Chef → Telegram** : créer un bot via `@BotFather`, coller le
token, désactiver le mode confidentialité, renseigner les `chat_id` par équipe,
puis activer les déclencheurs automatiques. Un panneau de test permet de valider
l'envoi.

## Architecture

```
src/
├── app/         App, router, providers (hydratation IndexedDB)
├── features/    auth · zones · tasks · pdf-import · live-feed · stats · telegram · terrain
├── components/  ui (primitifs) · layout · domain (TaskCard, ZoneCard, FeedItem, MetricCard)
├── store/       tasks · zones · feed · config (Zustand + persistance idb)
├── services/    pdf.parser · telegram · db · export · seed
├── hooks/       useZoneTasks · useDailyStats · useTelegramNotify
└── types/       domain.ts · constants.ts
```
