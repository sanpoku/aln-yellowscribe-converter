# Agents of the Imperium catalogue fixture

This fixture contains the pinned Agents of the Imperium 11th-edition root catalogue and its complete matching library catalogue, used by ArmyBridge integration tests.

- Source repository: https://github.com/wn-mitch/40kdc-data
- Source revision: `3020ada1eab676da822502293880cc0828835bc8`
- Release: `bsdata-v1.6.2`
- Root file: `Imperium - Agents of the Imperium.cat`
- Root catalogue ID: `b00-cd86-4b4c-97ba`
- Root revision: `10602`
- Library file: `Imperium - Agents of the Imperium Library.cat`
- Library catalogue ID: `f3d4-14d4-99b2-bd9e`
- Library revision: `10602`
- Licence: CC BY 4.0
- Attribution: Alpaca Software and 40kdc community contributors

Both XML files are captured from the same pinned upstream revision. The complete library is retained so tests can inspect the full composition, nested wargear selections, imported weapon profiles and linked rules for Agents units without hand-built catalogue fragments. Grey Knights regression tests continue using their separately documented reduced library subset.