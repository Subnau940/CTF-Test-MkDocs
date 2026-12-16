---
title: Contribuer
---

# ✍️ Contribuer

Ce site est ouvert à la suggestion : que tu sois passé par un writeup et que tu aies repéré un truc à améliorer, ou que tu veuilles proposer un tout nouveau writeup, tout se fait via GitHub — jamais directement sur le site.

## Pourquoi suggérer une modif ?

Quelques exemples de contributions utiles sur un writeup existant :

- **Un outil a évolué** — nouvelle version, interface changée, commande dépréciée ou remplacée.
- **Une autre façon d'obtenir le flag** — une méthode alternative, plus rapide ou plus propre que celle décrite.
- **Une anecdote ou un piège** rencontré en refaisant le challenge, qui manque dans le writeup actuel.
- **Une erreur ou une imprécision** à corriger.
- **Une ressource plus à jour** — un lien mort, un meilleur article de référence, etc.

## Améliorer un writeup existant

<div id="contribute-target-slot"></div>

Si tu es arrivé ici en cliquant sur *« Suggérer une amélioration »* depuis un writeup, un bouton vers le fichier exact de ce writeup apparaît juste au-dessus de ce paragraphe.

Sinon, trouve directement le fichier dans [`docs/`](https://github.com/Subnau940/CTF-Test-MkDocs/tree/main/docs) sur GitHub (`ctf/` pour les writeups, un dossier par catégorie ; `projets/` pour les projets perso, `formation/` pour les TP du Bachelor).

Une fois sur le fichier GitHub :

1. Clique sur l'icône crayon (**Edit this file**) en haut à droite du fichier.
2. Modifie le contenu — GitHub bascule automatiquement en édition sur ta propre copie (un *fork*) si tu n'as pas les droits d'écriture sur ce repo.
3. En bas de page, clique **Propose changes** puis **Create pull request**.

Ta proposition arrive dans une Pull Request que je relis et fusionne moi-même — rien n'est jamais appliqué directement sur le site.

## Ajouter un nouveau writeup

### 1. Créer le fichier

Dans le dossier de la catégorie concernée (`docs/ctf/cryptography/`, `docs/ctf/forensic/`, `docs/ctf/general-skills/`, `docs/ctf/reverse-engineering/`, `docs/ctf/web-exploitation/`), crée un fichier `mon-challenge.md` (nom en minuscules, tirets, sans accents).

### 2. Copier ce squelette

````markdown
---
title: "Nom du challenge"
---

# 🔑 Nom du challenge

**Plateforme :** picoCTF · **Catégorie :** Cryptography · **Difficulté :** *Easy*{: .badge-easy}
{: .ctf-meta}

!!! success "Flag"
    `picoCTF{...}`

## Résumé de la faille

Une ou deux phrases : c'est quoi la vulnérabilité, en clair.

## Le concept

Explique le *pourquoi* de la faille — le mécanisme général, pas juste ce challenge précis.

## Méthodo — les étapes

1. Première étape
2. Deuxième étape

```bash
commande-utilisée --avec des options
```

## Outils utilisés

| Outil | Rôle |
| :--- | :--- |
| CyberChef | ... |

## ✅ Réflexes à retenir

- Point clé n°1
- Point clé n°2

## 🏢 Dans la vraie vie

Comment cette faille se manifeste en dehors d'un CTF, et comment s'en protéger.
````

### 3. Ajouter la page à la liste et à la navigation

Dans le fichier `index.md` de la catégorie, ajoute une ligne au tableau. C'est elle qui fait apparaître le writeup dans la liste filtrable de la page [CTF](ctf/index.md) :

```markdown
| [Mon challenge](mon-challenge.md) | La faille exploitée, en quelques mots | *Easy*{: .badge-easy} |
```

Puis ouvre `mkdocs.yml` à la racine du repo, et ajoute une ligne dans la section `nav:` sous la bonne catégorie :

```yaml
  - Cryptography:
      - ctf/cryptography/index.md
      - Mon challenge: ctf/cryptography/mon-challenge.md   # <- nouvelle ligne
```

### 4. Prévisualiser en local (optionnel mais conseillé)

```bash
pip install -r requirements.txt
mkdocs serve
```

Le site est servi sur `http://127.0.0.1:8000` avec rechargement automatique à chaque sauvegarde.

### 5. Push

```bash
git add docs/ mkdocs.yml
git commit -m "Ajoute le writeup <nom du challenge>"
git push
```

Le site se régénère automatiquement sur GitHub Pages en 1 à 2 minutes.

## Badges de difficulté

Sur la ligne de métadonnées, entoure la valeur de difficulté avec `*...*{: .classe}` pour obtenir un badge coloré, et ajoute `{: .ctf-meta}` juste en dessous pour styler toute la ligne comme un bandeau :

```markdown
**Plateforme :** picoCTF · **Catégorie :** Cryptography · **Difficulté :** *Easy*{: .badge-easy}
{: .ctf-meta}
```

Classes disponibles : `.badge-intro` (bleu), `.badge-easy` (vert), `.badge-medium` (jaune), `.badge-hard` (rouge).

## Bouton "Télécharger en PDF"

Rien à faire : dès qu'une page contient un bloc `!!! success "Flag"`, le bouton de téléchargement PDF (impression navigateur stylée) apparaît automatiquement sous la ligne de métadonnées — c'est ce qui identifie une page comme étant un writeup de challenge plutôt qu'une page d'index.

## Blocs utiles (admonitions Material)

```markdown
!!! success "Flag"
    `picoCTF{...}`

!!! warning "Piège rencontré"
    Détail du piège.

!!! tip "Astuce"
    Un raccourci ou une astuce.

!!! danger "Faille critique"
    Pour insister sur la gravité d'une vulnérabilité.
```
