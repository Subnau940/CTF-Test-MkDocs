"""Hook MkDocs : liste des writeups et nettoyage des titres.

Source unique : les tableaux « Challenge | Concept | Difficulté » des pages
docs/ctf/<catégorie>/index.md. Ajouter une ligne à l'un d'eux suffit pour que
le writeup apparaisse dans la liste filtrable de la page CTF.

Repères utilisables dans une page Markdown :
  <!-- writeups -->                          liste complète, avec filtres
  <!-- selection: crypto/a.md, web/b.md -->  quelques writeups choisis
  %NB_WRITEUPS%                              nombre total de writeups
"""

import html
import logging
import re

log = logging.getLogger("mkdocs.hooks.writeups")

LIGNE = re.compile(
    r"^\|\s*\[(?P<nom>[^\]]+)\]\((?P<fichier>[\w-]+\.md)\)\s*"
    r"\|\s*(?P<concept>.+?)\s*"
    r"\|\s*\*(?P<niveau>[^*]+)\*\{:\s*\.(?P<badge>badge-[a-z]+)\s*\}\s*\|\s*$",
    re.M,
)
INDEX_CATEGORIE = re.compile(r"^ctf/([\w-]+)/index\.md$")
SELECTION = re.compile(r"<!--\s*selection:\s*(.+?)\s*-->")
TITRE_CATEGORIE = re.compile(r"^title:\s*\"?(.+?)\"?\s*$", re.M)
CLOTURE = re.compile(r"^\s*(`{3,}|~{3,})")
EMOJI_TITRE = re.compile(r"^(#{1,6}\s+)[^\w\s\[\](){}`*_\"'«<!&]+\s+")

writeups: list[dict] = []


def on_files(files, config):
    """Relit les tableaux de catégories à chaque build."""
    writeups.clear()
    pages = {f.src_uri: f for f in files.documentation_pages()}
    for uri, fichier in sorted(pages.items()):
        trouve = INDEX_CATEGORIE.match(uri)
        if not trouve:
            continue
        dossier = trouve.group(1)
        texte = fichier.content_string
        titre = TITRE_CATEGORIE.search(texte)
        for m in LIGNE.finditer(texte):
            cible = f"ctf/{dossier}/{m['fichier']}"
            if cible not in pages:
                log.warning("%s : lien vers une page absente (%s)", uri, cible)
                continue
            writeups.append(
                {
                    "uri": cible,
                    "fichier": pages[cible],
                    "dossier": dossier,
                    "categorie": titre.group(1) if titre else dossier,
                    "nom": m["nom"],
                    "concept": m["concept"],
                    "niveau": m["niveau"],
                    "badge": m["badge"],
                }
            )

    listes = {w["uri"] for w in writeups}
    for uri in pages:
        if re.match(r"^ctf/[\w-]+/[\w-]+\.md$", uri) and not uri.endswith("index.md") and uri not in listes:
            log.warning("%s n'apparaît pas dans le tableau de sa catégorie (index.md)", uri)
    return files


def _texte(markdown):
    """Échappe le texte et rend le seul Markdown utilisé dans les tableaux : `code`."""
    return re.sub(r"`([^`]+)`", r"<code>\1</code>", html.escape(markdown, quote=False))


def _liste(elements, page):
    lignes = []
    for w in elements:
        url = html.escape(w["fichier"].url_relative_to(page.file))
        lignes.append(
            f'<li data-categorie="{w["dossier"]}"><a href="{url}">'
            f'<span class="kb-concept">{_texte(w["concept"])}</span> '
            f'<span class="kb-nom">{_texte(w["nom"])}</span> '
            f'<span class="kb-categorie">{_texte(w["categorie"])}</span> '
            f'<span class="{w["badge"]}">{_texte(w["niveau"])}</span>'
            "</a></li>"
        )
    return '<ul class="kb-liste">' + "".join(lignes) + "</ul>"


def _filtres():
    categories = {}
    for w in writeups:
        categories.setdefault(w["dossier"], [w["categorie"], 0])[1] += 1
    boutons = [f'<button type="button" data-filtre="" aria-pressed="true">Tout <span>{len(writeups)}</span></button>']
    boutons += [
        f'<button type="button" data-filtre="{d}" aria-pressed="false">{_texte(nom)} <span>{n}</span></button>'
        for d, (nom, n) in categories.items()
    ]
    # Masqués par défaut : writeups.js les affiche, ils ne servent à rien sans lui.
    return (
        '<div class="kb-filtres" role="group" aria-label="Filtrer par catégorie" hidden>'
        + "".join(boutons)
        + '</div><p class="kb-statut" role="status"></p>'
    )


def _sans_emoji(markdown):
    """Retire l'emoji en tête des titres affichés, sans toucher aux sources ni aux blocs de code."""
    lignes, cloture = [], None
    for ligne in markdown.split("\n"):
        m = CLOTURE.match(ligne)
        if m:
            marque = m.group(1)
            if cloture is None:
                cloture = marque
            elif marque[0] == cloture[0] and len(marque) >= len(cloture):
                cloture = None
        elif cloture is None:
            ligne = EMOJI_TITRE.sub(r"\1", ligne)
        lignes.append(ligne)
    return "\n".join(lignes)


def on_page_markdown(markdown, page, config, files):
    markdown = _sans_emoji(markdown).replace("%NB_WRITEUPS%", str(len(writeups)))
    if "<!-- writeups -->" in markdown:
        markdown = markdown.replace("<!-- writeups -->", _filtres() + "\n\n" + _liste(writeups, page))

    def selection(m):
        choisis = []
        for nom in (n.strip() for n in m.group(1).split(",")):
            w = next((w for w in writeups if w["uri"] == f"ctf/{nom}"), None)
            if w:
                choisis.append(w)
            else:
                log.warning("%s : writeup inconnu dans la sélection (%s)", page.file.src_uri, nom)
        return _liste(choisis, page)

    return SELECTION.sub(selection, markdown)
