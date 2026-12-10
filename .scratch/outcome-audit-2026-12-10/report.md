# Outcome audit 2026-12-10

## 範圍

- Repo：davilivob/agent-workflow（kit 本身），開始時 `main` 在 `9182219`
- 期間：`087b373..9182219`，2026-11-30T17:02:11+08:00 到 2026-12-10T15:20+08:00；merge 於期間前 30 天內的功能也列入，但只算期間內的訊號。audit 進行中另有 `b32c9a8`（hook-modules 的 spec）與 transcript-module 的 merge（`ea22e37`）落在 `main`，留給下一次
- 在 kit 裡：是（第 4、5、7 節照 kit 的版本做）
- Transcript：裝置 studio，`transcripts list|prompts|skills --all --since 2026-11-10`（transcript-module 在 audit 進行中 merge，第 4 節改用它的指令，沒有寫腳本）；27 個專案、636 個主 session，Owner message 從 2026-11-10T02:38:27Z 到 2026-12-10T06:58:22Z
- 先前的 audit：`3634989`（2026-11-30，82 個功能，重改率 8.54%）

## 重改

共 54 個功能（spec 17 個、Direct change 37 個；8 個 merge 在期間內，都是 Direct change），4 個有 Named 訊號，重改率 7.41%。setup 欄是 `Merge:`/`Plan:`/`Execute:`/spec 大小；`P` 表示 merge 在期間內，`-` 表示在期間前 30 天內。Likely 列出 slug 與它改到的本功能檔案。

