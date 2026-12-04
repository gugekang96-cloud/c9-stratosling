# C9 STRATOSLING

> **Cloud9 × JetBrains "Sky's The Limit" Hackathon 2026 — Category 3: Expo Booth Mini-Game**

**C9 STRATOSLING** is a fast-paced, 90-second kinetic tether-slingshot sky-ascent arcade game designed specifically for esports expo booths (GDC, LCS/Worlds fan zones, and browser leaderboards). Latch energy tethers onto floating **Sky-Anchors**, time your release inside the **Gold Tangent Arc** for high-velocity **Perfect Slings**, thread **Slipstream Gates**, and unleash **Jet-Burst Overdrive** to shatter Storm Cells during the electric **15-second Clutch Time (2× Score)** finale.

## Live Demo & Video
- **Playable Web Demo:** https://gugekang96-cloud.github.io/c9-stratosling/
- **Instant Local Play (Zero Build):** Open `demo/index.html` directly in Chrome / Edge / Firefox.
- **3-Minute Demo Video (YouTube):** `[ADD PUBLIC YOUTUBE URL AFTER RECORDING]`

---

## Core Gameplay & Why It Fits an Expo Booth
1. **Readable in Under 15 Seconds:** High-contrast broadcast HUD (Score, Combo Multiplier, Countdown Clock, Altitude, and Jet-Burst Bar) plus diegetic on-anchor Gold Arc cues let passing booth crowds understand the mechanic at a glance.
2. **Original Kinetic Mechanic:** Instead of generic Flappy/Runner/Brick-Breaker loops, players chain orbital momentum around three distinct Sky-Anchor archetypes:
   - **Standard Anchor (Cyan):** Balanced angular velocity and generous golden release window.
   - **Jet-Boost Anchor (Magenta):** High-speed whip launch + double Jet-Burst meter charge.
   - **Pulse Anchor (Gold):** Triggers a magnetic shockwave that pulls nearby C9 Shards on Perfect Release.
3. **Booth-Friendly 90-Second Flow:** In **Expo Blitz (90s)** mode, every player gets a full, exciting 90-second run (hitting the Storm Floor triggers an Emergency Updraft that resets combo without abruptly cutting a booth guest's turn short). Hardcore visitors can switch to **Endless Clutch (1-Life)**.
4. **Zero-Asset Procedural Architecture:** 100% original TypeScript + HTML5 Canvas rendering and Web Audio API procedural synth audio—zero paid assets, zero external API dependencies, instant cold start.

---

## Controls
| Input | Action |
|---|---|
| **Hold Left-Click** or **Space / W / ↑** | Latch onto the nearest locked Sky-Anchor and orbit; release on the **Gold Arc** for a **Perfect Sling** |
| **A / D** or **← / →** or **Mouse Move** | Steer mid-air through Slipstream Gates and around Storm Cells |
| **Right-Click** or **Shift / E** | Activate **Jet-Burst Overdrive** when meter reaches 100% (smash Storm Cells for +500×Combo) |
| **P / Esc** | Pause / Resume |
| **R** | Instant Rematch |
| **M** | Mute / Unmute Web Audio Synthesizer |

---

## Quick Start (Local Development)

### Prerequisites
- Node.js 20+ (LTS)
- **JetBrains WebStorm** or **IntelliJ IDEA** (with **Junie** AI Coding Agent)

### Run & Test
```bash
npm install
npm run dev       # Start local Vite dev server (http://localhost:5173)
npm run test      # Execute Vitest physics unit test suite
npm run build     # Type-check & produce static bundle in dist/
```

---

## JetBrains Tooling & Evidence
This project is developed using **JetBrains IDE (WebStorm / IntelliJ IDEA)** and **Junie** AI Coding Agent.
- Per hackathon guidelines, `.idea/` and `.junie/` directories are preserved in the repository root as verifiable tool-usage artifacts.
- See [`AI_SHOWCASE.md`](./AI_SHOWCASE.md) for the complete AI-powered engineering workflow story, prompt-to-commit log, and productivity breakdown.

---

## Project Structure
```text
c9-stratosling/
├── index.html                  # Vite entry point
├── package.json                # Scripts & Vitest/Vite config
├── tsconfig.json               # Strict TypeScript settings
├── vite.config.ts              # Relative base path for GitHub Pages
├── LICENSE                     # MIT Open Source License
├── AI_SHOWCASE.md              # Best AI-Powered Workflow Story documentation
├── src/
│   ├── main.ts                 # UI bindings & leaderboard orchestration
│   ├── style.css               # Cloud9 × JetBrains broadcast theme
│   └── game/
│       ├── types.ts            # Core domain interfaces
│       ├── physics.ts          # Pure orbital & tangent release math (unit-tested)
│       ├── audio.ts            # Zero-dependency Web Audio API synth
│       ├── leaderboard.ts      # Persistent Expo Booth leaderboard
│       └── engine.ts           # Main game loop, procedural sky spawner & Canvas HUD
├── tests/
│   └── physics.test.ts         # Vitest unit tests for tangent physics & grading
├── demo/
│   └── index.html              # Zero-build standalone playable HTML5 snapshot
├── docs/
│   ├── DEVPOST_SUBMISSION.md   # Devpost submission text & methodology essay
│   ├── VIDEO_SCRIPT.md         # ≤3-min YouTube demo script
│   └── HANDOFF_EXECUTION_GUIDE.md
├── .idea/                      # [Generated when opened in JetBrains IDE]
└── .junie/                     # [Generated during Junie coding iterations]
```

## License
Released under the [MIT License](./LICENSE).
