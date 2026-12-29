# Game Studio

A modular game-production workspace for premium 2D and 3D titles. The first playable project is **월남의 꿈: Log-in, He:story**, a Korean historical story-adventure prototype about Wolnam Lee Sang-jae.

## Repository layout

- `games/wolnam-dream/` — first game and browser prototype
- `studios/` — asset, engineering, art direction, audio, QA, knowledge and catalog domains
- `shared/` — cross-studio schemas and contracts
- `research/` — historical, technical and licensing research
- `docs/` — architecture, production process and quality gates
- `infra/` — automation and CI foundations

## Play the prototype

Open `games/wolnam-dream/web/index.html` in a modern browser. Use ←/→ or A/D to move, Space to jump, and E to inspect or choose. The prototype supports touch controls on mobile.

## Scope and accuracy

This is an early playable prototype, not a finished commercial game. It separates documented history from fictional gameplay. The historical source ledger records unresolved questions, including the 1850/1851 birth-year discrepancy. Seoul YMCA is described as founded in 1903; Lee Sang-jae is treated as an important early leader and organizer, not its sole founder.

See `docs/quality/QUALITY_GATES.md` before treating any milestone as release-ready.