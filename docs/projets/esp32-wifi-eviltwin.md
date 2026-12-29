---
title: ESP32 — Evil Twin : rogue AP, captive portal & auto-join
type: documentation-projet
statut: terminé
cree: 2026-12-24
tags: [cyber, wifi, esp32, 802.11, evil-twin, rogue-ap, captive-portal, deauth, esp-now, pmf, mitm]
---

# 📡 ESP32 — Evil Twin : rogue AP, captive portal & auto-join

> [!abstract] En une phrase
> Faire **croire** à un appareil qu'il parle à sa box, alors qu'il parle à un ESP32 à quelques euros : cloner un réseau (SSID + BSSID), **rabattre** la victime dessus par deauth, lui servir un **portail captif** pour voler le mot de passe — ou, si on a déjà la clé, la faire **basculer toute seule** pour intercepter son trafic.

Ce document est le **module 03** du projet *ESP32 Pentest Hub*. Il suit la reconnaissance (module 01 — scan, sniffer, SSID masqué) et la [capture/crack de handshake WPA2](esp32-wifi-handshake.md) (module 02). On avait appris à **écouter**, puis à **voler une poignée de main** ; maintenant on apprend à **se faire passer pour le réseau**.

Spoiler honnête, et c'est tout l'intérêt du module : **l'attaque « parfaite » (le tél bascule tout seul) ne marche PAS contre une cible moderne durcie.** On va voir exactement pourquoi — et ce mur-là est plus instructif que n'importe quel succès.

![Pilotage de l'evil twin depuis le hub : cible, mode de deauth, chiffrement, BSSID, intensité, et télémétrie du twin.](assets/esp32-wifi/07-panneau-eviltwin.png)
*Le pilotage de l'evil twin depuis le hub : cible, mode de deauth, chiffrement (ouvert/WPA2), BSSID cloné ou décalé, intensité. En bas, la télémétrie renvoyée par le twin (victimes MAC+IP). Données de lab, entièrement anonymisées.*

| | |
|---|---|
| **Cible** | Mon réseau Wi-Fi perso (box domestique, 2,4 GHz) + mon propre téléphone |
| **Environnement** | Lab fermé, réseau isolé, matériel m'appartenant |
| **Matériel** | 3 × ESP32-WROOM-32 (hub / twin / victime de test) |
| **Cadre** | 100 % équipement personnel — deauth limité à mes propres appareils |

---

## 1. Le concept : c'est quoi un evil twin ?

Un **evil twin** (« jumeau maléfique »), c'est un **faux point d'accès** qui copie l'identité d'un vrai : même nom (SSID), parfois même adresse (BSSID). L'idée n'est pas de casser du chiffrement — c'est d'exploiter la **confiance** : un appareil qui « connaît » un réseau s'y reconnecte **sans rien demander à l'utilisateur**.

Deux façons de s'en servir, selon qu'on connaît ou non le mot de passe :

```mermaid
flowchart TD
    A[Evil Twin : je clone le réseau] --> B{Je connais<br/>le mot de passe ?}
    B -->|Non| C[Twin OUVERT + captive portal]
    C --> C2[La victime tape son mdp<br/>dans mon faux portail → capturé]
    B -->|Oui| D[Twin WPA2 avec la vraie clé]
    D --> D2[La victime rejoint en silence<br/>→ interception / MITM]
```

> [!info] Pourquoi les deux cas sont fondamentalement différents
> Sans la clé, je ne peux **pas** monter un WPA2 que le tél rejoint tout seul (le 4-way handshake exige le mot de passe — cf. [module 02](esp32-wifi-handshake.md)). Je monte donc un AP **ouvert** du même nom, et je mise sur l'humain (le portail). Avec la clé, je monte un vrai WPA2 : là, l'appareil bascule **tout seul**.

---

## 2. L'architecture : 3 ESP coordonnés en ESP-NOW

Un seul ESP32 n'a qu'**une radio** : il ne peut pas à la fois tenir le faux AP, deauther, et écouter les commandes. J'ai donc réparti le travail sur **3 cartes** qui se parlent en **ESP-NOW** (protocole radio d'Espressif, sans AP, par broadcast) :

```mermaid
flowchart LR
    HUB[🧠 ESP2 — HUB<br/>dashboard web + recon<br/>+ envoi des ordres] -- ESP-NOW --> TWIN[👿 ESP1 — TWIN<br/>clone SSID+BSSID<br/>portail + capture + deauth]
    TWIN -- ESP-NOW télémétrie --> HUB
    TWIN -. deauth .-> VICT[📱 Victime<br/>mon tél / ESP3 de test]
    VICT -. se rabat .-> TWIN
```

