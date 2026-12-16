---
title: Accueil
template: home.html
hide:
  - navigation
  - toc
search:
  exclude: true
---

<div class="kb-piste" markdown="1">
<div class="kb-vue" markdown="1">
<div class="kb-regle" role="group" aria-label="Rubriques" hidden></div>
<div class="kb-bande" markdown="1">

<section class="kb-cadre kb-cadre--intro" data-nom="Accueil" markdown="1">
<div class="kb-cadre__texte" markdown="1">

# Je garde le pourquoi, pas seulement le flag.

La base de connaissances de Mattéo Grech, en cybersécurité et réseaux. Pour chaque sujet : la faille, la méthode, les erreurs et ce qu'il faut en retenir.

<div class="kb-actions" markdown="1">
[Lire les %NB_WRITEUPS% writeups](ctf/index.md){ .md-button .md-button--primary }
<button type="button" class="md-button kb-recherche" hidden>Rechercher une notion</button>
</div>
</div>
<svg class="kb-drapeau" viewBox="70 40 330 460" preserveAspectRatio="xMinYMax slice" aria-hidden="true"><path class="kb-drapeau__tissu" d="M100 78H400V290H100Z"/><rect x="86" y="60" width="14" height="440"/></svg>
</section>

<section class="kb-cadre" data-nom="CTF" markdown="1">
<div class="kb-cadre__texte" markdown="1">

## CTF

%NB_WRITEUPS% challenges résolus, classés par faille exploitée.

- [Attaque Boneh-Durfee sur RSA](ctf/cryptography/small-trouble.md)
- [Binaire SUID sous débogueur](ctf/reverse-engineering/bypassme.md)
- [Détection de timestomping](ctf/forensic/timeline-0.md)
- [Vol de session web](ctf/web-exploitation/old-sessions.md)

[Tous les writeups](ctf/index.md){ .md-button .md-button--primary }
</div>
<div class="kb-essai" data-essai="rot13" markdown="1">
**À toi d'essayer :** ce mot est chiffré par un simple décalage de l'alphabet. Trouve la clé.

<p class="kb-rot" aria-live="polite">cvpbPGS</p>
<label class="kb-curseur"><span>Décalage : <output>0</output></span><input type="range" min="0" max="25" value="0"></label>

[Le writeup de ce challenge](ctf/cryptography/rot13.md)
</div>
</section>

<section class="kb-cadre" data-nom="Projets" markdown="1">
<div class="kb-cadre__texte" markdown="1">

## Projets

Mes projets perso racontés comme un carnet de bord, bugs et remises en question compris.

- [Capturer un handshake WPA2 avec un ESP32](projets/esp32-wifi-handshake.md)
- [Un agent IA de pentest, en local](projets/ia-heretic.md)

[Voir les projets](projets/index.md){ .md-button .md-button--primary }
</div>
<div class="kb-essai" data-essai="handshake" markdown="1">
**Ce que capture l'ESP32 :** quatre messages, et jamais le mot de passe. WPA2 ne se casse pas, il se devine.

<div class="kb-echange kb-joue" role="img" aria-label="Quatre messages échangés entre la box et le mobile, de M1 à M4"><span class="kb-pair">Box</span><span class="kb-messages"><span class="kb-msg" style="--n:0"><b>M1</b></span><span class="kb-msg kb-msg--retour" style="--n:1"><b>M2</b></span><span class="kb-msg" style="--n:2"><b>M3</b></span><span class="kb-msg kb-msg--retour" style="--n:3"><b>M4</b></span></span><span class="kb-pair">Mobile</span></div>
<button type="button" class="md-button" hidden>Rejouer l'échange</button>
</div>
</section>

<section class="kb-cadre" data-nom="Formation" markdown="1">
<div class="kb-cadre__texte" markdown="1">

## Formation

Les travaux pratiques réseau et sécurité de mon Bachelor, montés et testés en lab.

- [VLAN, routage inter-VLAN et ACL](formation/vlan-routage-acl.md)
- [Haute disponibilité : HSRP, STP, LACP](formation/haute-disponibilite.md)
- [Routage dynamique : RIP et OSPF](formation/routage-dynamique.md)
- [MITM : ARP et DNS spoofing](formation/mitm-arp-dns.md)

[Voir les travaux pratiques](formation/index.md){ .md-button .md-button--primary }
</div>
<div class="kb-essai" data-essai="lacp" markdown="1">
<p aria-live="polite"><strong>Deux câbles agrégés n'en font qu'un.</strong> <span class="kb-etat">Coupe-en un pour voir.</span></p>

<div class="kb-schema"><svg class="kb-lacp" viewBox="0 0 640 220" role="img" aria-label="Deux switchs reliés par deux câbles agrégés"><path class="kb-cable kb-cable--haut" d="M130 75H510"/><path class="kb-cable" d="M130 145H510"/><g class="kb-haut"><circle cx="130" cy="75" r="10"/><circle class="kb-p2" cx="130" cy="75" r="10"/></g><circle cx="130" cy="145" r="10"/><circle class="kb-p2" cx="130" cy="145" r="10"/><g class="kb-bis"><circle class="kb-p3" cx="130" cy="145" r="10"/><circle class="kb-p4" cx="130" cy="145" r="10"/></g><rect x="5" y="40" width="130" height="140"/><rect x="505" y="40" width="130" height="140"/><text x="70" y="118">Switch 1</text><text x="570" y="118">Switch 2</text></svg></div>

<button type="button" class="md-button" hidden>Couper un câble</button>
</div>
</section>

</div>
</div>
</div>
