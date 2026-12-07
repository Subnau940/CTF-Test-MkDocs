---
title: ESP32 — Capture de handshake WPA2, deauth & crack
type: documentation-projet
statut: terminé
cree: 2026-12-07
tags: [cyber, wifi, esp32, 802.11, wpa2, handshake, eapol, deauth, pmkid, aircrack, hashcat]
---

# 📡 ESP32 — Capture de handshake WPA2, deauth & crack

> [!abstract] En une phrase
> Transformer un ESP32 à quelques euros en outil capable de **provoquer** puis **capturer** le handshake WPA2 de mon propre réseau, de l'exporter en `.cap`, et de **rejouer l'attaque complète jusqu'au crack** — pour prouver (ou casser) la robustesse du mot de passe.

Ce document est le **module 02** du projet *ESP32 Pentest Hub*. Il prend la suite du module de reconnaissance (scan, sniffer, SSID masqué) : maintenant qu'on sait **écouter**, on passe à l'étape qui fait vraiment peur aux gens quand on dit « Wi-Fi » et « cassé » dans la même phrase — le **handshake WPA2**.

Spoiler : on ne « casse » rien du tout en direct. On vole une **poignée de main**, on rentre à la maison, et on devine le mot de passe tranquillement. Toute la magie (et toute la limite) est là.

