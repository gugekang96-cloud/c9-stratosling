# 本地落地执行与交付清单（Cloud9 × JetBrains Hackathon 2026）

> 本指南用于把当前已构建好的 **C9 STRATOSLING** 可玩 MVP 代码包，通过 **JetBrains IDE + Junie（真实工具链）**、**GitHub + GitHub Pages（免费托管）** 和 **OBS + YouTube（免费录屏发布）** 推进到「在 Devpost 上只差点 Submit」的状态。

---

## 第一步：立即本地试玩验证（1 分钟）
无需安装任何依赖，直接用桌面 Chrome 双击打开：
- `demo/index.html`

验证闭环：
1. 首页能正常显示 `C9 STRATOSLING` 与右侧 `Expo Booth Leaderboard`。
2. 点击 `LAUNCH MISSION`，按住 **鼠标左键 / 空格** 吸附 Sky-Anchor，看到 **金色切线弧（Gold Arc）** 时松手触发 `PERFECT SLING!`。
3. 攒满右下/右上 `JET-BURST 100%` 后按 **右键 / Shift** 触发 Overdrive 撞碎红色 Storm Cell。
4. 跑完一局（或切 `ENDLESS CLUTCH` 快速结算），输入 Gamertag 点击 `POST SCORE` 验证排行榜保存。
5. 截取 2–3 张高光实战截图（如：金色吸附瞬间、Overdrive 撞碎风暴、结算评分卡），作为自测证据与 Devpost 封面图。

---

## 第二步：在 JetBrains IDE 中打开并运行真实 Junie 迭代（核心硬性要求！）
> **绝对不要伪造 `.idea` / `.junie`！** 必须真实用 JetBrains IDE（WebStorm 非商用免费，或 IntelliJ IDEA 免费版）+ Junie 打开本项目并完成至少 2–3 轮真实提交。

1. 解压项目到本地工作目录（如 `D:\projects\c9-stratosling`）。
2. 初始化 Git 并打好 MVP 基线 commit：
   ```bash
   cd D:\projects\c9-stratosling
   git init
   git add .
   git commit -m "feat: initial playable MVP for C9 StratoSling (Cloud9 x JetBrains Hackathon)"
   ```
3. 用 **WebStorm / IntelliJ IDEA** 打开 `c9-stratosling` 文件夹（此时 IDE 会自动生成真实的 `.idea/` 目录）。
4. 在 IDE 终端执行：
   ```bash
   npm install
   npm run test
   npm run dev
   ```
   确认 Vitest 测试全部通过、Vite 本地服务可玩。
5. 打开 **Junie** 面板，依次下达以下 **3 个真实开发任务**（每完成一轮验证通过后各自做一次 `git commit`，并把 commit 号填回 `AI_SHOWCASE.md`）：

   - **Junie 任务 1（物理测试与手感受控加固）：**
     > `Review src/game/physics.ts and tests/physics.test.ts. Add thorough Vitest unit tests covering angle wrap-around near +/-PI, orbit direction symmetry, anchor range boundaries, and grade thresholds. Fix any edge cases you discover and run npm run test to verify all tests pass.`
   - **Junie 任务 2（展会亮点升级 — 战绩分享卡 + 视觉打磨）：**
     > `Enhance the post-game Match Summary Card in index.html, src/main.ts, and src/style.css by adding a "COPY SCORE CARD" button that copies a clean Cloud9 x JetBrains formatted text summary (Score, Grade, Altitude, Max Combo, Perfect Sling %) to the clipboard with visual "COPIED!" feedback, and add a subtle altitude milestone banner (e.g., 1000m STRATOSPHERE, 2500m MESOSPHERE, 4000m EXOSPHERE) in src/game/engine.ts. Keep npm run build and npm run test green.`
   - **Junie 任务 3（部署与同步）：**
     > `Add a GitHub Actions workflow at .github/workflows/deploy.yml that installs dependencies, runs npm run test, builds with npm run build, and deploys dist/ to GitHub Pages on push to main. Verify tsc and build succeed with zero warnings.`

6. **核查证据文件夹**：确认仓库根目录存在真实的 `.idea/` 和 `.junie/`（`.gitignore` 已特意配置为**不忽略**这两个目录），将它们一并 `git add` 提交。

---

## 第三步：推送公开 GitHub 仓库 & 部署免费可玩 Demo
1. 在 GitHub 新建公开仓库 `c9-stratosling`（不要勾选初始化 README/LICENSE，直接推送本地仓库）：
   ```bash
   git branch -M main
   git remote add origin https://github.com/<你的用户名>/c9-stratosling.git
   git push -u origin main
   ```
2. 打开仓库 `Settings -> Pages -> Build and deployment -> Source` 选择 **GitHub Actions**。
3. 等待 Actions 绿勾跑完，访问 `https://<你的用户名>.github.io/c9-stratosling/`，在桌面 Chrome 实玩一局确认无报错、可计分、可存排行榜。

---

## 第四步：录制 ≤3 分钟 YouTube 公开演示视频
1. 严格按照 `docs/VIDEO_SCRIPT.md` 分镜录制（**前 15 秒直接放高燃实机游玩，严禁片头动画**）。
2. 中段切回 JetBrains IDE 展示 `.idea/`、`.junie/`、Vitest 绿勾运行、以及 Junie 真实工作记录（同时拿下 $1,000 Best AI-Powered Workflow Story 评委好感）。
3. 使用 OBS Studio（免费）导出 1080p MP4，上传至 YouTube 并设为 **Public（公开）**，确保总时长 ≤ 2 分 50 秒。

---

## 第五步：回填链接 & 最终汇报检查表
把真实的 GitHub 链接、commit 号、GitHub Pages demo 链接、YouTube 链接回填进：
- `README.md`
- `AI_SHOWCASE.md`
- `docs/DEVPOST_SUBMISSION.md`

最后做一次 `git commit && git push`，即可打开 https://cloud9.devpost.com/ 复制粘贴提交！
