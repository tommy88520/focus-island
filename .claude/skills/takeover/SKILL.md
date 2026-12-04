---
name: takeover
description: 接手——新 session 開始、換機器、排程開工、使用者說「接手」時用。讀 master 上的 HANDOFF.md、看其他分支和另一台電腦做了什麼、看網站狀態，回報一段摘要再開始做事。
---

# 接手（Focus Island 前端）

**兩台電腦（筆電、家機）會各自開 session，有時同時在做。唯一的交接是 `origin/master` 上的 `HANDOFF.md`**——
不管自己在哪個分支，都讀 master 那份；分支上的 HANDOFF 可能是舊的，不要信。

1. `git fetch -q --prune`，然後：
   - `git show origin/master:HANDOFF.md`（**只讀這份**；其他文件要動哪一塊再 grep）。
   - `git for-each-ref --sort=-committerdate refs/remotes/origin --format='%(committerdate:relative)|%(refname:short)|%(subject)' | head -6`
     → 看最近有沒有別的分支或 master 動過、而 HANDOFF 沒提到的（＝另一台在做的事）。有就先跟使用者講。
   - `git status -sb`。在分支上：`git log --oneline HEAD..origin/master` 有東西 → `git merge origin/master`（衝突先解再做事）。
     在 master：落後就 `git pull --ff-only`。`package-lock.json` 有變就 `npm install`。
2. 網站 `curl -s -o /dev/null -w '%{http_code}\n' https://focus-island.huangyanming.com/` 要 200。要動程式才跑 `npx vue-tsc --noEmit`。
   會動到後端（WS 訊息、表情、座位數、登入）就把後端 repo `COMEANC13-backend` 也 pull 到最新。
3. **開工前認領**：HANDOFF 第 2 段每條都寫了「哪台／哪個分支／時間」。別台 12 小時內認領、還沒做完的，不要碰同一塊；
   自己要開始做一件事，先照 `handoff` 的「只改 master 上的 HANDOFF」方法在第 2 段加一行認領、push。
4. 回報 ≤6 行：版本、網站、第 2 段進行中（分別寫哪台在做；有就預設接續自己這台的）、第 3 段等決定、第 4 段要看的。
