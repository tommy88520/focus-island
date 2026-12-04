---
name: handoff
description: 交接——使用者說「交接」、要離開／換機器／結束 session、排程做完時用。HANDOFF.md 只寫在 master 上，照 7 段整份改寫（≤4KB）、細節接到 docs/HANDOFF_ARCHIVE.md 最上面、架構文件同步、commit＋push。
---

# 交接（Focus Island 前端）

目標：下一個 session（可能是另一台電腦、沒有這次對話）只讀 **`origin/master` 的 `HANDOFF.md`** 就能接著做。**要短**。

**鐵則：`HANDOFF.md`、`docs/HANDOFF_ARCHIVE.md` 只在 master 上改。** 在分支上做事時，程式 commit 到分支，
交接用暫時的 worktree 寫到 master（下面第 6 步）。兩台電腦都靠這份互通，分支上各寫各的就會像 12-04 那樣互相看不到。

1. **收乾淨**：沒 commit 的先 commit（不 commit 就寫進第 2 段）。程式要過 `npx vue-tsc --noEmit`、`npm run lint`，
   部署（`CLAUDE.md`「部署」）後到網站看一次。動到後端 repo 的話那邊也 commit／push／部署。
2. **逐條對使用者這次的每則訊息**，每句都要落到一格：做一半 → 第 2 段；問了還沒回（附建議）→ 3；下次要確認 → 4；
   新規則／偏好 → 5（穩定的直接搬進 `CLAUDE.md`「使用者的規則」）；做完 → 6；沒修的 bug、外部問題 → 7；點子 → 3。
3. **改寫 HANDOFF.md**（在 master 那份上改，先 `git pull`，**保留另一台寫的條目**，只改自己這台的）：
   固定 7 段：1 版本／2 進行中／3 等決定／4 下次要看／5 新規則／6 最近做完／7 已知問題。
   - 第 1 段寫 master 的 commit（`git log -1 --format='%h %s' origin/master -- . ':!*.md' ':!docs' ':!.claude'`）、部署了沒、
     後端要不要配合；每個還開著的分支一行（分支名、commit、能不能部署）。
   - 第 2 段每條開頭標 **「〔筆電｜家機・分支・MM-DD HH:MM〕」**，寫到哪、下一步。做完的移到第 6 段。
   - **版本號只在合回 master 那一刻決定**，分支上不要先佔用（12-04 兩台都說要用 v1.35.0）。
   - 第 6 段一天一兩行、只留兩週，**不抄使用者原話**。**≤4KB**（`wc -c HANDOFF.md`），超過就把細節搬去存檔。
   - 細節（過程、取捨、原話、試過的做法）寫成 `## 🚩 YYYY-MM-DD HH:MM：標題` 插在 `docs/HANDOFF_ARCHIVE.md` 最上面。
4. **文件跟程式走**：改了某塊行為 → 更新 `docs/ARCHITECTURE.md` 那一條；動到鐵律 → `CLAUDE.md`；
   使用者看得到的大功能 → 第 3 段提醒 README 要不要補（文字他決定）。
5. **檢查**：7 段都在、≤4KB；第 1 段 commit 對得上；每個要求都有落點；另一台的條目還在；
   沒寫 `.env.local` 的值、token、機器的連線細節（**repo 公開**）。
6. **commit＋push**：
   - 在 master 上：`git add -A && git commit -m "docs: 交接（<一句話>）" && git pull --rebase && git push`。
   - 在分支上：程式先 push 到分支，再：
     ```sh
     git fetch -q && WT="$(mktemp -d)/master" && git worktree add -q "$WT" origin/master --detach
     # 在 "$WT" 裡改 HANDOFF.md、docs/HANDOFF_ARCHIVE.md
     git -C "$WT" commit -am "docs: 交接（<一句話>）" && git -C "$WT" push origin HEAD:master
     git worktree remove "$WT" && git merge -q origin/master && git push
     ```
   只有文件不用部署。回報使用者 ≤6 行：第 2、3、4 段重點。
