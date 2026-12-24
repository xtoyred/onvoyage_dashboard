---
name: Onvoyage
description: Agenda de voyage pour le dashboard de Serge
colors:
  nuit-rail: "#151e19"
  nuit-warning: "#ffb56e"
  nuit-canvas: "#121917"
  nuit-surface: "#1b2421"
  nuit-line: "#35433c"
  nuit-muted: "#b0bfb5"
  nuit-ink: "#edf2eb"
  nuit-accent: "#c1deb0"
  nuit-button: "#25322c"
  nuit-hover: "#35483c"
  nuit-field: "#111b16"
  nuit-raised: "#1d2922"
  nuit-stream: "#151e19"
  nuit-incoming: "#29362e"
  nuit-outgoing: "#334730"
  clair-canvas: "#fafbf8"
  clair-surface: "#fff"
  clair-line: "#ced6cd"
  clair-ink: "#19291e"
  clair-muted: "#465b50"
  clair-accent: "#295c38"
  clair-raised: "#f3f6f1"
  clair-stream: "#f8faf7"
  clair-button: "#fafbf8"
  clair-hover: "#e6efe3"
  clair-rail: "#f0f5ed"
  clair-warning: "#9c440c"
  clair-field: "#fff"
  clair-incoming: "#fff"
  clair-outgoing: "#dcecd9"
  jorge: "#146849"
  julien: "#215eaa"
  lamia: "#853d86"
  rappel-nuit: "#ffb56e"
  rappel-clair: "#a84604"
  urgence: "#fff0da"
  urgence-texte: "#843707"
  encre-action: "#18281a"
  action-clair-survol: "#204e2d"
  action-nuit-survol: "#d6ebc8"
  bord-transfert: "#dc6803"
  bord-note: "#e57c20"
typography:
  display:
    fontFamily: 'Georgia, "Times New Roman", serif'
    fontSize: "clamp(2rem,3.3vw,3.6rem)"
    fontWeight: 500
    lineHeight: 1.14
    letterSpacing: "-.03em"
  headline:
    fontFamily: 'Georgia, "Times New Roman", serif'
    fontSize: "clamp(1.4rem,1.95vw,2rem)"
    fontWeight: 500
    lineHeight: 1.14
    letterSpacing: "-.02em"
  body:
    fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif'
    fontSize: "15px"
    lineHeight: 1.5
  login-max:
    fontSize: "3.2rem"
  section-min:
    fontSize: "1.4rem"
  page-mobile:
    fontSize: "1.95rem"
  thread:
    fontSize: "1.45rem"
  figure:
    fontSize: "2.25rem"
  figure-mobile:
    fontSize: "1.85rem"
  time:
    fontSize: "1.35rem"
  hour:
    fontSize: "1.22rem"
  name:
    fontSize: "1.08rem"
  arrow:
    fontSize: "1.3rem"
  composer:
    fontSize: "1rem"
  summary:
    fontSize: ".97rem"
  metric:
    fontSize: ".95rem"
  menu:
    fontSize: ".92rem"
  bubble:
    fontSize: ".91rem"
  summary-mobile:
    fontSize: ".9rem"
  label:
    fontSize: ".87rem"
  bar:
    fontSize: ".86rem"
  legend:
    fontSize: ".85rem"
  details:
    fontSize: ".84rem"
  identity:
    fontSize: ".81rem"
  count:
    fontSize: ".8rem"
  calendar-mobile:
    fontSize: ".72rem"
  timestamp:
    fontSize: ".71rem"
  author:
    fontSize: ".7rem"
  hint:
    fontSize: ".69rem"
  category:
    fontSize: ".68rem"
rounded:
  control: "4px"
  calendar: "2px"
  urgency: "3px"
  switch-track: "20px"
spacing:
  section-gap: "2.4rem"
  nav-gap: ".75rem"
components:
  button-primary:
    backgroundColor: "{colors.nuit-accent}"
    textColor: "{colors.encre-action}"
    rounded: "{rounded.control}"
    padding: ".48rem .85rem"
  button-primary-light:
    backgroundColor: "{colors.clair-accent}"
    textColor: "{colors.clair-surface}"
  alert:
    backgroundColor: "{colors.urgence}"
    textColor: "{colors.urgence-texte}"
---
# Design System: Onvoyage

## Overview

**Creative North Star: "Agenda de voyage"**

Le mode nuit sert de référence. L’agenda ouvert met les heures dans la marge et les noms au premier plan. Les titres italiques distinguent les rubriques. Des filets fins et de l’espace séparent les lignes.

La grille, les commandes et la hiérarchie restent identiques en clair. Les chiffres de synthèse viennent après les demandes et les rendez-vous.

## Colors

Nuit sur vert profond #121917 avec texte ivoire #edf2eb et actions #c1deb0. En clair, fond #fafbf8 et marge #f0f5ed avec texte #19291e et actions #295c38. Le bandeau de transfert conserve son fond #fff0da.

L’orange indique notamment une prise en main depuis une heure ou plus. Le nom du conseiller et la durée restent lisibles en toutes lettres. Les couleurs de Jorge, Julien et Lamia distinguent les rendez-vous.

## Typography

Georgia pour les pages et rubriques, caractères système pour les messages, boutons et libellés. Corps de 15 px, interligne 1,5. Libellés de 0,87 rem. Chiffres tabulaires pour les compteurs.

## Layout

Le menu ordinateur tient sur une ligne par entrée avec les compteurs alignés à droite. Largeur minimale de 248 px, puis 232 px à 1 100 px. Menu mobile à 800 px. À 520 px, la semaine passe sur une colonne.

## Elevation & Depth

Les deux modes utilisent des fonds unis et des séparateurs fins. Au-dessus de 900 px, une ligne verticale sépare les deux colonnes de la vue d’ensemble. Dans chaque colonne, les rubriques se suivent indépendamment de la hauteur des rubriques voisines.

## Shapes

Les listes restent ouvertes. Les champs et boutons ont un rayon de 4 px. Les rendez-vous du calendrier utilisent 2 px.

## Components

L’interrupteur « Mode nuit » garde un libellé fixe. Le curseur se place à droite sur fond vert quand le mode nuit est actif. Le glissement est désactivé si la réduction des animations est demandée.

Le bouton principal passe au vert plus clair au survol de nuit, plus sombre de jour. Les commandes désactivées passent à 52 % d’opacité. Les champs reprennent le fond du thème. Le focus utilise un contour de 2 px décalé de 2 px. La liste, le fil et la fiche voyageur sont les trois zones de conversation.

## Do's and Don'ts

### Do:
- **Do** Conserver les libellés complets et le rappel orange à une heure.

### Don't:
- **Don't** Charger des polices externes ou reprendre les ornements des indicateurs existants.
