# Devpost Submission Copy — C9 STRATOSLING

> Ready to paste directly into the Devpost submission form at https://cloud9.devpost.com/ (replace bracketed links/hashes before clicking Submit).

---

## Project Name
**C9 STRATOSLING**

## Tagline (Short Elevator Pitch)
A 90-second kinetic tether-slingshot sky-ascent arcade game built for Cloud9 × JetBrains expo booths — latch Sky-Anchors, nail Gold Tangent Releases, and smash storms in Clutch Time.

## Category
**Category 3: Expo Booth Mini-Game** (also eligible for **Best AI-Powered Workflow Story**)

---

## Inspiration
Esports expo booths have a unique design constraint: **a crowd of spectators decides within 10 seconds whether a game looks exciting enough to wait in line for, and each visitor should get a thrilling, complete turn in 90 seconds.** Rather than reskinning an endless runner or brick breaker, we took Cloud9's *"Sky's The Limit"* motto literally and built an original vertical-momentum **orbital slingshot** game. Every latch, spin, and Golden Tangent Release creates an unmistakable visual arc that spectators can cheer for over a player's shoulder.

## What It Does
**C9 STRATOSLING** puts players in control of a Cloud9 Aero-Core ascending through stratosphere layers in a 90-second **Expo Blitz** (or 1-life **Endless Clutch**) mode:
- **Orbital Tether-Slingshot Mechanic:** Hold Left-Click or `Space` to latch onto the nearest locked **Sky-Anchor** and whip around it. Release inside the glowing **Gold Tangent Arc** for a **Perfect Sling** that stacks your Combo Multiplier (`up to ×12`) and charges your Jet-Burst bar.
- **Three Sky-Anchor Archetypes:** Standard (Cyan), Jet-Boost (Magenta — high-speed whip + 2× charge), and Pulse (Gold — triggers a magnetic shard-pull shockwave on Perfect Sling).
- **Risk-Reward Jet-Burst Overdrive:** At 100% charge, hit `Right-Click` or `Shift` to launch a 3.5-second supersonic overdrive that lets you **shatter red Static Storm Cells** for massive `+500×Combo` bonus points.
- **Esports Broadcast Finale ("Clutch Time"):** During the final 15 seconds, the HUD shifts into **CLUTCH TIME (2× SCORE)** with an audio sting, turning every last sling into a leaderboard-deciding play.
- **Expo Booth Leaderboard & Match Card:** Every run produces a broadcast-style Grade (`S+` to `C`), Perfect Sling accuracy %, peak altitude, and instant Gamertag entry onto the persistent booth leaderboard.

## How We Built It & JetBrains Tooling (Methodology Short Essay)
We engineered **C9 STRATOSLING** using a **100% free, zero-external-asset web stack** (TypeScript, Vite, HTML5 Canvas 2D, procedural Web Audio API, and Vitest) inside **JetBrains WebStorm / IntelliJ IDEA** with **Junie** AI Coding Agent.

Our methodology centered on **test-driven AI collaboration**:
1. **Separating Pure Physics from Canvas State:** We isolated orbital direction heuristics, tangent launch math, angle normalization, and perfect-window detection into pure TypeScript functions (`src/game/physics.ts`) backed by automated Vitest specs (`tests/physics.test.ts`).
2. **Iterative Refinement with Junie:** Inside JetBrains IDE, we directed **Junie** to expand edge-case physics tests, refine game-feel telemetry and HUD polish, and configure static deployment—verifying every iteration immediately through JetBrains' integrated TypeScript diagnostics and Vitest runner.
3. **Transparent Evidence:** Both `.idea/` and `.junie/` directories are committed at the repository root, and our full prompt-to-commit engineering narrative is documented in `AI_SHOWCASE.md`.

## Challenges We Ran Into
- **Canvas Y-Axis Orbital Direction Intuition:** In HTML5 Canvas (`+Y` points down), naive clockwise/counter-clockwise latching frequently slings players downward. We solved this with an approach-side spin selector (`chooseOrbitDirection`) and live **Gold Tangent Arc** rendering so players intuitively see the upward launch vector on their very first latch.
- **Booth Pacing vs. Skill Ceiling:** Instant 1-hit deaths frustrate casual expo guests within 10 seconds, while zero penalties bore competitive gamers. Designing **Emergency Updraft** bounces in Expo Blitz (which preserve the 90-second session while breaking Combo Multiplier) alongside a 1-life **Endless Clutch** mode gave us both instant accessibility and high-skill replayability.

## Accomplishments That We're Proud Of
- Zero external images, zero audio files, zero paid APIs—yet crisp neon esports visuals, particle bursts, screen-shake feedback, and a reactive Web Audio harmonic synthesizer whose pitch climbs with your combo streak.
- Immediately legible gameplay within the first 15 seconds on both desktop monitors and large expo screens.
- Clean, strictly typed TypeScript architecture with automated unit tests and a genuine JetBrains + Junie workflow trace.

## What We Learned
Combining JetBrains' strict static analysis with Junie's multi-file reasoning turns solo hackathon prototyping into an engineer-plus-copilot feedback loop where mathematical invariants and UI polish stay tightly synchronized.

## What's Next for C9 STRATOSLING
- Live WebSocket / Firebase booth kiosk sync for multi-station GDC / LCS fan-zone tournaments.
- Daily seeded sky courses so fans worldwide can compete on identical Sky-Anchor layouts.
- Controller / gamepad vibration support for physical arcade cabinets.

---

## Built With (Devpost Tags)
`typescript`, `html5-canvas`, `vite`, `vitest`, `web-audio-api`, `jetbrains-ide`, `junie`, `github-pages`

## Links to Fill Before Submitting
- **Public GitHub Repo:** https://github.com/gugekang96-cloud/c9-stratosling
- **Live Playable Demo:** https://gugekang96-cloud.github.io/c9-stratosling/
- **Public YouTube Demo Video (≤3 min):** `[FILL_YOUTUBE_URL_AFTER_RECORDING]`
