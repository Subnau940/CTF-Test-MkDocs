---
title: Accueil
hide:
  - navigation
  - toc
search:
  exclude: true
---

# Je garde le pourquoi, pas seulement le flag. {: .kb-titre }

La base de connaissances de Mattéo Grech, en cybersécurité et réseaux : writeups de CTF, projets perso et travaux pratiques. Pour chaque sujet, la faille, la méthode, les erreurs et les fausses pistes.
{: .kb-intro }

<div class="kb-actions" markdown>
[Parcourir les %NB_WRITEUPS% writeups](ctf/index.md){ .md-button .md-button--primary }
<button type="button" class="md-button kb-recherche" hidden>Rechercher une notion</button>
</div>

## Projets documentés

<div class="kb-projet" markdown>
<div class="kb-projet__texte" markdown>
### [Capturer un handshake WPA2 avec un ESP32](projets/esp32-wifi-handshake.md)

Un ESP32 à quelques euros transformé en outil d'audit Wi-Fi, testé sur mon propre réseau : reconnaissance, deauth ciblée, export `.cap`, puis crack hors ligne.

La conclusion tient en une phrase : WPA2 ne se casse pas, il se devine.
</div>
<div class="kb-projet__image" markdown>
![Interface web du firmware : liste des réseaux détectés, identifiants floutés](projets/assets/esp32-wifi/01-dashboard-complet.png){ loading=lazy }
</div>
</div>

<div class="kb-projet" markdown>
<div class="kb-projet__texte" markdown>
### [Un agent IA de pentest, en local](projets/ia-heretic.md)

Un modèle Qwen3-8B dont j'ai retiré les refus, puis un harnais Python qui le laisse exécuter des commandes sur une Kali de lab isolé.

Le carnet de bord raconte aussi ce qui a coincé, à commencer par les hallucinations.
</div>
<dl class="kb-mesures">
<div><dt>Refus restants</dt><dd>6 sur 100</dd></div>
<div><dt>Divergence KL</dt><dd>0,0735</dd></div>
<div><dt>Optimisation</dt><dd>200 essais, 2 h 17</dd></div>
</dl>
</div>

## Par où commencer dans les writeups

<!-- selection: cryptography/small-trouble.md, reverse-engineering/bypassme.md, forensic/timeline-0.md, web-exploitation/old-sessions.md -->

[Voir les %NB_WRITEUPS% writeups](ctf/index.md)

## Travaux pratiques du Bachelor

<div class="kb-tp" markdown>

- [VLAN, routage inter-VLAN et ACL](formation/vlan-routage-acl.md)

    Segmenter par métier, router, puis cloisonner.

- [Haute disponibilité : HSRP, STP, LACP](formation/haute-disponibilite.md)

    Chaque mécanisme validé par une panne provoquée.

- [Routage dynamique : RIP et OSPF](formation/routage-dynamique.md)

    Deux domaines interconnectés par redistribution.

- [MITM : ARP et DNS spoofing](formation/mitm-arp-dns.md)

    L'attaque en lab isolé, puis les contre-mesures.

</div>

## Une erreur, une meilleure méthode ?

Le site est ouvert aux suggestions, sur chaque page. Voir [comment contribuer](contributing.md), ou découvrir [mon parcours et mes projets](https://www.matteo-grech.fr/) sur mon portfolio.
