# ALN → YellowScribe converter

A small Node.js web app that reads a public Warhammer 40,000 army-list page from Army List Network and creates a BattleScribe ROSZ archive for YellowScribe.

## Run locally

    npm install
    npm start

Open http://localhost:3000.

## Deploy on Render

- Build command: `npm install`
- Start command: `npm start`
- Health check: `/healthz`
- Runtime: Node
- Region: Frankfurt

## Catalogue-driven export

The exporter now builds model and equipment selections from faction catalogue definitions rather than assuming every roster is a single flat unit selection. It supports the following catalogue mappings:

- Dark Angels (selected units in the current test roster)
- Aeldari (Avatar of Khaine, Kharseth, Autarch, Guardian Defenders with Heavy Weapon Platform, Storm Guardians with Serpent's Scale Platform, Wraithguard and Starfangs)

The Aeldari mappings preserve the NewRecruit hierarchy for multi-model units, including distinct platform models and their weapon selections. The Dark Angels path also preserves squad model groups and nested weapon upgrades.

## Current limitations

This is the first data-driven step toward broader faction coverage, not yet a universal catalogue for every Warhammer 40,000 faction. A faction can only be exported when its unit, model and wargear catalogue IDs have been mapped. If a list contains an unmapped unit, ArmyBridge stops with an explicit error instead of inventing IDs.

ALN pages may omit complete datasheet profiles or ability descriptions. Some ability descriptions are therefore placeholders, and the generated archive must be validated in YellowScribe and then in Tabletop Simulator with 40K Auto Models before tabletop use. This is not an official ALN or YellowScribe product.