- **ESP2 — Hub** : l'interface web (point d'accès `ESP32-Hub`), la reconnaissance, et le **centre de commande** qui envoie les ordres au twin.
- **ESP1 — Twin** : le faux AP lui-même. Clone, portail captif, capture, et deauth intégré.
- **ESP3 — Victime** : un client de test contrôlable (2,4 GHz, sans PMF), pour valider sans dépendre d'un vrai tél.

> [!note] La contrainte du canal (et sa ruse)
> Le hub reste sur le **canal 1** (son AP + le canal de contrôle ESP-NOW). Le twin, lui, part sur le canal de la cible. Pour rester **joignable** (recevoir un STOP, renvoyer sa télémétrie), le twin **repasse brièvement sur le canal 1 toutes les 1,5 s** (fenêtre de 150 ms) puis retourne bosser. C'est ce qui permet au hub d'afficher en direct les victimes connectées au twin.

---

## 3. La chaîne d'attaque complète

```mermaid
flowchart LR
    A[Recon : repérer l'AP<br/>SSID + BSSID + canal] --> B[Clic sur la MAC du client<br/>→ cible remplie en 1 clic]
    B --> C[Le twin clone<br/>SSID + BSSID]
    C --> D[Deauth du vrai AP<br/>→ la victime décroche]
    D --> E{Twin ouvert<br/>ou WPA2 ?}
    E -->|ouvert| F[Captive portal<br/>→ capture du mdp]
    E -->|WPA2 clé connue| G[Auto-join silencieux<br/>→ MITM / DNS spoof]
```

![Recon du hub : chaque AP, ses clients avec leur temps depuis la dernière trame, et une colonne Evil Twin.](assets/esp32-wifi/06-recon-eviltwin.png)
*La recon du hub (firmware v2.4) : chaque AP, ses clients avec leur « vu il y a », et une colonne **Evil Twin**. Cliquer une MAC cliente remplit directement la cible du twin en unicast — plus de copier-coller. (UI régénérée, données de lab.)*

---

## 4. Le twin : clone, portail, capture

Le cœur de l'attaque. À réception de l'ordre, le twin :

1. **Clone le BSSID** du vrai AP via `esp_wifi_set_mac(WIFI_IF_AP, bssid)`, et lève un SoftAP du **même SSID** sur le **même canal**.
2. Monte un **DNS catch-all** : *toutes* les requêtes DNS répondent `192.168.4.1` (le twin). Plus les endpoints de détection de portail des OS (`/generate_204`, `/hotspot-detect.html`, `/ncsi.txt`) → le téléphone croit à un portail et **ouvre la pop-up tout seul**.
3. Sert une page de login **générique** (aucune marque imitée) qui réclame « le mot de passe du réseau ».
4. À la soumission : `[CAPTURE] MAC=.. IP=.. -> <mot de passe>` sur le série, et corrélation MAC↔IP via la liste DHCP du SoftAP.

