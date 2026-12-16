// Filtres par catégorie de la page CTF, et bouton de recherche de l'accueil.
// Les deux sont masqués dans le HTML et n'apparaissent que si ce script tourne.
(function () {
  function initFiltres() {
    var groupe = document.querySelector(".kb-filtres");
    if (!groupe) return;
    var boutons = groupe.querySelectorAll("button");
    var lignes = document.querySelectorAll(".kb-liste li");
    var statut = document.querySelector(".kb-statut");

    groupe.hidden = false;
    boutons.forEach(function (bouton) {
      bouton.addEventListener("click", function () {
        var filtre = bouton.dataset.filtre;
        var visibles = 0;
        boutons.forEach(function (b) {
          b.setAttribute("aria-pressed", String(b === bouton));
        });
        lignes.forEach(function (ligne) {
          ligne.hidden = filtre !== "" && ligne.dataset.categorie !== filtre;
          if (!ligne.hidden) visibles++;
        });
        if (statut) statut.textContent = visibles + " writeups affichés";
      });
    });
  }

  function initRecherche() {
    var bouton = document.querySelector(".kb-recherche");
    var bascule = document.querySelector('[data-md-toggle="search"]');
    if (!bouton || !bascule) return;
    bouton.hidden = false;
    bouton.addEventListener("click", function () {
      bascule.click();
      var champ = document.querySelector(".md-search__input");
      if (champ) champ.focus();
    });
  }

  function init() {
    initFiltres();
    initRecherche();
  }

  if (typeof document$ !== "undefined") {
    document$.subscribe(init);
  } else {
    document.addEventListener("DOMContentLoaded", init);
  }
})();