![Dashboard web de l'ESP32 Pentest Hub : reconnaissance et capture de handshake WPA2, en conditions réelles.](assets/esp32-wifi/01-dashboard-complet.png)
*Le firmware en action : l'interface web embarquée, servie par l'ESP32 en point d'accès. Les BSSID et adresses MAC sont floutés — tout le reste est brut de capture.*

| | |
|---|---|
| **Cible** | Mon réseau Wi-Fi perso (box domestique, 2,4 GHz) |
| **Client cible** | Mon propre téléphone |
| **Environnement** | Lab fermé, matériel et réseau m'appartenant |
| **Cadre** | 100 % équipement personnel — une seule action active (deauth) sur mon tél |

---

## 1. Le concept : c'est quoi un handshake WPA2 ?

Quand ton téléphone se connecte à la box, les deux ne s'échangent **jamais** le mot de passe. Jamais. À la place, ils jouent une petite chorégraphie en 4 temps : le **4-way handshake**.

L'idée : prouver à l'autre qu'on connaît le mot de passe… **sans jamais le dire**. Un peu comme deux agents secrets qui se reconnaissent à une poignée de main codée, sans prononcer le mot de passe à voix haute.

```mermaid
sequenceDiagram
    participant AP as 📶 Box (AP)
    participant STA as 📱 Téléphone (client)
    Note over AP,STA: Les deux connaissent déjà le PMK<br/>(dérivé du mot de passe + nom du réseau)
    AP->>STA: M1 — ANonce (un grand nombre aléatoire de l'AP)
    Note right of STA: fabrique le PTK<br/>= PMK + ANonce + SNonce + les 2 MAC
    STA->>AP: M2 — SNonce + MIC (signature)
    Note left of AP: refait le même PTK de son côté<br/>et vérifie la signature MIC
    AP->>STA: M3 — « ok c'est bon » + clé de groupe + MIC
    STA->>AP: M4 — ACK + MIC
    Note over AP,STA: 🤝 Clés installées → le trafic est chiffré
```

Le point crucial, celui qui change tout :

> [!info] La hiérarchie des clés WPA2
> `mot de passe` → (PBKDF2 + nom du réseau, 4096 tours) → **PMK** → (+ les 2 nonces + les 2 MAC) → **PTK** → sert à signer (MIC) et à chiffrer.
>
> Chaque flèche est **à sens unique**. On ne remonte jamais une flèche. Donc capturer le handshake ne donne **pas** le mot de passe : il donne juste de quoi **tester** des mots de passe très vite, hors ligne.

C'est pour ça qu'on dit « capturer le handshake », pas « voler le mot de passe ». Le handshake, c'est le **problème de maths** ; le mot de passe, c'est la **réponse** qu'il faut encore deviner.

---

## 2. La chaîne d'attaque complète

Voici le plan de vol, de bout en bout. Le gros du travail de ce module est de rendre chaque case fiable sur un ESP32.

```mermaid
flowchart LR
    A[Recon passive<br/>balayage des AP] --> B[Écoute du canal cible<br/>mode promiscuous]
    B --> C{Un client se<br/>reconnecte ?}
    C -->|j'attends…| D[Deauth ciblé<br/>sur MON téléphone]
    D --> E[Ré-association forcée]
    C -->|par chance| F[Capture EAPOL<br/>M1 → M4]
    E --> F
    F --> G[Export .cap<br/>linktype 105]
    G --> H[Crack hors-ligne<br/>aircrack-ng / hashcat]
    H --> I{Mot de passe<br/>dans le dico ?}
    I -->|oui| J([🔓 KEY FOUND])
    I -->|non| K([🛡️ Réseau résistant])
```

![Balayage de l'environnement Wi-Fi : 27 points d'accès, dont un réseau à SSID masqué révélé avec ses clients.](assets/esp32-wifi/02-recon-environnement.png)
*La recon en vrai : 27 AP cartographiés sur un canal. Noter la ligne `(masque)` — un SSID caché trahi par ses clients (cf. module 01). BSSID et MAC floutés.*

---

## 3. Capturer le handshake : le sniffer EAPOL

Le handshake voyage dans des trames **EAPOL** (EAPOL-Key, EtherType `0x888E`), encapsulées dans des trames de données 802.11. Le sniffer en mode *promiscuous* (vu au module 01) reçoit tout ; il suffit de repérer la signature LLC/SNAP `AA AA 03 00 00 00 88 8E` pour dire « tiens, de l'EAPOL ».

Mais capturer « de l'EAPOL », c'est pas assez. Il faut les **4** messages, et savoir **lequel est lequel**. Et là, pas de champ « je suis M2 » : le type se devine en lisant les **bits du champ Key Information**.

> [!note] Comment distinguer M1/M2/M3/M4
> On lit 3 bits du champ *Key Info* (2 octets) :
>
> | Message | MIC (0x0100) | ACK (0x0080) | Secure (0x0200) | Qui parle |
> |:---:|:---:|:---:|:---:|:---|
> | **M1** | ❌ | ✅ | ❌ | AP → client (envoie l'ANonce) |
> | **M2** | ✅ | ❌ | ❌ | client → AP (renvoie le SNonce) |
> | **M3** | ✅ | ✅ | ✅ | AP → client (confirme + clé de groupe) |
> | **M4** | ✅ | ❌ | ✅ | client → AP (ACK final) |
>
> On vérifie aussi le **replay counter** (M1/M2 partagent le même, M3/M4 l'incrémentent) et l'**ANonce** (identique en M1 et M3). C'est ce qui garantit qu'on a un handshake **cohérent**, pas 4 bouts de 4 connexions différentes.

Le firmware garde chaque trame EAPOL dans un petit buffer (longueur + data brute + horodatage + numéro de message) pour pouvoir l'exporter ensuite.

![Module de capture : les 4 messages du handshake captés, badges M1 à M4 au vert.](assets/esp32-wifi/03-handshake-capture.png)
*Handshake complet attrapé : `EAPOL captees:4`, les badges **M1 M2 M3 M4** passent au vert. Un clic sur « Deauth » a forcé la ré-association.*

---

## 4. Le raccourci : le PMKID (attaque « clientless »)

Parfois, pas besoin d'attendre un client du tout. Certaines box glissent un **PMKID** dans le **premier message (M1)** — un identifiant dérivé directement du PMK.

```
PMKID = HMAC-SHA1(PMK, "PMK Name" || MAC_AP || MAC_client)
```

Comme le PMKID se calcule à partir du PMK (donc du mot de passe + SSID), on peut le réutiliser pour un **bruteforce hors-ligne**, exactement comme un handshake — mais obtenu **sans aucun client connecté**, juste en demandant poliment une association à l'AP.

> [!tip] Pourquoi c'est pratique
> Pas besoin de deauth, pas besoin d'attendre que quelqu'un se connecte. Si la box est bavarde, le M1 suffit. Le firmware extrait le PMKID du *key data* du M1 (KDE `00:0F:AC` type `04`) quand il est présent.

Le PMKID se crache directement au format **hashcat 22000** :

```
WPA*01*<pmkid>*<mac_ap>*<mac_client>*<essid_en_hex>***
```

---

## 5. Provoquer le handshake : le deauth (et LA grosse bataille)

Attendre qu'un appareil se reconnecte tout seul, c'est long. La solution élégante : **envoyer une trame de deauthentification** à mon propre téléphone. Elle le déconnecte une fraction de seconde… et il se **reconnecte aussitôt** tout seul → **handshake frais capturé**. On ne tape jamais le mot de passe, on **relance la chorégraphie**.

Sur le papier, 3 lignes. En pratique, **c'est le truc qui m'a fait perdre le plus de temps du projet.** Petit carnet de bord du combat 👇

> [!danger] Le mur : le SDK bloque les trames brutes
> `esp_wifi_80211_tx()` refuse d'envoyer une trame de deauth : la fonction interne `ieee80211_raw_frame_sanity_check()` du SDK la rejette (`unsupport frame type` → `ESP_ERR_INVALID_ARG`). C'est volontaire : Espressif a verrouillé l'envoi de trames de management forgées.

![Code Arduino de la surcharge et moniteur série montrant l'échec ESP_ERR_INVALID_ARG.](assets/esp32-wifi/04-firmware-deauth.png)
*La bataille en image : à gauche la tentative de surcharge (`ieee80211_raw_frame_sanity_check`), en bas le moniteur série crachant `wifi:unsupport frame type` puis `[DEAUTH] tx -> ESP_ERR_INVALID_ARG` — l'échec, avant le passage au core 2.0.17.*

Les pistes testées, dans l'ordre, avec leurs échecs :

- **`-Wl,--wrap=ieee80211_raw_frame_sanity_check`** → échoue : l'appel est fait **en interne, dans le même objet**, donc le linker ne le « wrap » pas.
- **Surcharge simple de la fonction** sur le core **3.3.x** → échoue : `multiple definition` (symbole fort des deux côtés), le build casse.

> [!success] Ce qui a débloqué
> **Downgrade du core ESP32 Arduino en `2.0.17`** (IDF 4.4) **+** un fichier `platform.local.txt` avec le flag linker :
> ```ini
> compiler.c.elf.extra_flags=-Wl,--allow-multiple-definition
> ```
> Le linker accepte alors **ma** version de `ieee80211_raw_frame_sanity_check()` (qui renvoie toujours `0` = « trame OK ») à la place de celle du SDK.
>
> Résultat au premier essai : `[DEAUTH] tx -> ESP_OK`, le téléphone saute, se reconnecte, et **M1→M4 capturés d'un coup**. 🎯

> [!note] La leçon d'ingé
> Le choix de la **version du core** n'est pas un détail cosmétique : il change l'IDF sous-jacent, donc la façon dont les symboles sont liés. Un même code qui refuse de compiler en 3.3.x passe nickel en 2.0.17. *Parfois la bonne version vaut mieux que le bon hack.*

Petit bonus ergonomie : le dashboard affiche la **MAC de chaque client** et signale les **MAC aléatoires** (bit *locally administered*, `mac[0] & 0x02`) — histoire de repérer lequel est vraiment mon téléphone et pas une MAC tournante.

---

## 6. Exporter le `.cap` : le piège du SSID masqué

Capturer, c'est bien ; relire sur PC avec les vrais outils, c'est mieux. Le firmware reconstruit un fichier **pcap** (`linktype 105` = IEEE 802.11 brut) téléchargeable depuis le dashboard, puis direction `aircrack-ng` / Wireshark.

Et là, premier `aircrack-ng` sur la capture :

```text
Opening handshake.cap ...
Read 5 packets.

   No matching network found - check your essid
```

Panique brève, puis déclic : **mon réseau était en SSID masqué.** Donc le beacon capturé a un **ESSID vide**, et aircrack ne sait pas à quel réseau rattacher le handshake (il lui faut le nom en clair pour dériver le PMK candidat).

> [!warning] Le piège
> Un handshake peut être **parfaitement valide** et refuser de se faire cracker simplement parce que **le nom du réseau manque** dans la capture. Le SSID masqué, encore lui, qui met des bâtons dans les roues — mais seulement un petit moment.

**Correctif :** réinjecter le nom du réseau dans le beacon de la capture (le module 01 montre comment le récupérer passivement). Une fois l'ESSID réécrit dans le `.cap`, aircrack reconnaît la cible et accepte de travailler.

> [!example] Essaie toi-même
> Capture **entièrement anonymisée** (réseau `DEMO-WIFI`, adresses MAC factices, handshake M1→M4 complet) :
> [:material-download: **handshake-demo.cap**](assets/esp32-wifi/handshake-demo.cap)
>
> Ouvre-la dans Wireshark (filtre `eapol`) ou `aircrack-ng handshake-demo.cap` pour voir la structure. *(Non cassable : SSID et MAC ont été modifiés, donc le handshake ne correspond plus à aucun mot de passe — c'est voulu, c'est une démo.)*

---

## 7. Le crack : deviner la réponse du problème de maths

Avec la capture complète + le nom du réseau, on rejoue l'attaque hors-ligne. Pour **chaque** mot de passe candidat du dictionnaire, aircrack refait toute la chaîne :

```
candidat → PBKDF2(candidat, SSID) → PMK → PTK → MIC calculé
                                                   │
                        MIC calculé == MIC capturé ? → 🔓
```

```bash
aircrack-ng -w dictionnaire.txt handshake.cap
```

Résultat (valeurs anonymisées — c'est une démo de lab) :

```text
                               Aircrack-ng 1.7

      [00:00:00] 1/1 keys tested (53.05 k/s)

      KEY FOUND! [ ████████████████ ]

      Master Key     : (PMK — masqué)
      Transient Key  : (PTK — masqué)
      EAPOL HMAC     : (MIC — masqué)
```

![Sortie aircrack-ng : KEY FOUND, avec BSSID, ESSID et clés masqués.](assets/esp32-wifi/05-aircrack-keyfound.png)
*Le résultat réel : `KEY FOUND!` quand le mot de passe est dans le dictionnaire. BSSID, ESSID et surtout la **Master Key (PMK)** sont masqués — voir l'encadré « confidentialité » plus bas pour comprendre pourquoi la PMK est aussi sensible que le mot de passe.*

> [!question] Pourquoi « que » la force brute ?
> Parce que chaque flèche de la hiérarchie est à sens unique (PBKDF2, HMAC). Il n'existe **pas** d'équation qui remonte du handshake au mot de passe. La seule voie, c'est **essayer**. WPA2 ne « se casse » pas — il se **devine**, et uniquement si le mot de passe est devinable.
>
> (Les vrais contournements non-crypto existent — WPS, evil-twin, accès physique au routeur — mais ce ne sont pas des attaques *contre le chiffrement*.)

---

## 8. Résultat & validation de bout en bout

La chaîne complète fonctionne : **recon → deauth → handshake M1-M4 → export → crack**. Pour le prouver, j'ai ajouté mon vrai mot de passe au dictionnaire → `KEY FOUND!` immédiat. ✅

Mais le vrai enseignement est **l'inverse** :

> [!success] Le finding, et il est positif
> Avec un dictionnaire classique (type rockyou), **aucun mot de passe trouvé.** La chaîne d'attaque est intégralement opérationnelle, et pourtant le réseau **tient** — uniquement parce que le mot de passe est **long et aléatoire**, donc absent de tous les dictionnaires. C'est **exactement** la bonne conclusion de sécurité : la robustesse ne vient pas d'un gadget (SSID masqué…), elle vient de l'**entropie du mot de passe**.

Et un piège de confidentialité que j'ai appris en voulant partager une capture d'écran du résultat :

> [!danger] La Master Key **EST** le réseau
> Dans la sortie d'aircrack, la ligne `Master Key` affiche le **PMK**. Or le PMK = `PBKDF2(mot de passe, SSID)`, et le handshake n'utilise **que** le PMK, jamais le mot de passe. Conséquence : **avec le PMK, on se connecte au réseau sans connaître le mot de passe** (on le colle en `psk=` dans `wpa_supplicant`).
>
> Flouter `KEY FOUND!` mais laisser la Master Key visible = cacher la porte en laissant la clé sur le paillasson. **Tout** se masque dans une capture publique : BSSID (géolocalisable sur WiGLE), ESSID, PMK, PTK, MIC.

---

## 9. Analyse de risque

| Élément | Évaluation |
|---|---|
| **Gravité** | Élevée *si* mot de passe faible — Faible *si* mot de passe fort |
| **Impact** | Accès complet au réseau en cas de mot de passe dans un dictionnaire |
| **Pré-requis attaquant** | Être à portée radio + provoquer/attendre une (ré)association |
| **Facteur décisif** | **Uniquement** la force du mot de passe (longueur + aléa) |
| **WPA3** | Immunise contre cette attaque (SAE/Dragonfly remplace le 4-way bruteforçable) |

### WEP vs WPA2 vs WPA3 — ce qui change pour cette attaque

| Critère | WEP | WPA/WPA2 | WPA3 |
|---|:---:|:---:|:---:|
| Année | 1997 | 2004 | 2018 |
| Clé pré-partagée | PSK | PSK | **SAE** |
| PMF (protection des trames de management) | ❌ | Optionnel | **Obligatoire** |
| Connexion simplifiée | — | WPS | DPP |
| **Attaque par dictionnaire hors-ligne** | 🔴 Vulnérable | 🔴 **Vulnérable** | 🟢 **Immunisé** |

La seule case qui compte ici est la dernière : WPA2 reste **vulnérable au dictionnaire hors-ligne** (tout ce module), WPA3 ne l'est pas (l'échange SAE/Dragonfly n'est pas rejouable hors-ligne).

## 10. Recommandations / remédiation

- **Mot de passe long et aléatoire** (≥ 16 caractères, non devinable) — c'est la **seule** variable qui compte face à cette attaque.
- **Passer en WPA3** (ou WPA2/WPA3 mixte) : l'échange SAE n'est pas bruteforçable hors-ligne.
- **Activer le PMF** (802.11w) : signe les trames de management → **neutralise le deauth** (plus de ré-association forcée).
- **Désactiver le WPS** : un bypass non-crypto qui contourne tout le reste.
- Ne **pas** compter sur le SSID masqué : zéro protection réelle (cf. module 01).

## 11. Limites & suite

- L'ESP32-WROOM-32 ne capte **que le 2,4 GHz** — un réseau 5 GHz est invisible à cet outil.
- Le crack ne tourne **pas** sur l'ESP32 : la capture se fait sur la carte, le cassage sur PC (CPU/GPU).
- **Prochains modules envisagés** : Evil Twin (mode *switching*, une seule radio oblige à alterner), test PMKID sur d'autres AP de lab, puis bascule vers le Bluetooth/BLE.

---

## Annexe — Repères techniques

**Structure EAPOL-Key** (après `88 8E`) : version(1) · type(1) · length(2) · **descriptor type**(1, `0x02` RSN) · **key info**(2) · key length(2) · replay counter(8) · **key nonce**(32) · key IV(16) · key RSC(8) · reserved(8) · **key MIC**(16) · key data length(2) · key data(n).

**Bits Key Info utiles** : MIC `0x0100` · ACK `0x0080` · Secure `0x0200` · Install `0x0040` · Encrypted key data `0x1000` · Pairwise `0x0008`.

**Format pcap** : global header 24 o (magic `a1b2c3d4`, linktype **105**), puis par trame : ts_sec(4) · ts_usec(4) · incl_len(4) · orig_len(4) · data brute 802.11.

**Format hashcat 22000** :
```
WPA*01*pmkid*macap*macsta*essid***            # PMKID
WPA*02*mic*macap*macsta*essid*anonce*eapol*…  # handshake EAPOL
```

> [!quote] Leçon retenue
> « WPA2 ne se casse pas, il se devine. Le handshake n'est que l'énoncé du problème — c'est ton mot de passe qui décide s'il a une solution. Un bon mot de passe transforme une attaque complète en simple perte de temps pour l'attaquant. »
