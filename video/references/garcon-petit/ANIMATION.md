# Garçon petit — animation façon original

## Analyse de l'original (2 min 30, 576x1024, 30 i/s)

Animation 2D « papier découpé » (cut-out), en aucun cas un diaporama :
- **Calques séparés** : décor vide + personnages détourés + accessoires. Les personnages bougent
  sur le décor (entrent, se déplacent, lèvent un bras, se collent au clown).
- **Visages animés** : yeux qui clignent, bouche qui change (neutre, fâché, triste, lèvre qui tremble,
  surprise, sourire), cheveux qui volent.
- **Caméra virtuelle** : ~75 plans, un changement toutes les 2 s environ ; alternance plan large /
  plan serré sur un personnage avec **décor flouté** (profondeur de champ) ; zooms poussés, travellings.
- **Accessoires animés** : main qui sort des pinces du sac, règle posée sur la tête, carte d'identité
  tendue puis retournée, pop-corn tendu, ballon qui flotte, wagon qui descend.
- **Particules** : confettis au sol à la fête foraine, feuilles mortes dans la cour.
- **Style** : vectoriel plat, contours bruns épais, personnages simples (tête ronde, corps en
  rectangle arrondi, bras et jambes tubes, yeux ronds à cils, joues roses), palette pastel chaude,
  sol en carrelage beige. Voir `style-ref/` (21 captures de l'original).
- Sous-titres : un mot, blanc contour noir, centre-bas.

## Découpage (temps de l'original → plan garçon)

| s | Plan original | Plan garçon |
|---|---|---|
| 0-2 | gros plan bébé bonnet rose « 46 CM », fâché | bébé garçon bonnet bleu « 46 CM » |
| 1 | parents + bébé dans la couveuse | idem |
| 3-5 | maternité, main qui pose la toise « 46 CM », sage-femme perplexe | idem |
| 6-9 | fête foraine large : clown + fille + cousin + ballon | garçon 8 ans |
| 9-10 | serré fille sous la main du clown, puis serré pancarte | idem |
| 11-18 | fille contre le clown, opérateur arrive, règle sur tête, « il te manque » | idem |
| 19-23 | cousin passe, fille garde le ballon, wagon passe au loin | idem |
| 24-25 | fille fâchée devant le clown, « un plan » | idem |
| 26-29 | cuisine : mère fait le chignon avec pinces | mère fait la crête au gel |
| 30-32 | chignon touche la règle, opérateur hausse les épaules | crête |
| 33-35 | wagon de face, première descente, pinces qui s'envolent | crête qui s'écrase |
| 36-38 | fille décoiffée, cheveux dans la bouche | gel qui coule |
| 39-47 | cour d'école, photo : devant assise, ardoise « 6e B », derrière | potes, ardoise « 6e B » |
| 48-51 | photo encadrée, gros plan « bout de front » | idem |
| 52-54 | salon : mère montre le cadre à mamie | idem |
| 55-58 | rue cinéma, le garçon l'invite, gros plan elle sourit | la fille accepte, gros plan lui |
| 59-63 | caisse cinéma, caissière, « moins de 14 ans » | idem |
| 64-68 | salle : ticket « MOINS DE 14 ANS » dans la poche, pop-corn tendu | idem |
| 69-75 | gros plan carte d'identité, poche, caisse bowling, boulangerie | idem |
| 76-145 | supermarché, vigile, maîtresse, sortie, directrice, fille, fin | **remplacé** par : lien du pote, écrans Grandimi (questions → 1,62 m / 1,85 m → ce qui te freine → plan), choc, jean trop court, +8 cm, cinéma à 17 ans, pop-corn, carte dans la poche, fin |

## Éléments à générer (PNG, même style que `style-ref/`)

Décors **vides**, sans personnage, 1080x1920 :
D1 maternité · D2 fête foraine (stands, grand 8, grande roue, sol carrelé beige) · D3 wagon du grand 8
vu de face · D4 cuisine · D5 cour d'école avec marelle · D6 salon avec mur · D7 devant le cinéma
(rue) · D8 caisse du cinéma (moquette rouge, affiches) · D9 salle de cinéma (sièges rouges) ·
D10 boulangerie (sol damier) · D11 chambre du garçon, nuit · D12 chambre du garçon, matin.

Personnages **détourés sur fond transparent**, de face, en pied ; pour les principaux, une image
par expression :
- P1 bébé garçon bonnet bleu : dort, fâché.
- P2 garçon 8 ans (cheveux bruns, t-shirt vert, short bleu) : neutre, fâché, triste lèvre qui
  tremble, content, avec crête au gel, crête écrasée + gel qui coule.
- P3 garçon 13 ans (sweat vert) : neutre, gêné, assis par terre.
- P4 garçon 16 ans : neutre, gêné, fâché, choqué-content (téléphone en main), tenant sa carte.
- P5 garçon 17 ans, plus grand : confiant, souriant, tendant du pop-corn.
- P6 mère · P7 opérateur du manège (gilet bleu marine, manches rouges, moustache) ·
  P8 clown en bois avec pancarte « TU DOIS ÊTRE AUSSI GRAND QUE MOI » (bras à part) ·
  P9 cousin 6 ans · P10 photographe + trépied · P11 4 copains · P12 mamie · P13 fille 16-17 ans ·
  P14 caissière derrière une vitre · P15 boulangère · P16 sage-femme.

Accessoires détourés : règle, ballon rouge, pot de gel, main qui étale le gel, ardoise « 6e B »,
cadre photo de classe (version « bout de front »), ticket « MOINS DE 14 ANS » dans une poche,
carte d'identité, pop-corn, téléphone avec message + lien, jean trop court.

Écrans Grandimi : vraies captures (session SAAS BACKEND), pas générés.