| 功能 | merge | 期間 | setup | model/effort | Named | Likely |
| --- | --- | --- | --- | --- | --- | --- |
| arch-audit | 2026-11-30 | - | ask/no/inline/4.5KB | claude-opus-5-5/high | `e7360f4`, `9624c87` | eye-check（CONTEXT.md）; grill-sketch（templates/workflow.md）; request-decisions（templates/workflow.md）; transcript-module（CONTEXT.md）; triage-grill（templates/workflow.md） |
| disposition | 2026-11-30 | - | ask/yes/sdd/14.5KB | claude-opus-5-5/high | — | grill-sketch（skills/triage.md, templates/workflow.md）; network-break（skills/unattended-run.md）; outcome-audit（skills/outcome-audit/SKILL.md）; previous-report-issues（skills/outcome-audit/SKILL.md, skills/specs-review/SKILL.md, skills/triage.md, skills/unattended-run.md）; request-decisions（templates/workflow.md）; triage-grill（templates/workflow.md） |
| drain | 2026-11-06 | - | ask/no/inline/13.2KB | —/— | — | eye-check（global.md）; network-break（skills/drain/SKILL.md）; request-decisions（templates/workflow.md）; triage-grill（templates/workflow.md） |
| drain-join | 2026-11-29 | - | ask/no/inline/15.2KB | claude-opus-5-5/high | — | network-break（skills/drain/SKILL.md） |
| drain-parallel | 2026-11-13 | - | ask/no/inline/8.4KB | —/— | — | eye-check（CONTEXT.md）; network-break（skills/drain/SKILL.md）; transcript-module（CONTEXT.md） |
| drain-stop | 2026-11-29 | - | ask/no/inline/10.2KB | claude-opus-5-5/high | — | network-break（skills/drain/SKILL.md） |
| outcome-audit | 2026-11-29 | - | ask/no/inline/13.5KB | —/— | `98cdaa2`, `e7360f4`, `.scratch/transcript-module/spec.md` | grill-sketch（templates/workflow.md）; request-decisions（templates/workflow.md）; triage-grill（templates/workflow.md） |
| probe-device-runs | 2026-11-16 | - | ask/no/inline/15.5KB | —/— | — | grill-sketch（templates/workflow.md）; network-break（skills/unattended-run.md, skills/ux-probe/SKILL.md）; previous-report-issues（skills/unattended-run.md）; request-decisions（templates/workflow.md）; triage-grill（templates/workflow.md） |
| remove-request-watch | 2026-11-14 | - | auto/no/inline/7.7KB | —/— | — | eye-check（CONTEXT.md）; grill-sketch（templates/workflow.md）; request-decisions（templates/workflow.md）; transcript-module（CONTEXT.md）; triage-grill（templates/workflow.md） |
| request-gitea-tea | 2026-11-14 | - | auto/no/inline/8.5KB | —/— | — | eye-check（CONTEXT.md）; grill-sketch（templates/workflow.md）; request-decisions（templates/workflow.md）; transcript-module（CONTEXT.md）; triage-grill（templates/workflow.md） |
| rule-audit | 2026-11-13 | - | ask/no/inline/11.8KB | —/— | — | eye-check（CONTEXT.md, global.md）; option-letters（global.md）; subagent-model（global.md）; transcript-module（CONTEXT.md） |
| run-record | 2026-11-29 | - | ask/yes/sdd/15.5KB | —/— | — | grill-sketch（templates/workflow.md）; network-break（skills/drain/SKILL.md）; previous-report-issues（skills/specs-review/SKILL.md）; request-decisions（templates/workflow.md）; triage-grill（templates/workflow.md） |
| send-issue | 2026-11-29 | - | ask/no/inline/15.2KB | —/— | — | eye-check（global.md）; grill-sketch（skills/triage.md, templates/workflow.md）; network-break（skills/drain/SKILL.md）; option-letters（global.md）; outcome-audit（skills/outcome-audit/SKILL.md）; previous-report-issues（skills/outcome-audit/SKILL.md, skills/triage.md）; request-decisions（templates/workflow.md）; rule-audit（global.md）; subagent-model（global.md）; triage-grill（templates/workflow.md） |
| soak-tune | 2026-11-13 | - | ask/no/inline/9.0KB | —/— | — | eye-check（global.md）; option-letters（global.md）; rule-audit（global.md）; subagent-model（global.md） |
| specs-review | 2026-11-29 | - | ask/no/inline/14.0KB | —/— | `e7360f4`, `9624c87`, `.scratch/transcript-module/spec.md` | grill-sketch（templates/workflow.md）; network-break（skills/drain/SKILL.md）; request-decisions（templates/workflow.md）; triage-grill（templates/workflow.md） |
| triage | 2026-11-29 | - | ask/no/inline/10.7KB | —/— | — | grill-sketch（skills/triage.md, templates/workflow.md）; previous-report-issues（skills/specs-review/SKILL.md, skills/triage.md）; request-decisions（templates/workflow.md）; triage-grill（templates/workflow.md） |
| ux-probe | 2026-11-13 | - | ask/no/inline/8.7KB | —/— | `645120e` | — |
| batch-run-claim | 2026-11-08 | - | direct | —/— | — | network-break（skills/drain/SKILL.md）; request-decisions（templates/workflow.md）; triage-grill（templates/workflow.md） |
| clear-next-step | 2026-11-16 | - | direct | —/— | — | eye-check（CONTEXT.md, global.md）; option-letters（global.md）; rule-audit（global.md）; subagent-model（global.md）; transcript-module（CONTEXT.md） |
| compact-proposal | 2026-11-01 | - | direct | —/— | — | eye-check（global.md） |
| drain-context-stop | 2026-11-09 | - | direct | —/— | — | network-break（skills/drain/SKILL.md） |
| eye-check | 2026-11-30 | P | direct | claude-opus-5-5/high | — | option-letters（global.md）; rule-audit（global.md）; subagent-model（global.md） |
| forms-of-address | 2026-11-29 | - | direct | —/— | — | eye-check（global.md）; option-letters（global.md）; rule-audit（global.md）; subagent-model（global.md） |
| grill-sketch | 2026-12-10 | P | direct | claude-opus-5-5/high | — | — |
| lesson-on-correction | 2026-11-24 | - | direct | —/— | — | grill-sketch（templates/workflow.md）; request-decisions（templates/workflow.md）; triage-grill（templates/workflow.md） |
| merge-default-auto | 2026-11-06 | - | direct | —/— | — | request-decisions（templates/workflow.md）; triage-grill（templates/workflow.md） |
| network-break | 2026-11-30 | P | direct | claude-opus-5-5/high | — | previous-report-issues（skills/unattended-run.md） |
| option-letters | 2026-12-10 | P | direct | —/— | — | subagent-model（global.md） |
| outcome-audit-precision | 2026-11-30 | - | direct | claude-opus-5-5/high | — | outcome-audit（skills/outcome-audit/SKILL.md）; previous-report-issues（skills/outcome-audit/SKILL.md） |
| previous-report-issues | 2026-12-10 | P | direct | claude-opus-5-5/high | — | grill-sketch（skills/triage.md） |
| probe-context-limit | 2026-11-17 | - | direct | —/— | — | network-break（skills/unattended-run.md, skills/ux-probe/SKILL.md）; previous-report-issues（skills/unattended-run.md） |
| push-ask-no-offer | 2026-11-14 | - | direct | —/— | — | eye-check（global.md）; option-letters（global.md）; rule-audit（global.md）; subagent-model（global.md） |
| python-uv | 2026-11-24 | - | direct | —/— | — | eye-check（global.md）; option-letters（global.md）; rule-audit（global.md）; subagent-model（global.md） |
| reply-language | 2026-11-16 | - | direct | —/— | — | — |
| request-decisions | 2026-11-30 | P | direct | claude-opus-5-5/high | — | grill-sketch（templates/workflow.md） |
| restatement | 2026-11-29 | - | direct | claude-opus-5-5/high | — | eye-check（global.md）; grill-sketch（templates/workflow.md）; option-letters（global.md）; request-decisions（templates/workflow.md）; rule-audit（global.md）; subagent-model（global.md）; triage-grill（templates/workflow.md） |
| review-mark | 2026-11-29 | - | direct | claude-opus-5-5/high | — | grill-sketch（templates/workflow.md）; network-break（skills/drain/SKILL.md）; previous-report-issues（skills/specs-review/SKILL.md）; request-decisions（templates/workflow.md）; triage-grill（templates/workflow.md） |
| rule-audit-asks | 2026-11-13 | - | direct | —/— | — | grill-sketch（templates/workflow.md）; network-break（skills/drain/SKILL.md, skills/unattended-run.md, skills/ux-probe/SKILL.md）; previous-report-issues（skills/unattended-run.md）; request-decisions（templates/workflow.md）; triage-grill（templates/workflow.md） |
| rule-audit-date | 2026-11-30 | - | direct | —/— | — | — |
| rule-audit-decides | 2026-11-13 | - | direct | —/— | — | eye-check（CONTEXT.md）; transcript-module（CONTEXT.md） |
| rule-audit-four-asks | 2026-11-13 | - | direct | —/— | — | eye-check（CONTEXT.md）; transcript-module（CONTEXT.md） |
| scratch-delete-check | 2026-11-24 | - | direct | —/— | — | grill-sketch（templates/workflow.md）; request-decisions（templates/workflow.md）; triage-grill（templates/workflow.md） |
| send-request-gitea | 2026-11-14 | - | direct | —/— | — | eye-check（CONTEXT.md）; grill-sketch（templates/workflow.md）; request-decisions（templates/workflow.md）; transcript-module（CONTEXT.md）; triage-grill（templates/workflow.md） |
| send-request-gitea-comment | 2026-11-14 | - | direct | —/— | — | — |
| setup-test-linux | 2026-11-26 | - | direct | —/— | — | — |
| skill-aliases | 2026-11-30 | - | direct | claude-opus-5-5/high | — | — |
| skill-dedupe | 2026-11-13 | - | direct | —/— | — | network-break（skills/drain/SKILL.md, skills/unattended-run.md, skills/ux-probe/SKILL.md）; previous-report-issues（skills/unattended-run.md） |
| subagent-model | 2026-12-10 | P | direct | claude-opus-5-5/high | — | — |
| triage-1130 | 2026-11-30 | - | direct | —/— | — | eye-check（global.md）; network-break（skills/drain/SKILL.md）; option-letters（global.md）; outcome-audit（skills/outcome-audit/SKILL.md）; previous-report-issues（skills/outcome-audit/SKILL.md）; rule-audit（global.md）; subagent-model（global.md） |
| triage-grill | 2026-11-30 | P | direct | claude-opus-5-5/high | — | grill-sketch（templates/workflow.md）; request-decisions（templates/workflow.md） |
| ux-probe-pane | 2026-11-17 | - | direct | —/— | — | network-break（skills/ux-probe/SKILL.md） |
| ux-probe-visual | 2026-11-14 | - | direct | —/— | — | network-break（skills/ux-probe/SKILL.md） |
| ux-probe-work-budget | 2026-11-20 | - | direct | —/— | — | network-break（skills/unattended-run.md, skills/ux-probe/SKILL.md）; previous-report-issues（skills/unattended-run.md） |
| zhuyin-typo | 2026-11-14 | - | direct | —/— | — | eye-check（global.md）; option-letters（global.md）; rule-audit（global.md）; subagent-model（global.md） |

