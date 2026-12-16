// Accueil : défilement horizontal sur grand écran et petites démonstrations.
// Sans ce script, les cadres s'empilent et tous les liens restent accessibles.
(function () {
  var arret = null;

  function tourner(texte, cle) {
    return texte.replace(/[a-z]/gi, function (c) {
      var base = c <= "Z" ? 65 : 97;
      return String.fromCharCode(((c.charCodeAt(0) - base + cle) % 26) + base);
    });
  }

  function demos(signal) {
    var rot = document.querySelector('[data-essai="rot13"]');
    var mot = rot.querySelector(".kb-rot");
    var chiffre = mot.textContent;
    rot.querySelector("input").addEventListener("input", function (e) {
      var cle = Number(e.target.value);
      rot.querySelector("output").textContent = cle;
      mot.textContent = tourner(chiffre, cle);
      mot.classList.toggle("kb-rot--trouve", cle === 13);
    }, { signal: signal });

    var hs = document.querySelector('[data-essai="handshake"]');
    var rejouer = hs.querySelector("button");
    var echange = hs.querySelector(".kb-echange");
    rejouer.hidden = false;
    rejouer.addEventListener("click", function () {
      echange.classList.remove("kb-joue");
      void echange.offsetWidth;
      echange.classList.add("kb-joue");
    }, { signal: signal });

    var lacp = document.querySelector('[data-essai="lacp"]');
    var couper = lacp.querySelector("button");
    couper.hidden = false;
    couper.addEventListener("click", function () {
      var coupe = lacp.querySelector("svg").classList.toggle("kb-coupe");
      couper.textContent = coupe ? "Rebrancher" : "Couper un câble";
      lacp.querySelector(".kb-etat").textContent = coupe
        ? "Un câble en moins, aucune coupure : l'autre prend tout le trafic."
        : "Coupe-en un pour voir.";
    }, { signal: signal });
  }

  function drapeau(signal) {
    var tissu = document.querySelector(".kb-drapeau__tissu");
    var calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function onde(t) {
      if (signal.aborted) return;
      var haut = [], bas = [];
      for (var i = 0; i <= 18; i++) {
        var x = 100 + i * 17;
        var y = Math.sin(i * 0.42 - t / 620) * i * 1.15;
        haut.push(x + " " + (78 + y));
        bas.unshift(x + " " + (290 + y));
      }
      tissu.setAttribute("d", "M" + haut.concat(bas).join("L") + "Z");
      if (!calme) requestAnimationFrame(onde);
    }
    onde(0);
  }

  function defilement(piste, signal) {
    var vue = piste.querySelector(".kb-vue");
    var bande = piste.querySelector(".kb-bande");
    var regle = piste.querySelector(".kb-regle");
    var cadres = Array.from(piste.querySelectorAll(".kb-cadre"));
    var large = matchMedia("(min-width: 1000px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)");
    var course = 0, haut = 0;

    var fenetre = document.createElement("span");
    fenetre.className = "kb-fenetre";
    regle.replaceChildren(fenetre);
    var boutons = cadres.map(function (cadre) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", cadre.dataset.nom);
      b.title = cadre.dataset.nom;
      b.addEventListener("click", function () { aller(cadre, "smooth"); }, { signal: signal });
      regle.append(b);
      return b;
    });

    function position(cadre) {
      return Math.min(course, Math.max(0, cadre.offsetLeft + cadre.offsetWidth / 2 - vue.clientWidth / 2));
    }
    function debut() { return piste.getBoundingClientRect().top + scrollY - haut; }
    function aller(cadre, behavior) { scrollTo({ top: debut() + position(cadre), behavior: behavior }); }

    function bouger() {
      if (!large.matches) return;
      var x = Math.min(course, Math.max(0, haut - piste.getBoundingClientRect().top));
      bande.style.transform = "translate3d(" + -x + "px,0,0)";
      var etapes = cadres.map(position), i = 0;
      while (i < etapes.length - 2 && x > etapes[i + 1]) i++;
      var p = i + (x - etapes[i]) / Math.max(1, etapes[i + 1] - etapes[i]);
      fenetre.style.transform = "translateX(" + p * 100 + "%)";
      boutons.forEach(function (b, n) { b.setAttribute("aria-current", String(n === Math.round(p))); });
    }
    function mesurer() {
      piste.classList.toggle("kb-piste--large", large.matches);
      regle.hidden = !large.matches;
      if (!large.matches) { piste.style.height = bande.style.transform = ""; return; }
      haut = document.querySelector(".md-header").offsetHeight;
      piste.style.setProperty("--kb-haut", haut + "px");
      course = bande.scrollWidth - vue.clientWidth;
      piste.style.height = course + innerHeight - haut + "px";
      bouger();
    }
    addEventListener("scroll", bouger, { passive: true, signal: signal });
    addEventListener("resize", mesurer, { signal: signal });
    // Clavier : le cadre qui reçoit le focus est amené à l'écran.
    bande.addEventListener("focusin", function (e) {
      vue.scrollLeft = 0;
      if (large.matches && e.target.matches(":focus-visible")) aller(e.target.closest(".kb-cadre"), "auto");
    }, { signal: signal });
    document.fonts.ready.then(function () { if (!signal.aborted) mesurer(); });
    mesurer();
  }

  function init() {
    if (arret) arret.abort();
    arret = null;
    var piste = document.querySelector(".kb-piste");
    if (!piste) return;
    arret = new AbortController();
    demos(arret.signal);
    drapeau(arret.signal);
    defilement(piste, arret.signal);
  }

  if (typeof document$ !== "undefined") {
    document$.subscribe(init);
  } else {
    document.addEventListener("DOMContentLoaded", init);
  }
})();
