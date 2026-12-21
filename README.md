# ALN → YellowScribe converter

A small Node.js web app that reads a public Warhammer 40,000 army-list page from Army List Network and creates a BattleScribe ROSZ archive for YellowScribe.

## Run locally

    npm install
    npm start

Open http://localhost:3000.

## Deploy on Render

Create a Node web service from this repository:
- Build command: `npm install`
- Start command: `npm start`
- Health check: `/healthz`
- Runtime: Node
- Region: Frankfurt

## Important compatibility note

The converter currently builds a minimal 11th-edition BattleScribe roster document from information it can identify on the public ALN page. ALN page layouts and data visibility can vary, and a public list page may omit complete datasheet profiles or ability descriptions. The preview surfaces missing information. The generated archive must be validated in YellowScribe before tabletop use; this is not an official ALN or YellowScribe product.

The current XML generator is an initial compatibility implementation, not a substitute for the complete official game catalogue. It does not invent hidden datasheet values.