Named 判定（逐一打開候選 commit 或 spec 後保留的）：

- ux-probe：`645120e`（network-break：task subagent 遇到 Network break 改成續跑，不算失敗）
- specs-review：`e7360f4`、`9624c87`（previous-report-issues：它的 Previous report 改成也略過 Issue 還開著的項目，並只留指標）；`.scratch/transcript-module/spec.md`（刪掉它「沒有 Run record 時讀 `/drain` transcript」的後備）
- outcome-audit：`98cdaa2`（上次 audit 的 Self-applied：複製到多個 transcript 的訊息只算一次）；`e7360f4`（previous-report-issues 改第 7 節）；`.scratch/transcript-module/spec.md`（第 4 節改成呼叫 `transcripts` 指令）
- arch-audit：`e7360f4`、`9624c87`（previous-report-issues 改它的 Disposition 那段）
- 沒算進去的：skill 自己執行留下的 commit（`[rule-audit] trim:`/`report:`、`[arch-audit] report:`、`[outcome-audit] report:`）；`bd06c8b`（triage-grill）只是拿 specs-review、arch-audit 當先例；`645120e` 對 soak-tune 只說「它不派 subagent」；`98cdaa2` 與 transcript-module 的 spec 對 run-record 只提到 `--prompts` 的輸出、內部搬進 library 而行為不變；`e7360f4` 對 rule-audit 只是列名，沒改它的檔案。

