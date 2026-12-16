# Base de connaissances

Mes notes en cybersécurité et réseaux : writeups de CTF (picoCTF principalement), projets perso et travaux pratiques du Bachelor. Site construit avec [MkDocs](https://www.mkdocs.org/) + [Material for MkDocs](https://squidfunk.github.io/mkdocs-material/), hébergé sur GitHub Pages.

**Le site est vivant et modifiable en quelques minutes** : chaque writeup est un simple fichier Markdown, versionné avec le reste du dépôt. Fini le PDF statique refait à la main dès qu'un outil ou une méthodo évolue.

## 📖 Le site

➡️ **[Voir le site en ligne](https://docs.matteo-grech.fr/)**

Chaque writeup propose son propre bouton **« Télécharger en PDF »** sous son titre (impression navigateur stylée — instantané, toujours à jour avec le contenu affiché).

## 📂 Structure

```text
docs/                       ← contenu du site (source de vérité)
├── index.md                ← page d'accueil
├── contributing.md         ← guide pour ajouter un writeup
├── ctf/                    ← writeups, un dossier par catégorie
├── projets/                ← projets perso
└── formation/              ← TP du Bachelor
hooks/writeups.py           ← génère la liste filtrable des writeups
overrides/                  ← ajustements du thème
mkdocs.yml                  ← configuration du site (thème, plugins, navigation)
requirements.txt            ← dépendances Python (mkdocs, thème)
.github/workflows/deploy.yml← build + déploiement automatique sur GitHub Pages
```

Les catégories reprennent la même organisation que l'ancien classement par dossiers (Cryptography, Forensic, General skills, Reverse Engineering, Web exploitation) : 23 writeups au total.

## 🚀 Développer en local

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

mkdocs serve
```

Le site est servi sur `http://127.0.0.1:8000` avec rechargement automatique à chaque sauvegarde.

## ✍️ Ajouter un writeup

Voir le guide détaillé : [docs/contributing.md](docs/contributing.md) (aussi disponible sur le site, page « Contribuer »).

En résumé : créer un fichier `.md` dans le bon dossier de catégorie à partir du squelette fourni, l'ajouter au tableau de sa catégorie (`index.md`) et à la section `nav:` de `mkdocs.yml`, puis `git push` — le site se reconstruit automatiquement.

## ⚙️ Activer l'hébergement (GitHub Pages)

1. Sur GitHub : **Settings → Pages → Build and deployment → Source : GitHub Actions**.
2. Pousser sur `main` déclenche `.github/workflows/deploy.yml`, qui build le site avec MkDocs et le déploie.
3. L'URL du site apparaît ensuite dans **Settings → Pages** (généralement `https://subnau940.github.io/CTF-Test-MkDocs/`).

## 🧩 Pile technique

- [MkDocs](https://www.mkdocs.org/) — générateur de site statique à partir de Markdown
- [Material for MkDocs](https://squidfunk.github.io/mkdocs-material/) — thème (recherche, navigation, coloration syntaxique), avec la même identité visuelle que [matteo-grech.fr](https://www.matteo-grech.fr/)
- Bouton PDF par writeup — impression navigateur stylée via CSS `@media print` dédié, sans dépendance serveur
- GitHub Actions + GitHub Pages — build et hébergement automatiques
