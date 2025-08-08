# KALK / KLAR — Générateur photo → affiche (clé en main, v2)

Next.js 14 + OpenAI Images (gpt-image-1) + **Export PDF A3 côté client (pdf-lib)**.
- Preset **KALK** chargé par défaut (laisser le champ vide = KALK).
- Bouton **Exporter en PDF A3** (marge blanche 20 mm).

## Démarrage local
1. `npm i`
2. Copie `.env.example` → `.env.local` et renseigne `OPENAI_API_KEY`
3. `npm run dev`
4. Ouvre http://localhost:3000

## Déploiement Vercel
- Import Project → sélectionne ce dossier/zip
- Variable d’environnement **OPENAI_API_KEY**
- Build & Deploy — c’est tout.

## Notes
- `/api/generate` garde la clé côté serveur.
- Export PDF 100 % navigateur, instantané.