沒有乾淨落地的：無。期間內沒有 `- Batch run failed` 行；期間內 8 份 Run record 的 Result 都是 `merged`；audit 開始時唯一未 merge 的本地分支 transcript-module 正在執行中（Claim，不是訊號），之後已 merge。

被 revert 的 Self-applied：0（`main` 上的兩個 revert 都在 2026-10-12，撤的也不是 Self-applied）。

Monke 的糾正：期間內 18 筆，依類別（session 以 id 前四碼表示，日期為 UTC）：

- **沒驗證就說好了**（5）
  - 2026-12-01 Entropy `0ec8`「為什麼現在上牆節奏沒有照我預期？你在做的時候沒有驗證到那段嗎？」：做完沒驗到「承」段的上牆節奏。
  - 2026-12-04 Entropy `0848`「還是會一閃一閃的欸」：道具頭盔閃爍的修正沒有生效。
  - 2026-12-04 Entropy `ffbc`「現在道具頭盔在「承」段還是沒有沈積欸」：修正後仍沒有沉積。
  - 2026-12-09 my-friend `43ad`「你是不是沒有去看 `補拍檔案/box[01/02/03]`?」：比對時漏看一整個資料夾。
  - 2026-12-10 my-friend `7a37`「簡報上的沒綠匡欸？而且這張用在很多頁裡你連檢查一下都懶嗎？」：換圖後沒逐頁看過簡報。
