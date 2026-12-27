// GÉNÉRÉ par `npm run fiches` (lot K1 : config/jeux/<id>.json → serveur) — NE PAS MODIFIER À LA MAIN : changer la fiche du jeu, puis relancer la commande.
// Un test vérifie que ce fichier est à jour.
export const FICHES_SERVEUR = [
  {
    "id": "track",
    "code": "cdj",
    "etatDepart": "on",
    "premierJour": "2026-10-13",
    "categorie": "jour",
    "fond": "#1E1B19",
    "classement": {
      "colonnes": [
        {
          "nom": "ms",
          "sens": "asc"
        },
        {
          "nom": "submitted_at",
          "sens": "asc"
        },
        {
          "nom": "player_id",
          "sens": "asc"
        }
      ],
      "cumul": true,
      "unite": "ms",
      "format": "temps"
    },
    "medailles": {
      "methode": "facteurs-auteur",
      "bareme": [
        0.92,
        1.045,
        1.07,
        1.13
      ]
    },
    "versions": {
      "sim": "packages/sim/src/constants.ts:SIM_VERSION",
      "generateur": "packages/sim/src/constants.ts:GENERATOR_VERSION"
    },
    "jours": {
      "mode": "registre",
      "registre": "packages/sim/src/jours-track.json",
      "preuveInterditeEnProd": false,
      "fabrication": {
        "empreinte": "apps/api/scripts/track-empreintes.ts",
        "registre": "apps/api/scripts/track-registre.ts"
      }
    },
    "rejeu": {
      "unitesServeur": 1,
      "maxTicks": 72000,
      "ticksParUnite": 5000
    },
    "tables": [
      {
        "nom": "results",
        "sort": "videe"
      },
      {
        "nom": "garage_choices",
        "sort": "videe"
      },
      {
        "nom": "campaign_runs",
        "sort": "videe"
      },
      {
        "nom": "salon_runs",
        "sort": "videe"
      },
      {
        "nom": "salon_sessions",
        "sort": "videe"
      },
      {
        "nom": "salon_circuits",
        "sort": "videe"
      },
      {
        "nom": "salon_presence",
        "sort": "videe"
      },
      {
        "nom": "salon_throttle",
        "sort": "videe"
      },
      {
        "nom": "circuits",
        "sort": "gardee"
      },
      {
        "nom": "planning",
        "sort": "gardee"
      }
    ],
    "prefixe": "cdj:",
    "reglagesGardes": [],
    "messageOu": "track",
    "zoneNouveautes": "track"
  },
  {
    "id": "jump",
    "code": "jump",
    "etatDepart": "on",
    "premierJour": "2026-10-16",
    "categorie": "jour",
    "fond": "#FFD23F",
    "classement": {
      "colonnes": [
        {
          "nom": "ticks",
          "sens": "asc"
        },
        {
          "nom": "submitted_at",
          "sens": "asc"
        },
        {
          "nom": "player_id",
          "sens": "asc"
        }
      ],
      "cumul": true,
      "unite": "ticks",
      "format": "temps"
    },
    "medailles": {
      "methode": "figees-niveau",
      "bareme": []
    },
    "versions": {
      "sim": "packages/jump-sim/src/constants.ts:JUMP_SIM_VERSION",
      "generateur": "packages/jump-sim/src/constants.ts:JUMP_GENERATOR_VERSION",
      "medailles": "packages/jump-sim/src/jours.ts:MEDAILLES_ASSOUPLIES_VERSION"
    },
    "jours": {
      "mode": "fichier-par-jour",
      "dossier": "apps/jump/public/levels",
      "preuveInterditeEnProd": true,
      "fabrication": {
        "empreinte": "apps/api/scripts/jump-empreintes.ts",
        "figer": {
          "paquet": "@cdj/jump",
          "script": "freeze:days",
          "forme": "jusqu-a-la-veille"
        },
        "apresPose": {
          "paquet": "@cdj/api",
          "script": "jump:seed",
          "sorties": [
            "apps/jump/public/demo"
          ]
        }
      }
    },
    "rejeu": {
      "unitesServeur": 1,
      "maxTicks": 72000,
      "ticksParUnite": 5000
    },
    "tables": [
      {
        "nom": "jump_results",
        "sort": "videe"
      },
      {
        "nom": "jump_lives",
        "sort": "videe"
      },
      {
        "nom": "jump_deaths",
        "sort": "videe"
      },
      {
        "nom": "jump_campaign_runs",
        "sort": "videe"
      },
      {
        "nom": "jump_looks",
        "sort": "videe"
      },
      {
        "nom": "jump_levels",
        "sort": "gardee"
      }
    ],
    "prefixe": "jump:",
    "reglagesGardes": [],
    "messageOu": "jump",
    "zoneNouveautes": "jump"
  },
  {
    "id": "tower",
    "code": "tower",
    "etatDepart": "off",
    "premierJour": "2026-11-02",
    "categorie": "arcade",
    "fond": "#9ED9BE",
    "classement": {
      "colonnes": [
        {
          "nom": "hauteur_mm",
          "sens": "desc"
        },
        {
          "nom": "vies",
          "sens": "desc"
        },
        {
          "nom": "ticks",
          "sens": "asc"
        },
        {
          "nom": "submitted_at",
          "sens": "asc"
        },
        {
          "nom": "player_id",
          "sens": "asc"
        }
      ],
      "cumul": false,
      "unite": "mm",
      "format": "hauteur"
    },
    "medailles": {
      "methode": "pourcentage-diamant",
      "bareme": [
        70,
        50,
        30
      ],
      "plafondDiamant": 60000
    },
    "versions": {
      "sim": "packages/tower-sim/src/constantes.ts:TOWER_SIM_VERSION",
      "generateur": "packages/tower-sim/src/generateur/index.ts:TOWER_GENERATOR_VERSION",
      "medailles": "packages/tower-sim/src/medailles.ts:MEDAILLES_VERSION"
    },
    "jours": {
      "mode": "fichier-par-jour",
      "dossier": "apps/tower/public/jours",
      "preuveInterditeEnProd": true,
      "fabrication": {
        "empreinte": "apps/api/scripts/tower-empreintes.ts",
        "figer": {
          "paquet": "@cdj/tower-sim",
          "script": "figer:tower",
          "forme": "jours-proteges"
        },
        "preparer": {
          "paquet": "@cdj/tower-sim",
          "script": "preparer:tower",
          "joursApresBascule": 14,
          "garde": "packages/tower-sim/test/jours.test.ts"
        }
      }
    },
    "rejeu": {
      "unitesServeur": 30,
      "fil": true,
      "maxTicks": 20645
    },
    "tables": [
      {
        "nom": "tower_results",
        "sort": "videe"
      },
      {
        "nom": "tower_levels",
        "sort": "gardee"
      }
    ],
    "prefixe": "tower:",
    "reglagesGardes": [],
    "messageOu": "tower",
    "zoneNouveautes": "tower"
  },
  {
    "id": "cibles",
    "code": "cibles",
    "etatDepart": "off",
    "premierJour": "2026-11-02",
    "categorie": "jour",
    "fond": "#F4A6B8",
    "classement": {
      "colonnes": [
        {
          "nom": "touches",
          "sens": "desc"
        },
        {
          "nom": "dernier",
          "sens": "asc"
        },
        {
          "nom": "submitted_at",
          "sens": "asc"
        },
        {
          "nom": "player_id",
          "sens": "asc"
        }
      ],
      "cumul": false,
      "unite": "points",
      "format": "entier"
    },
    "medailles": {
      "methode": "pourcentage-diamant",
      "bareme": [
        50,
        30,
        15
      ],
      "plafondDiamant": 20
    },
    "versions": {
      "sim": "packages/cibles-sim/src/constantes.ts:CIBLES_SIM_VERSION",
      "generateur": "packages/cibles-sim/src/constantes.ts:CIBLES_GENERATOR_VERSION"
    },
    "jours": {
      "mode": "fichier-par-jour",
      "dossier": "apps/cibles/public/jours",
      "preuveInterditeEnProd": true,
      "fabrication": {
        "empreinte": "apps/api/scripts/cibles-empreintes.ts",
        "figer": {
          "paquet": "@cdj/cibles-sim",
          "script": "figer:cibles",
          "forme": "jours-proteges"
        }
      }
    },
    "rejeu": {
      "unitesServeur": 1,
      "maxTicks": 900
    },
    "tables": [],
    "tableCommune": "resultats_jeu",
    "prefixe": "cibles:",
    "reglagesGardes": [],
    "messageOu": "cibles",
    "zoneNouveautes": "cibles",
    "temoin": true
  },
  {
    "id": "blocks",
    "code": "blocks",
    "etatDepart": "off",
    "premierJour": "2026-11-02",
    "categorie": "arcade",
    "fond": "#B8D8F4",
    "classement": {
      "colonnes": [
        {
          "nom": "score",
          "sens": "desc"
        },
        {
          "nom": "combo",
          "sens": "desc"
        },
        {
          "nom": "submitted_at",
          "sens": "asc"
        },
        {
          "nom": "player_id",
          "sens": "asc"
        }
      ],
      "cumul": false,
      "unite": "points",
      "format": "entier"
    },
    "medailles": {
      "methode": "pourcentage-diamant",
      "bareme": [
        41,
        17,
        7
      ],
      "seuils": {
        "bronze": 1100,
        "argent": 2700,
        "or": 6500,
        "diamant": 16000
      }
    },
    "versions": {
      "sim": "packages/blocks-sim/src/constantes.ts:BLOCKS_SIM_VERSION",
      "generateur": "packages/blocks-sim/src/constantes.ts:BLOCKS_GENERATOR_VERSION",
      "medailles": "packages/blocks-sim/src/constantes.ts:BLOCKS_BOT_VERSION"
    },
    "jours": {
      "mode": "fichier-par-jour",
      "dossier": "apps/blocks/public/jours",
      "preuveInterditeEnProd": true,
      "fabrication": {
        "empreinte": "apps/api/scripts/blocks-empreintes.ts",
        "figer": {
          "paquet": "@cdj/blocks-sim",
          "script": "figer:blocks",
          "forme": "jours-proteges"
        }
      }
    },
    "rejeu": {
      "unitesServeur": 1,
      "maxTicks": 2000
    },
    "tables": [],
    "tableCommune": "resultats_jeu",
    "prefixe": "blocks:",
    "reglagesGardes": [],
    "messageOu": "blocks",
    "zoneNouveautes": "blocks"
  },
  {
    "id": "rush",
    "code": "rush",
    "etatDepart": "off",
    "premierJour": "2026-11-02",
    "categorie": "arcade",
    "fond": "#D9C4F0",
    "classement": {
      "colonnes": [
        {
          "nom": "temps",
          "sens": "asc"
        },
        {
          "nom": "submitted_at",
          "sens": "asc"
        },
        {
          "nom": "player_id",
          "sens": "asc"
        }
      ],
      "cumul": false,
      "unite": "ticks",
      "format": "temps"
    },
    "medailles": {
      "methode": "pourcentage-diamant",
      "bareme": [
        150,
        200,
        300
      ]
    },
    "versions": {
      "sim": "packages/rush-sim/src/constantes.ts:RUSH_SIM_VERSION",
      "generateur": "packages/rush-sim/src/constantes.ts:RUSH_GENERATOR_VERSION"
    },
    "jours": {
      "mode": "fichier-par-jour",
      "dossier": "apps/rush/public/jours",
      "preuveInterditeEnProd": true,
      "fabrication": {
        "empreinte": "apps/api/scripts/rush-empreintes.ts",
        "figer": {
          "paquet": "@cdj/rush-sim",
          "script": "figer:rush",
          "forme": "jours-proteges"
        }
      }
    },
    "rejeu": {
      "unitesServeur": 1,
      "ticksParUnite": 2500,
      "maxTicks": 36000
    },
    "tables": [],
    "tableCommune": "resultats_jeu",
    "prefixe": "rush:",
    "reglagesGardes": [],
    "messageOu": "rush",
    "zoneNouveautes": "rush"
  },
  {
    "id": "vertige",
    "code": "vertige",
    "etatDepart": "off",
    "premierJour": "2026-11-02",
    "categorie": "arcade",
    "fond": "#F7C59F",
    "classement": {
      "colonnes": [
        {
          "nom": "temps",
          "sens": "asc"
        },
        {
          "nom": "submitted_at",
          "sens": "asc"
        },
        {
          "nom": "player_id",
          "sens": "asc"
        }
      ],
      "cumul": false,
      "unite": "ticks",
      "format": "temps"
    },
    "medailles": {
      "methode": "pourcentage-diamant",
      "bareme": [
        130,
        160,
        200
      ]
    },
    "versions": {
      "sim": "packages/vertige-sim/src/constantes.ts:VERTIGE_SIM_VERSION",
      "generateur": "packages/vertige-sim/src/constantes.ts:VERTIGE_GENERATOR_VERSION",
      "medailles": "packages/vertige-sim/src/constantes.ts:VERTIGE_BOT_VERSION"
    },
    "jours": {
      "mode": "fichier-par-jour",
      "dossier": "apps/vertige/public/jours",
      "preuveInterditeEnProd": true,
      "fabrication": {
        "empreinte": "apps/api/scripts/vertige-empreintes.ts",
        "figer": {
          "paquet": "@cdj/vertige-sim",
          "script": "figer:vertige",
          "forme": "jours-proteges"
        }
      }
    },
    "rejeu": {
      "unitesServeur": 1,
      "maxTicks": 14400
    },
    "tables": [],
    "tableCommune": "resultats_jeu",
    "prefixe": "vertige:",
    "reglagesGardes": [
      "vertige:confort"
    ],
    "messageOu": "vertige",
    "zoneNouveautes": "vertige"
  },
  {
    "id": "gravity",
    "code": "gravity",
    "etatDepart": "off",
    "premierJour": "2026-11-02",
    "categorie": "arcade",
    "fond": "#FFB892",
    "classement": {
      "colonnes": [
        {
          "nom": "score",
          "sens": "desc"
        },
        {
          "nom": "ticks",
          "sens": "asc"
        },
        {
          "nom": "submitted_at",
          "sens": "asc"
        },
        {
          "nom": "player_id",
          "sens": "asc"
        }
      ],
      "cumul": false,
      "unite": "points",
      "format": "entier"
    },
    "medailles": {
      "methode": "figees-niveau",
      "bareme": []
    },
    "versions": {
      "sim": "packages/gravity-sim/src/constantes.ts:GRAVITY_SIM_VERSION",
      "generateur": "packages/gravity-sim/src/constantes.ts:GRAVITY_GENERATOR_VERSION",
      "medailles": "packages/gravity-sim/src/constantes.ts:GRAVITY_BOT_VERSION"
    },
    "jours": {
      "mode": "fichier-par-jour",
      "dossier": "apps/gravity/public/jours",
      "preuveInterditeEnProd": true,
      "fabrication": {
        "empreinte": "apps/api/scripts/gravity-empreintes.ts",
        "figer": {
          "paquet": "@cdj/gravity-sim",
          "script": "figer:gravity",
          "forme": "jours-proteges"
        },
        "preparer": {
          "paquet": "@cdj/gravity-sim",
          "script": "preparer:gravity",
          "joursApresBascule": 14,
          "garde": "packages/gravity-sim/test/jours.test.ts"
        }
      }
    },
    "rejeu": {
      "unitesServeur": 1,
      "maxTicks": 72000,
      "ticksParUnite": 5000
    },
    "tables": [],
    "tableCommune": "resultats_jeu",
    "prefixe": "gravity:",
    "reglagesGardes": [],
    "messageOu": "gravity",
    "zoneNouveautes": "gravity"
  },
  {
    "id": "pinball",
    "code": "pinball",
    "etatDepart": "off",
    "premierJour": "2026-11-02",
    "categorie": "arcade",
    "fond": "#F6A2D8",
    "classement": {
      "colonnes": [
        {
          "nom": "score",
          "sens": "desc"
        },
        {
          "nom": "ticks",
          "sens": "asc"
        },
        {
          "nom": "submitted_at",
          "sens": "asc"
        },
        {
          "nom": "player_id",
          "sens": "asc"
        }
      ],
      "cumul": false,
      "unite": "points",
      "format": "entier"
    },
    "medailles": {
      "methode": "figees-niveau",
      "bareme": []
    },
    "versions": {
      "sim": "packages/pinball-sim/src/constantes.ts:PINBALL_SIM_VERSION",
      "generateur": "packages/pinball-sim/src/constantes.ts:PINBALL_GENERATOR_VERSION",
      "medailles": "packages/pinball-sim/src/constantes.ts:PINBALL_BOT_VERSION"
    },
    "jours": {
      "mode": "fichier-par-jour",
      "dossier": "apps/pinball/public/jours",
      "preuveInterditeEnProd": true,
      "fabrication": {
        "empreinte": "apps/api/scripts/pinball-empreintes.ts",
        "figer": {
          "paquet": "@cdj/pinball-sim",
          "script": "figer:pinball",
          "forme": "jours-proteges"
        },
        "preparer": {
          "paquet": "@cdj/pinball-sim",
          "script": "preparer:pinball",
          "joursApresBascule": 14,
          "garde": "packages/pinball-sim/test/jours.test.ts"
        }
      }
    },
    "rejeu": {
      "unitesServeur": 1,
      "maxTicks": 540000,
      "ticksParUnite": 9000
    },
    "tables": [],
    "tableCommune": "resultats_jeu",
    "prefixe": "pinball:",
    "reglagesGardes": [],
    "messageOu": "pinball",
    "zoneNouveautes": "pinball"
  },
  {
    "id": "pilepoil",
    "code": "pilepoil",
    "etatDepart": "off",
    "premierJour": "2026-11-02",
    "categorie": "party",
    "fond": "#F6B3A4",
    "classement": {
      "colonnes": [
        {
          "nom": "score",
          "sens": "desc"
        },
        {
          "nom": "piles",
          "sens": "desc"
        },
        {
          "nom": "submitted_at",
          "sens": "asc"
        },
        {
          "nom": "player_id",
          "sens": "asc"
        }
      ],
      "cumul": false,
      "unite": "points",
      "format": "entier"
    },
    "medailles": {
      "methode": "pourcentage-diamant",
      "bareme": [
        50,
        30,
        15
      ],
      "plafondDiamant": 20
    },
    "versions": {
      "sim": "packages/pilepoil-sim/src/constantes.ts:PILEPOIL_SIM_VERSION",
      "generateur": "packages/pilepoil-sim/src/constantes.ts:PILEPOIL_GENERATOR_VERSION"
    },
    "rejeu": {
      "unitesServeur": 1,
      "maxTicks": 18660
    },
    "tables": [],
    "tableCommune": "resultats_jeu",
    "prefixe": "pilepoil:",
    "reglagesGardes": [],
    "messageOu": "pilepoil",
    "zoneNouveautes": "pilepoil"
  }
] as const;