![Portail captif générique tel qu'il apparaît sur un téléphone connecté au twin ouvert.](assets/esp32-wifi/08-captive-portal.png)
*Le portail captif tel qu'il apparaît sur le téléphone connecté au twin ouvert. Volontairement **générique** — aucune marque réelle imitée. Réseau affiché : `Box-LAB` (lab).*

> [!warning] Pourquoi le portail reste générique
> Imiter la page exacte d'un FAI (logo, charte) ferait de l'outil un vrai kit de phishing. Pour un lab d'apprentissage, le **mécanisme** (DNS catch-all → pop-up → champ mot de passe) suffit à tout comprendre, sans fabriquer un faux crédible d'une marque réelle.

---

## 5. Provoquer le basculement : le deauth intégré

Comme au [module 02](esp32-wifi-handshake.md), on réutilise la surcharge `ieee80211_raw_frame_sanity_check()` (core **2.0.17** + flag linker `-Wl,--allow-multiple-definition`) pour envoyer des trames de deauth brutes. Le twin **spoofe le BSSID du vrai AP** et éjecte la victime, en **broadcast** (tout le réseau) ou **unicast** (un seul appareil), en **rafale** (toutes les 3 s) ou **continu**.

> [!tip] Le BSSID décalé : éviter de se tirer une balle dans le pied
> Si le twin clone le BSSID **à l'identique** et deauthe ce même BSSID, il éjecte aussi **ses propres** clients. La parade : donner au twin un BSSID **décalé d'un bit** (`bssid[5] ^ 0x01`), tout en deauthant le **vrai** BSSID. La victime quitte le vrai AP sans être virée du twin.

---

## 6. Les deux stratégies, et laquelle marche quand

| | **Twin OUVERT + portail** | **Twin WPA2 (clé connue)** |
|---|---|---|
| Pré-requis | aucun | connaître le PSK (ex. craqué au module 02) |
| Bascule | **manuelle** (l'utilisateur choisit le faux AP) | **automatique** (roaming silencieux) |
| Gain | le mot de passe (saisi dans le portail) | interception / MITM du trafic |
| Cible idéale | réseaux **ouverts** enregistrés (Wi-Fi public) | son propre réseau, en démo |

> [!danger] Le piège anti-evil-twin des téléphones
> Un tél qui a `Box-LAB` enregistré en **WPA2** refuse de rejoindre **silencieusement** un `Box-LAB` **ouvert** : c'est une protection anti-downgrade. Donc contre un réseau WPA2 domestique, le twin ouvert est forcément **semi-manuel** (ingénierie sociale via le portail). L'auto-join n'existe que si on a la **vraie clé**, ou si le réseau cible est **ouvert**.

---

## 7. Mur n°1 : la bande 5 GHz (pourquoi rien ne remontait)

Premier blocage du projet : **impossible de voir mon propre téléphone** dans la recon, même connecté, même en forçant des reconnexions.

> [!bug] Le diagnostic
> L'ESP32-WROOM est **2,4 GHz uniquement**. Mon téléphone, lui, était associé à la radio **5 GHz** de la box (même SSID, BSSID voisin, canal 100). Un sniffer 2,4 GHz est **physiquement aveugle** à un client 5 GHz. Preuve par l'asymétrie : sur le faux AP de l'ESP (2,4 only), le tél apparaissait **instantanément** — parce qu'il n'avait **pas le choix** de la bande.

**Correctif :** séparer les bandes dans la box (désactiver le « Wi-Fi intelligent » / band steering) pour obtenir un SSID 2,4 GHz distinct, et y connecter le tél. Là, enfin, la MAC remonte et la cible devient atteignable.

> [!note] La leçon réseau
> Tu ne vois bien un appareil que quand il **te** parle (tu es son AP). En écoute passive de sa conversation avec un **autre** AP, tu ne vois presque rien — et rien du tout s'il est sur une bande que ta radio ne couvre pas.

---

## 8. Mur n°2 : pourquoi l'auto-join échoue (le vrai finding)

Une fois le tél en 2,4 GHz, avec le **bon firmware** (twin WPA2 + clé connue + BSSID décalé + deauth continu), le résultat honnête est :

> [!failure] Ce qui s'est passé
> Le twin clone bien, le deauth **éjecte** bien le téléphone du vrai AP… mais le tél **ne se pose pas sur le twin**. Il retourne se coller au vrai AP, se fait re-éjecter, revient… il oscille, sans jamais basculer.

Trois causes se cumulent, et aucune n'est un bug de code :

1. **Rapport de signal.** Après un deauth, le client rejoint le **BSS le plus fort** pour ce SSID. Une grosse box **écrase** un petit ESP32 (antenne PCB, faible puissance). Le tél repart donc sur le vrai AP. **Pour qu'il choisisse le twin, le twin doit être le signal le plus fort** — condition rarement réunie avec un ESP.
2. **Roaming « collant ».** Les tél modernes sont volontairement réticents à changer de BSS ; beaucoup préfèrent afficher « connecté, pas d'internet » plutôt que de roamer.
3. **PMF (802.11w) au moment de la réassociation.** Sur les piles récentes, la protection des trames de management rend le deauth spoofé partiellement ou totalement inopérant.

> [!success] Le finding, et il est positif
> **Un evil twin sous-puissant ne détourne pas une cible moderne bien configurée.** Le clonage et le deauth fonctionnent, mais le **détournement effectif** demande de **dominer le signal** de la cible (carte haute puissance + antenne) ou de brouiller complètement le vrai AP — hors de portée d'un ESP32. Autrement dit : contre un tél à jour, sur un réseau WPA2/PMF, **l'attaque échoue proprement.** C'est exactement la bonne conclusion de sécurité.

---

## 9. Résultat & validation de bout en bout

| Brique | État |
|---|---|
| Recon + ciblage en 1 clic (MAC cliquable) | ✅ opérationnel |
| Clone SSID + BSSID (exact ou décalé) | ✅ opérationnel |
| Captive portal + capture mdp (twin ouvert) | ✅ opérationnel |
| Deauth intégré (broadcast/unicast, rafale/continu) | ✅ opérationnel |
| Télémétrie twin → hub (victimes MAC+IP) | ✅ opérationnel |
| **Auto-join d'un tél moderne sur réseau WPA2/PMF** | ❌ **échoue** (signal + stickiness + PMF) |

La chaîne d'outillage est **intégralement fonctionnelle** ; c'est la **physique radio** (puissance) et les **défenses modernes** (PMF, anti-downgrade, roaming collant) qui font tenir la cible. Le bon enseignement, comme au module 02 : la robustesse ne vient pas d'un gadget, elle vient de la **configuration** (WPA3/PMF) et des **lois physiques** que le petit attaquant ne peut pas contourner.

---

## 10. Analyse de risque

| Élément | Évaluation |
|---|---|
| **Gravité** | Élevée sur réseau **ouvert** (auto-join trivial) — Faible sur WPA2/PMF à jour |
| **Impact** | Vol du mot de passe (portail) ou MITM (auto-join) **si** la victime bascule |
| **Pré-requis attaquant** | Portée radio **+ dominer le signal** de la cible, ou cible sur réseau ouvert |
| **Facteur décisif** | Rapport de signal attaquant/AP, **PMF**, et confiance de l'utilisateur dans le portail |
| **WPA3 / PMF** | Neutralise le deauth → casse le déclencheur de bascule |

---

## 11. Contre-mesures

- **Activer le PMF (802.11w)** / passer en **WPA3** : signe les trames de management → le deauth ne provoque plus de ré-association.
- **Se méfier des portails** qui réclament le mot de passe **Wi-Fi** : un vrai réseau ne redemande jamais sa propre clé dans une page web.
- **Oublier les réseaux ouverts** enregistrés (Wi-Fi public) : ce sont les cibles **auto-join** par excellence (cf. attaques Karma / known-beacon).
- **Vérifier le BSSID** quand « le Wi-Fi déconne » : un même SSID avec un BSSID inhabituel = signal d'alerte.
- Côté défense réseau : **détection de rogue AP** (WIPS) — un second BSS clamant un BSSID connu est détectable.

---

## 12. Limites & suite

- L'ESP32-WROOM est **2,4 GHz only** : aveugle au 5/6 GHz, où vivent la plupart des appareils modernes. **Limite structurelle** du matériel.
- L'auto-join réclame de **dominer le signal** : hors de portée d'un ESP face à une box. Le vrai « niveau au-dessus », c'est un **laptop + carte Wi-Fi monitor+injection bi-bande** (ex. Alfa AWUS036ACM / MT7612U) avec `aircrack-ng` / `hcxdumptool` / `eaphammer`.
- **Modules avancés à tester** : known-beacon / beacon flood (réseaux ouverts), MITM / DNS spoof une fois la victime connectée, puis Karma.
- **Suite du projet** : bascule vers le **Bluetooth / BLE** (evil twin casque, digicode BLE).

---

## Annexe — Repères techniques

**Trame de deauth (26 o)** : frame control `C0 00` · duration `00 00` · addr1 = **destination** (broadcast ou MAC client) · addr2 = addr3 = **BSSID spoofé** (le vrai AP) · seq `00 00` · reason `07 00`.

**ESP-NOW** : broadcast `FF:FF:FF:FF:FF:FF`, peer canal 0 (canal courant). Deux structures distinctes par **taille** : `TwinCommand` (hub→twin, 115 o) et `TwinReport` (twin→hub, 133 o, packed).

**Détection de portail captif** (endpoints renvoyés vers le portail) : Android `/generate_204`, `/gen_204` · iOS/macOS `/hotspot-detect.html` · Windows `/ncsi.txt`, `/connecttest.txt`.

**Clone de BSSID** : `esp_wifi_set_mac(WIFI_IF_AP, bssid)` — exige bit 0 de l'octet de poids fort à 0 (adresse non multicast).

> [!quote] Leçon retenue
> « Cloner un réseau est facile ; **se faire préférer** à lui ne l'est pas. Un evil twin ne gagne que s'il crie plus fort que le vrai AP — ou si la victime, elle, baisse sa garde. Contre un appareil à jour sur du WPA2/PMF, l'attaque bute sur la physique et sur de bonnes défenses. C'est, encore une fois, la meilleure des conclusions. »