- **規則沒照做**（3）
  - 2026-12-02 Entropy `890a`「你可以維持 abc 選項不要用天干地支嗎？」：選項用了甲乙丙。
  - 2026-12-10 agent-workflow `eba1`「不要再用天干地支了，請用英文字母當選項」：同上，第二次；當天已由 option-letters（`78eb756`）寫進 `global.md`。
  - 2026-12-09 cy-my-square `82c7`「蛤？你沒讀 knowledge_base.conf 嗎？」：沒照 `global.md` 讀 Knowledge base 的設定。
- **忽略先前說過的事**（2）
  - 2026-12-07 my-friend `fc70`「案子都開始跑多久了是要改什麼？」：又問要不要改已送出的計劃書。
  - 2026-12-10 my-friend `7a37`「不要再問我要不要改細部計劃書了，都跟你講幾次已經送出了」：同一件事再問；該專案的 `CLAUDE.md` 已寫「已送館，不再改」。
- **誤讀請求**（2）
  - 2026-12-01 Entropy `0809`「我其實沒有想到原形，我指的是肉身」：把對象讀成原形。
  - 2026-12-08 cy-my-square `af1d`「我的要求很簡單：簡報裡設計的長怎樣網頁就長怎樣」：沒照簡報的設計與給的素材做。
- **該問卻直接做**（1）
  - 2026-11-30 Entropy `3319`「這個功能沒有 grill過…要不要規定之後有這種『我沒特別說要 grill 的要求』時…先來決定要走哪條路？」：沒 grill 就做了功能；當天已由 request-decisions（`8c4e87a`）寫進 `workflow.md`。
- **該做卻來問**（1）
  - 2026-12-01 Entropy `3a32`「你幫我改。一件事情可以你來做就給你做」：把自己能做的事交給 Monke。
- **忘了現成的工具**（1）
  - 2026-11-30 Entropy `1a72`「你是不是忘記有 hot check 可以用」。
- **其他**（3）
  - 2026-12-09 my-friend `ee54`「這些subagents 有必要用 fable 嗎？」：subagent 沿用 session 的 model；2026-12-10 已由 subagent-model（`d9f7ef4`）寫進 `global.md`。
  - 2026-12-09 workbot `b412`「『要不要加進行事曆』的提問，並沒有給我『都不用』的選項」：問題少了一個選項。
  - 2026-12-07 my-friend `8ef6`「現在的文字 AI 感有點重」：文稿品質。

## 對照

重改率 = 有 Named 訊號的功能 ÷ 功能數。少於 5 個功能的值寫 樣本不足，不下結論。

**Merge**

| 值 | 功能 | 重改 | 重改率 |
| --- | ---: | ---: | --- |
| ask | 15 | 4 | 27% |
| auto | 2 | 0 | 樣本不足 |
| — | 37 | 0 | 0% |

**Plan**

| 值 | 功能 | 重改 | 重改率 |
| --- | ---: | ---: | --- |
| no | 15 | 4 | 27% |
| yes | 2 | 0 | 樣本不足 |
| — | 37 | 0 | 0% |

**Execute**

| 值 | 功能 | 重改 | 重改率 |
| --- | ---: | ---: | --- |
| inline | 15 | 4 | 27% |
| sdd | 2 | 0 | 樣本不足 |
| — | 37 | 0 | 0% |

**Route**

| 值 | 功能 | 重改 | 重改率 |
| --- | ---: | ---: | --- |
| inline | 15 | 4 | 27% |
| sdd | 2 | 0 | 樣本不足 |
| direct | 37 | 0 | 0% |

**大小**

| 值 | 功能 | 重改 | 重改率 |
| --- | ---: | ---: | --- |
| 4–8 KB | 2 | 1 | 樣本不足 |
| >8 KB | 15 | 3 | 20% |
| direct (no spec) | 37 | 0 | 0% |

**Model**

| 值 | 功能 | 重改 | 重改率 |
| --- | ---: | ---: | --- |
| claude-opus-5-5 | 15 | 1 | 7% |
| — | 39 | 3 | 8% |

**Effort**

| 值 | 功能 | 重改 | 重改率 |
| --- | ---: | ---: | --- |
| high | 15 | 1 | 7% |
| — | 39 | 3 | 8% |


觀察：4 個重改的功能都是有 spec 的 Inline skill（specs-review、outcome-audit、arch-audit、ux-probe），重改都來自後來的共用規則（Previous report、Network break、`transcripts` 指令）改到它們；Direct 37 個沒有一個重改。有 Run record 的功能（都是 claude-opus-5-5、high）裡重改的是 arch-audit 一個。期間只有 10 天，merge 在期間內的 8 個功能觀察時間都很短。

## 習慣

只看 studio 這台。次數是 30 天（2026-11-10 起）／14 天（2026-11-26 起），Monke 的 slash command 與 agent 的 Skill 呼叫分開；「最後」是 Monke 最後一次用的日期（agent 的最後日期 `transcripts skills` 沒有給，見處置 R3）。

| skill | Monke 30/14 天 | agent 30/14 天 | Monke 最後 |
| --- | --- | --- | --- |
| next | 82/46 | 0/0 | 2026-12-10 |
| nxt | 4/4 | 0/0 | 2026-11-30 |
| drain | 22/13 | 0/0 | 2026-12-08 |
| dr | 5/5 | 0/0 | 2026-12-02 |
| sync-workflow | 21/14 | 0/0 | 2026-12-10 |
| sw | 1/1 | 0/0 | 2026-12-08 |
| rule-audit | 10/3 | 0/0 | 2026-12-10 |
| outcome-audit | 8/8 | 0/0 | 2026-12-10 |
| specs-review | 7/7 | 0/0 | 2026-12-02 |
| sr | 2/2 | 0/0 | 2026-12-08 |
| ts | 5/5 | 0/0 | 2026-12-08 |
| arch-audit | 1/1 | 0/0 | 2026-12-10 |
| send-issue | 0/0 | 17/17 | — |
| ux-probe | 9/0 | 0/0 | 2026-11-20 |
| cr、gwd、generate-kit-proposal、soak-tune | 0/0 | 0/0 | — |
| grill-with-docs | 78/48 | 2/2 | 2026-12-10 |
| grilling | 0/0 | 114/71 | — |
| domain-modeling | 0/0 | 79/49 | — |
| to-spec | 59/33 | 0/0 | 2026-12-10 |
| code-review | 0/0 | 100/64 | — |
| diagnosing-bugs | 5/3 | 8/6 | 2026-12-10 |
| wait-what | 10/7 | 0/0 | 2026-12-03 |
| writing-for-agents | 1/0 | 4/4 | 2026-11-12 |
| codebase-design | 0/0 | 1/1 | — |
| improve-codebase-architecture、prototype、wizard、wayfinder、teach、research、handoff、retro、to-questionnaire | 0/0 | 0/0 | — |

Unused（14 天內 Monke 和 agent 都沒用過）：ux-probe、generate-kit-proposal、soak-tune、improve-codebase-architecture、prototype、wizard、wayfinder、teach、research、handoff、retro、to-questionnaire；別名 cr、gwd 是 2026-11-30 才加的，10 天內 0 次，還不到 14 天。其中 soak-tune、generate-kit-proposal 與 7 個第三方 skill 已在 Issue #38（還開著），這次不再提；`prototype` 剛被 grill-sketch（`7586150`）寫進 `workflow.md` 的 Draw the screen first，不建議移除；ux-probe 是有需要才跑的 probe，不建議。

Repeated（30 天內同一類請求打了 3 次以上）：

- 「可以 commit／可以，提交」33 次（2026-11-11 到 2026-12-10）：已在 Issue #38 第 4 項，這次不再提。
- 「Triage #n」24 次（2026-11-14 到 2026-12-10）：`workflow.md` **Issues** 已涵蓋，打字本身就是觸發，不建議。
- 「做 <slug>／執行 <spec>」22 次（2026-11-10 到 2026-12-10）：`/next` 給的下一步，照設計，不建議。
- Entropy 的「build apk／裝／頭盔狀態」17 次（2026-11-16 到 2026-12-04）：該專案已有自己的 `headsets` skill（Monke 18 次），已解決。
- 「commit／push／merge and push」11 次（2026-11-10 到 2026-12-08）、「進度回報／進度如何」9 次（2026-11-10 到 2026-12-02）：次數少、`/next` 部分涵蓋，不建議。

## 與上次比較

| totals | 2026-11-30 | 2026-12-10 |
| --- | ---: | ---: |
| features | 82 | 54 |
| reworked | 7 | 4 |
| rework_rate | 8.54% | 7.41% |
| likely | 678 | 155 |
| batch_failed | 0 | 0 |
| manual | 0 | 0 |
| reverted_self_applied | 0 | 0 |
| corrections | 88 | 18 |

上次的期間是 30 天，這次 10 天；功能數、Likely 與糾正的數字主要隨期間長度下降。糾正上次 88 筆（30 天、4 個 subagent 判讀），這次 18 筆（10 天、Smith 自己讀 505 則訊息）。

## 處置

- R1 `transcripts prompts` 把 harness 產生的行（續接摘要、interrupted、app was quit）算成 Owner message → Issue #47 https://github.com/davilivob/agent-workflow/issues/47
- R2 Eye check 落地後仍有 5 筆「沒驗證就說好了」的糾正，要不要用 hook 強制 → Issue #48 https://github.com/davilivob/agent-workflow/issues/48
- R3 `transcripts skills` 沒有給最後一次呼叫的日期 → Issue #49 https://github.com/davilivob/agent-workflow/issues/49（Lowest tier 合併）
- R4 從 `setup.sh` 的 `KEEP` 移除 `wizard` → Issue #49（Lowest tier 合併）
- R5 outcome-audit 第 3 節：沒有連字號的 slug 也比對 `/<slug>` → Issue #49（Lowest tier 合併）

## 沒看到的地方

- 其他裝置的 transcript：只讀了 studio；Unused 與 Repeated 只代表這台。
- 39 個功能沒有 Run record（多數 merge 在 2026-11-29 之前，另有 option-letters），Model 與 Effort 是 `—`。
- Likely 的共用檔排除：54 個功能時門檻是 28 個以上，一個檔案都沒排除（Issue #38 第 1 項，還開著）；Likely 仍被 `templates/workflow.md`、`global.md`、`CONTEXT.md` 佔滿。Likely 的 slug 也包含 skill 自己的 prefix（`rule-audit`、`outcome-audit` 的執行 commit）與只有 spec commit 的 transcript-module。
- 糾正只從 `transcripts prompts` 的 80 字判讀，沒有打開任何 transcript 查上下文；grill 回答裡的不同意（例如「為啥不直接…」）沒算成糾正。有些可能漏掉或誤收。
- `transcripts prompts` 的輸出混進了不是 Monke 打的行（見處置 R1），讀的時候手動略過。
- 沒有連字號的 slug（如 drain）只比對 `[drain]`、`` `drain` ``、`.scratch/drain`：`645120e` 改了 drain 的 Failed 定義，但訊息裡寫的是 `/drain`，所以沒成為 drain 的 Named 候選（見處置 R5）。
- 第 2、3 節用 scratchpad 裡的一次性腳本從 git 算出，沒有測試。
