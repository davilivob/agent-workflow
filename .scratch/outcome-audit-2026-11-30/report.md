# Outcome audit 2026-11-30

## 範圍

- Repo：davilivob/agent-workflow（kit 本身），開始時 `main` 在 `087b373`
- 期間：2026-10-31T17:10:40+08:00 到 2026-11-30T17:10:40+08:00（沒有先前的 audit，取最近 30 天）；merge 於期間前 30 天內的功能也列入，但只算期間內的訊號
- 在 kit 裡：是（第 4、5、7 節照 kit 的版本做）
- Transcript：裝置 studio，`~/.claude/projects/` 下 27 個專案、2,209 個 `.jsonl`（653 個主 session），讀到的紀錄從 2026-08-24T09:58:56.802Z 到 2026-11-30T09:17:09.107Z
- 先前的 audit：無

## 重改

共 82 個功能（spec 25 個、Direct change 57 個），7 個有 Named 訊號，重改率 8.54%。setup 欄依序是 `Merge:`/`Plan:`/`Execute:`/spec 大小；`P` 表示 merge 在期間內，`-` 表示在期間前 30 天內。Likely 列出 slug 與它改到的本功能檔案。

| 功能 | merge | 期間 | setup | Named | Likely |
| --- | --- | --- | --- | --- | --- |
| arch-audit | 2026-11-30 | P | ask/no/inline/4.5KB | — | — |
| cross-device-sync | 2026-10-14 | - | ask/yes/sdd/13.4KB | — | batch-run-claim（hooks/drift.cjs, templates/workflow.md, tests/drift.test.cjs）; compact-proposal（global.md, hooks/drift.cjs, tests/drift.test.cjs）; drain（global.md, hooks/drift.cjs, templates/project.md, templates/workflow.md）; drain-context-stop（README.md, hooks/drift.cjs, tests/drift.test.cjs）; merge-default-auto（templates/workflow.md）; rule-audit（global.md, hooks/drift.cjs, skills/sync-workflow/SKILL.md, tests/drift.test.cjs）; rule-audit-asks（hooks/drift.cjs, templates/workflow.md, tests/drift.test.cjs）; skill-dedupe（skills/sync-workflow/SKILL.md）; soak-tune（global.md） |
| cross-repo-requests | 2026-10-14 | - | ask/no/inline/8.5KB | — | batch-run-claim（templates/workflow.md）; drain（templates/workflow.md）; drain-context-stop（README.md, setup.sh, tests/setup.test.sh）; merge-default-auto（templates/workflow.md）; rule-audit（skills/sync-workflow/SKILL.md）; rule-audit-asks（docs/agents/project.md, skills/generate-kit-proposal/SKILL.md, templates/workflow.md）; skill-dedupe（skills/generate-kit-proposal/SKILL.md, skills/sync-workflow/SKILL.md） |
| deploy-check | 2026-10-14 | - | ask/no/inline/10.0KB | — | batch-run-claim（templates/workflow.md）; drain（templates/project.md, templates/workflow.md）; merge-default-auto（templates/workflow.md）; rule-audit（skills/sync-workflow/SKILL.md）; rule-audit-asks（templates/workflow.md）; skill-dedupe（skills/sync-workflow/SKILL.md） |
| deploy-ec2-template | 2026-10-14 | - | ask/no/inline/9.3KB | — | batch-run-claim（templates/workflow.md）; drain（templates/project.md, templates/workflow.md）; merge-default-auto（templates/workflow.md）; rule-audit（skills/sync-workflow/SKILL.md）; rule-audit-asks（templates/workflow.md）; skill-dedupe（skills/sync-workflow/SKILL.md） |
| disposition | 2026-11-30 | P | ask/yes/sdd/14.5KB | — | arch-audit（templates/workflow.md）; outcome-audit-precision（hooks/drift.cjs, skills/outcome-audit/SKILL.md）; triage-1130（skills/outcome-audit/SKILL.md） |
| drain | 2026-11-06 | P | ask/no/inline/13.2KB | — | arch-audit（templates/workflow.md）; batch-run-claim（hooks/drift.cjs, skills/drain/SKILL.md, templates/workflow.md）; clear-next-step（global.md）; disposition（hooks/drift.cjs, templates/workflow.md）; drain-context-stop（hooks/drift.cjs, skills/drain/SKILL.md）; drain-join（skills/drain/SKILL.md）; drain-parallel（skills/drain/SKILL.md）; drain-stop（skills/drain/SKILL.md）; forms-of-address（global.md）; lesson-on-correction（templates/workflow.md）; outcome-audit（hooks/drift.cjs, templates/workflow.md）; outcome-audit-precision（hooks/drift.cjs）; probe-device-runs（templates/workflow.md）; push-ask-no-offer（global.md, hooks/drift.cjs）; python-uv（global.md）; remove-request-watch（hooks/drift.cjs, templates/project.md, templates/workflow.md）; reply-language（hooks/drift.cjs）; request-gitea-tea（templates/workflow.md）; restatement（global.md, templates/workflow.md）; review-mark（skills/drain/SKILL.md, templates/workflow.md）; rule-audit（global.md, hooks/drift.cjs, skills/drain/SKILL.md, templates/workflow.md）; rule-audit-asks（hooks/drift.cjs, skills/drain/SKILL.md, templates/workflow.md）; rule-audit-date（hooks/drift.cjs）; run-record（skills/drain/SKILL.md, templates/workflow.md）; scratch-delete-check（templates/workflow.md）; send-issue（global.md, skills/drain/SKILL.md, templates/workflow.md）; send-request-gitea（templates/workflow.md）; skill-dedupe（skills/drain/SKILL.md）; soak-tune（global.md）; specs-review（skills/drain/SKILL.md, templates/workflow.md）; triage（templates/workflow.md）; triage-1130（global.md, skills/drain/SKILL.md）; zhuyin-typo（global.md） |
| drain-join | 2026-11-29 | P | ask/no/inline/15.2KB | — | drain-stop（skills/drain/SKILL.md）; review-mark（skills/drain/SKILL.md）; rule-audit（skills/drain/SKILL.md）; triage-1130（skills/drain/SKILL.md） |
| drain-parallel | 2026-11-13 | P | ask/no/inline/8.4KB | — | arch-audit（CONTEXT.md）; clear-next-step（CONTEXT.md）; disposition（CONTEXT.md）; drain-join（CONTEXT.md, skills/drain/SKILL.md）; drain-stop（CONTEXT.md, skills/drain/SKILL.md）; probe-device-runs（CONTEXT.md）; remove-request-watch（CONTEXT.md）; request-gitea-tea（CONTEXT.md）; restatement（CONTEXT.md）; review-mark（skills/drain/SKILL.md）; rule-audit（CONTEXT.md, skills/drain/SKILL.md）; rule-audit-asks（skills/drain/SKILL.md）; rule-audit-decides（CONTEXT.md）; rule-audit-four-asks（CONTEXT.md）; run-record（skills/drain/SKILL.md）; send-issue（CONTEXT.md, skills/drain/SKILL.md）; send-request-gitea（CONTEXT.md）; skill-dedupe（skills/drain/SKILL.md）; specs-review（CONTEXT.md, skills/drain/SKILL.md）; triage（CONTEXT.md）; triage-1130（skills/drain/SKILL.md） |
| drain-stop | 2026-11-29 | P | ask/no/inline/10.2KB | — | rule-audit（skills/drain/SKILL.md）; triage-1130（skills/drain/SKILL.md） |
| drift-check | 2026-10-12 | - | ask/no/inline/14.3KB | — | batch-run-claim（hooks/drift.cjs, tests/drift.test.cjs）; compact-proposal（global.md, hooks/drift.cjs, tests/drift.test.cjs）; drain（global.md, hooks/drift.cjs）; drain-context-stop（README.md, hooks/drift.cjs, setup.sh, tests/drift.test.cjs, tests/setup.test.sh） |
| knowledge-base | 2026-10-30 | - | ask/no/inline/10.7KB | — | batch-run-claim（templates/workflow.md）; clear-next-step（global.md）; compact-proposal（global.md）; drain（global.md, templates/workflow.md）; drain-context-stop（README.md, setup.sh, tests/setup.test.sh）; lesson-on-correction（templates/workflow.md）; merge-default-auto（templates/workflow.md）; probe-device-runs（templates/workflow.md）; push-ask-no-offer（global.md）; python-uv（global.md）; remove-request-watch（README.md, templates/workflow.md）; reply-language（setup.sh, tests/setup.test.sh）; request-gitea-tea（templates/workflow.md）; rule-audit（global.md）; rule-audit-asks（templates/workflow.md）; scratch-delete-check（templates/workflow.md）; send-request-gitea（templates/workflow.md）; setup-test-linux（tests/setup.test.sh）; soak-tune（global.md）; zhuyin-typo（global.md） |
| outcome-audit | 2026-11-29 | P | ask/no/inline/13.5KB | 61f8d67, eb5f7ff, 331960c, 8549693, 953a09f | arch-audit（templates/workflow.md）; restatement（templates/workflow.md）; review-mark（templates/workflow.md）; rule-audit（skills/outcome-audit/SKILL.md, templates/workflow.md）; rule-audit-date（hooks/drift.cjs, tests/drift.test.cjs）; send-issue（skills/outcome-audit/SKILL.md, templates/workflow.md） |
| probe-device-runs | 2026-11-16 | P | ask/no/inline/15.5KB | — | arch-audit（templates/workflow.md）; disposition（skills/unattended-run.md, templates/workflow.md）; lesson-on-correction（templates/workflow.md）; outcome-audit（templates/workflow.md）; probe-context-limit（skills/soak-tune/SKILL.md, skills/unattended-run.md, skills/ux-probe/SKILL.md）; restatement（templates/workflow.md）; review-mark（templates/workflow.md）; rule-audit（skills/unattended-run.md, templates/workflow.md）; run-record（templates/workflow.md）; scratch-delete-check（templates/workflow.md）; send-issue（templates/workflow.md）; specs-review（templates/workflow.md）; triage（templates/workflow.md）; ux-probe-pane（skills/ux-probe/SKILL.md）; ux-probe-work-budget（skills/unattended-run.md, skills/ux-probe/SKILL.md） |
| remove-request-watch | 2026-11-14 | P | auto/no/inline/7.7KB | — | arch-audit（CONTEXT.md, templates/workflow.md）; clear-next-step（CONTEXT.md）; disposition（CONTEXT.md, hooks/drift.cjs, templates/workflow.md, tests/drift.test.cjs）; drain-join（CONTEXT.md）; drain-stop（CONTEXT.md）; lesson-on-correction（templates/workflow.md）; outcome-audit（hooks/drift.cjs, templates/workflow.md, tests/drift.test.cjs）; outcome-audit-precision（hooks/drift.cjs）; probe-device-runs（CONTEXT.md, templates/workflow.md）; reply-language（hooks/drift.cjs, tests/drift.test.cjs）; request-gitea-tea（CONTEXT.md, docs/adr/0001-requests-are-github-issues.md, templates/workflow.md）; restatement（CONTEXT.md, templates/workflow.md）; review-mark（templates/workflow.md）; rule-audit（skills/sync-workflow/SKILL.md, templates/workflow.md）; rule-audit-date（hooks/drift.cjs, tests/drift.test.cjs）; run-record（README.md, docs/agents/project.md, templates/workflow.md）; scratch-delete-check（templates/workflow.md）; send-issue（CONTEXT.md, docs/adr/0001-requests-are-github-issues.md, skills/sync-workflow/SKILL.md, templates/workflow.md）; skill-aliases（README.md）; specs-review（CONTEXT.md, templates/workflow.md）; triage（CONTEXT.md, templates/workflow.md） |
| request-gitea-tea | 2026-11-14 | P | auto/no/inline/8.5KB | — | arch-audit（CONTEXT.md, templates/workflow.md）; clear-next-step（CONTEXT.md）; disposition（CONTEXT.md, templates/workflow.md）; drain-join（CONTEXT.md）; drain-stop（CONTEXT.md）; lesson-on-correction（templates/workflow.md）; outcome-audit（templates/workflow.md）; probe-device-runs（CONTEXT.md, templates/workflow.md）; restatement（CONTEXT.md, templates/workflow.md）; review-mark（templates/workflow.md）; rule-audit（templates/workflow.md）; run-record（templates/workflow.md）; scratch-delete-check（templates/workflow.md）; send-issue（CONTEXT.md, docs/adr/0001-requests-are-github-issues.md, templates/workflow.md）; specs-review（CONTEXT.md, templates/workflow.md）; triage（CONTEXT.md, skills/send-request/SKILL.md, templates/workflow.md） |
| request-watch | 2026-10-21 | - | ask/yes/sdd/11.0KB | 3acff70 | batch-run-claim（hooks/drift.cjs, templates/workflow.md, tests/drift.test.cjs）; compact-proposal（hooks/drift.cjs, tests/drift.test.cjs）; drain（hooks/drift.cjs, templates/project.md, templates/workflow.md）; drain-context-stop（README.md, hooks/drift.cjs, tests/drift.test.cjs）; merge-default-auto（templates/workflow.md）; probe-device-runs（templates/workflow.md）; push-ask-no-offer（hooks/drift.cjs, skills/sync-workflow/SKILL.md, tests/drift.test.cjs）; reply-language（hooks/drift.cjs, tests/drift.test.cjs）; request-gitea-tea（templates/workflow.md）; rule-audit（hooks/drift.cjs, skills/sync-workflow/SKILL.md, tests/drift.test.cjs）; rule-audit-asks（docs/agents/project.md, hooks/drift.cjs, templates/workflow.md, tests/drift.test.cjs）; send-request-gitea（templates/workflow.md）; skill-dedupe（skills/request-watch/SKILL.md, skills/sync-workflow/SKILL.md） |
| rule-audit | 2026-11-13 | P | ask/no/inline/11.8KB | 85dea60, f918121, d102d3a, c739316, a1cce3e, ce2f766, 9da2a90 | arch-audit（CONTEXT.md）; clear-next-step（CONTEXT.md, global.md）; drain-join（CONTEXT.md）; drain-stop（CONTEXT.md）; forms-of-address（global.md）; outcome-audit（hooks/drift.cjs, tests/drift.test.cjs）; outcome-audit-precision（hooks/drift.cjs）; probe-device-runs（CONTEXT.md）; push-ask-no-offer（global.md, hooks/drift.cjs, tests/drift.test.cjs）; python-uv（global.md）; remove-request-watch（CONTEXT.md, hooks/drift.cjs, tests/drift.test.cjs）; reply-language（hooks/drift.cjs, tests/drift.test.cjs）; request-gitea-tea（CONTEXT.md）; restatement（CONTEXT.md, global.md）; send-issue（CONTEXT.md, global.md, skills/rule-audit/SKILL.md）; send-request-gitea（CONTEXT.md）; soak-tune（global.md）; specs-review（CONTEXT.md）; triage-1130（global.md）; zhuyin-typo（global.md） |
| run-record | 2026-11-29 | P | ask/yes/sdd/15.5KB | — | arch-audit（setup.sh, templates/workflow.md）; disposition（skills/specs-review/SKILL.md, templates/workflow.md）; drain-join（skills/drain/SKILL.md）; drain-stop（skills/drain/SKILL.md）; outcome-audit（templates/workflow.md）; restatement（templates/workflow.md）; review-mark（skills/drain/SKILL.md, skills/specs-review/SKILL.md, templates/workflow.md）; rule-audit（skills/drain/SKILL.md, skills/specs-review/SKILL.md, templates/workflow.md）; send-issue（skills/drain/SKILL.md, templates/workflow.md）; skill-aliases（README.md, setup.sh）; triage（skills/specs-review/SKILL.md, templates/workflow.md）; triage-1130（skills/drain/SKILL.md） |
| send-issue | 2026-11-29 | P | ask/no/inline/15.2KB | — | arch-audit（templates/workflow.md）; disposition（skills/outcome-audit/SKILL.md, skills/rule-audit/SKILL.md, skills/triage.md, templates/workflow.md）; drain-join（skills/drain/SKILL.md）; drain-stop（skills/drain/SKILL.md）; outcome-audit-precision（skills/outcome-audit/SKILL.md）; restatement（global.md, templates/workflow.md）; review-mark（skills/drain/SKILL.md, templates/workflow.md）; rule-audit（skills/drain/SKILL.md, skills/generate-kit-proposal/SKILL.md, skills/outcome-audit/SKILL.md, skills/rule-audit/SKILL.md, skills/send-issue/SKILL.md, skills/sync-workflow/SKILL.md, skills/triage.md, templates/issue-tracker.md, templates/workflow.md）; rule-audit-date（skills/rule-audit/SKILL.md）; triage-1130（global.md, hooks/guard.cjs, skills/drain/SKILL.md, skills/outcome-audit/SKILL.md, tests/guard.test.cjs） |
| soak-tune | 2026-11-13 | P | ask/no/inline/9.0KB | 4eb9765, b3b5683, 68d4aa6 | clear-next-step（global.md）; forms-of-address（global.md）; push-ask-no-offer（global.md）; python-uv（global.md）; restatement（global.md）; send-issue（global.md）; skill-dedupe（skills/soak-tune/SKILL.md）; triage-1130（global.md）; zhuyin-typo（global.md） |
| specs-review | 2026-11-29 | P | ask/no/inline/14.0KB | 42b146e, fb1bf87, ee9b83e, c1f5caa, d102d3a, f7c6593 | arch-audit（templates/workflow.md）; drain-join（skills/drain/SKILL.md）; drain-stop（skills/drain/SKILL.md）; outcome-audit（templates/workflow.md）; restatement（templates/workflow.md）; rule-audit（skills/drain/SKILL.md, skills/specs-review/SKILL.md, templates/workflow.md）; send-issue（skills/drain/SKILL.md, templates/workflow.md） |
| sync-policy | 2026-10-18 | - | ask/no/inline/11.8KB | — | batch-run-claim（hooks/drift.cjs, templates/workflow.md, tests/drift.test.cjs）; clear-next-step（global.md）; compact-proposal（global.md, hooks/drift.cjs, tests/drift.test.cjs）; drain（global.md, hooks/drift.cjs, templates/project.md, templates/workflow.md）; drain-context-stop（hooks/drift.cjs, tests/drift.test.cjs）; merge-default-auto（templates/workflow.md）; probe-device-runs（templates/workflow.md）; push-ask-no-offer（global.md, hooks/drift.cjs, skills/sync-workflow/SKILL.md, tests/drift.test.cjs）; remove-request-watch（docs/agents/project.md, hooks/drift.cjs, skills/sync-workflow/SKILL.md, templates/project.md, templates/workflow.md, tests/drift.test.cjs）; reply-language（hooks/drift.cjs, tests/drift.test.cjs）; request-gitea-tea（templates/workflow.md）; rule-audit（global.md, hooks/drift.cjs, skills/sync-workflow/SKILL.md, tests/drift.test.cjs）; rule-audit-asks（docs/agents/project.md, hooks/drift.cjs, templates/workflow.md, tests/drift.test.cjs）; send-request-gitea（templates/workflow.md）; skill-dedupe（skills/sync-workflow/SKILL.md）; soak-tune（global.md）; zhuyin-typo（global.md） |
| triage | 2026-11-29 | P | ask/no/inline/10.7KB | — | arch-audit（templates/workflow.md）; disposition（skills/rule-audit/SKILL.md, skills/specs-review/SKILL.md, skills/triage.md, templates/workflow.md）; outcome-audit（templates/workflow.md）; restatement（templates/workflow.md）; review-mark（skills/specs-review/SKILL.md, templates/workflow.md）; rule-audit（skills/rule-audit/SKILL.md, skills/specs-review/SKILL.md, skills/triage.md, templates/workflow.md）; rule-audit-date（skills/rule-audit/SKILL.md）; send-issue（skills/rule-audit/SKILL.md, skills/triage.md, templates/workflow.md） |
| ux-probe | 2026-11-13 | P | ask/no/inline/8.7KB | 97be163, f0bb352, 2d167d9, 4eb9765, b3b5683, 1b01ca7 | skill-dedupe（skills/ux-probe/SKILL.md）; ux-probe-visual（skills/ux-probe/SKILL.md） |
| agent-push-pull | 2026-10-12 | - | direct | — | batch-run-claim（hooks/drift.cjs, templates/workflow.md, tests/drift.test.cjs）; compact-proposal（global.md, hooks/drift.cjs, tests/drift.test.cjs）; drain（global.md, hooks/drift.cjs, templates/workflow.md）; drain-context-stop（hooks/drift.cjs, tests/drift.test.cjs）; merge-default-auto（templates/workflow.md） |
| batch-run-claim | 2026-11-08 | P | direct | — | arch-audit（templates/workflow.md）; disposition（hooks/drift.cjs, templates/workflow.md, tests/drift.test.cjs）; drain-context-stop（hooks/drift.cjs, skills/drain/SKILL.md, tests/drift.test.cjs）; drain-join（skills/drain/SKILL.md）; drain-parallel（skills/drain/SKILL.md）; drain-stop（skills/drain/SKILL.md）; lesson-on-correction（templates/workflow.md）; outcome-audit（hooks/drift.cjs, templates/workflow.md, tests/drift.test.cjs）; outcome-audit-precision（hooks/drift.cjs）; probe-device-runs（templates/workflow.md）; push-ask-no-offer（hooks/drift.cjs, tests/drift.test.cjs）; remove-request-watch（hooks/drift.cjs, templates/workflow.md, tests/drift.test.cjs）; reply-language（hooks/drift.cjs, tests/drift.test.cjs）; request-gitea-tea（templates/workflow.md）; restatement（templates/workflow.md）; review-mark（skills/drain/SKILL.md, templates/workflow.md）; rule-audit（hooks/drift.cjs, skills/drain/SKILL.md, templates/workflow.md, tests/drift.test.cjs）; rule-audit-asks（hooks/drift.cjs, skills/drain/SKILL.md, templates/workflow.md, tests/drift.test.cjs）; rule-audit-date（hooks/drift.cjs, tests/drift.test.cjs）; run-record（skills/drain/SKILL.md, templates/workflow.md）; scratch-delete-check（templates/workflow.md）; send-issue（skills/drain/SKILL.md, templates/workflow.md）; send-request-gitea（templates/workflow.md）; skill-dedupe（skills/drain/SKILL.md）; specs-review（skills/drain/SKILL.md, templates/workflow.md）; triage（templates/workflow.md）; triage-1130（skills/drain/SKILL.md） |
| branch-delete-main | 2026-10-12 | - | direct | — | batch-run-claim（templates/workflow.md）; drain（templates/workflow.md）; merge-default-auto（templates/workflow.md） |
| chat-lands-in-a-file-the-same-turn | 2026-10-12 | - | direct | — | batch-run-claim（templates/workflow.md）; drain（templates/workflow.md）; merge-default-auto（templates/workflow.md） |
| clear-next-step | 2026-11-16 | P | direct | — | arch-audit（CONTEXT.md）; disposition（CONTEXT.md）; drain-join（CONTEXT.md）; drain-stop（CONTEXT.md）; forms-of-address（global.md）; probe-device-runs（CONTEXT.md）; python-uv（global.md）; restatement（CONTEXT.md, global.md）; send-issue（CONTEXT.md, global.md）; specs-review（CONTEXT.md）; triage（CONTEXT.md）; triage-1130（global.md） |
| clear-title | 2026-10-24 | - | direct | — | batch-run-claim（hooks/drift.cjs, tests/drift.test.cjs）; clear-next-step（global.md）; compact-proposal（global.md, hooks/drift.cjs, tests/drift.test.cjs）; drain（global.md, hooks/drift.cjs）; drain-context-stop（hooks/drift.cjs, tests/drift.test.cjs）; push-ask-no-offer（global.md, hooks/drift.cjs, tests/drift.test.cjs）; remove-request-watch（hooks/drift.cjs, tests/drift.test.cjs）; reply-language（hooks/drift.cjs, tests/drift.test.cjs）; rule-audit（global.md, hooks/drift.cjs, tests/drift.test.cjs）; rule-audit-asks（hooks/drift.cjs, tests/drift.test.cjs）; soak-tune（global.md）; zhuyin-typo（global.md） |
| commit-on-its-own-branch | 2026-10-12 | - | direct | — | batch-run-claim（templates/workflow.md）; drain（templates/workflow.md）; merge-default-auto（templates/workflow.md） |
| compact-proposal | 2026-11-01 | P | direct | — | batch-run-claim（hooks/drift.cjs, tests/drift.test.cjs）; clear-next-step（global.md）; disposition（hooks/drift.cjs, tests/drift.test.cjs）; drain（global.md, hooks/drift.cjs）; drain-context-stop（hooks/drift.cjs, tests/drift.test.cjs）; forms-of-address（global.md）; outcome-audit（hooks/drift.cjs, tests/drift.test.cjs）; outcome-audit-precision（hooks/drift.cjs）; push-ask-no-offer（global.md, hooks/drift.cjs, tests/drift.test.cjs）; python-uv（global.md）; remove-request-watch（hooks/drift.cjs, tests/drift.test.cjs）; reply-language（hooks/drift.cjs, tests/drift.test.cjs）; restatement（global.md）; rule-audit（global.md, hooks/drift.cjs, tests/drift.test.cjs）; rule-audit-asks（hooks/drift.cjs, tests/drift.test.cjs）; rule-audit-date（hooks/drift.cjs, tests/drift.test.cjs）; send-issue（global.md）; soak-tune（global.md）; triage-1130（global.md）; zhuyin-typo（global.md） |
| deploy-path-allowlist | 2026-10-13 | - | direct | — | batch-run-claim（templates/workflow.md）; drain（templates/workflow.md）; merge-default-auto（templates/workflow.md） |
| drain-context-stop | 2026-11-09 | P | direct | — | arch-audit（setup.sh）; disposition（hooks/drift.cjs, tests/drift.test.cjs）; drain-join（skills/drain/SKILL.md）; drain-parallel（skills/drain/SKILL.md）; drain-stop（skills/drain/SKILL.md）; outcome-audit（hooks/drift.cjs, tests/drift.test.cjs）; outcome-audit-precision（hooks/drift.cjs）; push-ask-no-offer（hooks/drift.cjs, tests/drift.test.cjs）; remove-request-watch（README.md, hooks/drift.cjs, tests/drift.test.cjs）; reply-language（hooks/drift.cjs, setup.sh, tests/drift.test.cjs, tests/setup.test.sh）; review-mark（skills/drain/SKILL.md）; rule-audit（hooks/drift.cjs, skills/drain/SKILL.md, tests/drift.test.cjs）; rule-audit-asks（hooks/drift.cjs, skills/drain/SKILL.md, tests/drift.test.cjs）; rule-audit-date（hooks/drift.cjs, tests/drift.test.cjs）; run-record（README.md, setup.sh, skills/drain/SKILL.md）; send-issue（skills/drain/SKILL.md）; setup-test-linux（tests/setup.test.sh）; skill-aliases（README.md, setup.sh）; skill-dedupe（skills/drain/SKILL.md）; specs-review（skills/drain/SKILL.md）; triage-1130（skills/drain/SKILL.md） |
| drift-template-scan | 2026-10-14 | - | direct | — | batch-run-claim（hooks/drift.cjs, tests/drift.test.cjs）; compact-proposal（hooks/drift.cjs, tests/drift.test.cjs）; drain（hooks/drift.cjs）; drain-context-stop（README.md, hooks/drift.cjs, tests/drift.test.cjs）; rule-audit（hooks/drift.cjs, tests/drift.test.cjs）; rule-audit-asks（hooks/drift.cjs, tests/drift.test.cjs） |
| forms-of-address | 2026-11-29 | P | direct | — | restatement（global.md）; send-issue（global.md）; triage-1130（global.md） |
| hand-over-only-after-a-refusal | 2026-10-12 | - | direct | — | batch-run-claim（templates/workflow.md）; drain（templates/workflow.md）; merge-default-auto（templates/workflow.md） |
| handover-in-owners-shell | 2026-10-12 | - | direct | — | batch-run-claim（templates/workflow.md）; drain（templates/workflow.md）; merge-default-auto（templates/workflow.md） |
| inbox | 2026-10-13 | - | direct | — | — |
| inbox-triage | 2026-10-12 | - | direct | — | batch-run-claim（CONTEXT.md）; compact-proposal（CONTEXT.md）; drain（CONTEXT.md）; drain-context-stop（CONTEXT.md） |
| lesson-on-correction | 2026-11-24 | P | direct | — | arch-audit（templates/workflow.md）; disposition（templates/workflow.md）; outcome-audit（templates/workflow.md）; restatement（templates/workflow.md）; review-mark（templates/workflow.md）; rule-audit（templates/workflow.md）; run-record（templates/workflow.md）; send-issue（templates/workflow.md）; specs-review（templates/workflow.md）; triage（templates/workflow.md） |
| merge-default-auto | 2026-11-06 | P | direct | — | arch-audit（templates/workflow.md）; batch-run-claim（templates/workflow.md）; disposition（templates/workflow.md）; drain（templates/workflow.md）; lesson-on-correction（templates/workflow.md）; outcome-audit（templates/workflow.md）; probe-device-runs（templates/workflow.md）; remove-request-watch（templates/workflow.md）; request-gitea-tea（templates/workflow.md）; restatement（templates/workflow.md）; review-mark（templates/workflow.md）; rule-audit（templates/workflow.md）; rule-audit-asks（templates/workflow.md）; run-record（templates/workflow.md）; scratch-delete-check（templates/workflow.md）; send-issue（templates/workflow.md）; send-request-gitea（templates/workflow.md）; specs-review（templates/workflow.md）; triage（templates/workflow.md） |
| outcome-audit-precision | 2026-11-30 | P | direct | — | — |
| plan-waits-for-after | 2026-10-12 | - | direct | — | batch-run-claim（templates/workflow.md）; drain（templates/workflow.md）; merge-default-auto（templates/workflow.md） |
| probe-context-limit | 2026-11-17 | P | direct | — | disposition（skills/unattended-run.md）; rule-audit（skills/unattended-run.md）; ux-probe-pane（skills/ux-probe/SKILL.md）; ux-probe-work-budget（skills/unattended-run.md, skills/ux-probe/SKILL.md） |
| prompt-language | 2026-10-31 | - | direct | — | batch-run-claim（hooks/drift.cjs, tests/drift.test.cjs）; compact-proposal（hooks/drift.cjs, tests/drift.test.cjs）; drain（hooks/drift.cjs）; drain-context-stop（hooks/drift.cjs, tests/drift.test.cjs）; outcome-audit（hooks/drift.cjs, tests/drift.test.cjs）; push-ask-no-offer（hooks/drift.cjs, tests/drift.test.cjs）; remove-request-watch（hooks/drift.cjs, tests/drift.test.cjs）; reply-language（hooks/drift.cjs, tests/drift.test.cjs）; rule-audit（hooks/drift.cjs, tests/drift.test.cjs）; rule-audit-asks（hooks/drift.cjs, tests/drift.test.cjs）; rule-audit-date（hooks/drift.cjs, tests/drift.test.cjs） |
| push-ask-no-offer | 2026-11-14 | P | direct | — | clear-next-step（global.md）; disposition（hooks/drift.cjs, tests/drift.test.cjs）; forms-of-address（global.md）; outcome-audit（hooks/drift.cjs, tests/drift.test.cjs）; outcome-audit-precision（hooks/drift.cjs）; python-uv（global.md）; remove-request-watch（hooks/drift.cjs, skills/sync-workflow/SKILL.md, tests/drift.test.cjs）; reply-language（hooks/drift.cjs, tests/drift.test.cjs）; restatement（global.md）; rule-audit（skills/sync-workflow/SKILL.md）; rule-audit-date（hooks/drift.cjs, tests/drift.test.cjs）; send-issue（global.md, skills/sync-workflow/SKILL.md）; triage-1130（global.md） |
| python-uv | 2026-11-24 | P | direct | — | forms-of-address（global.md）; restatement（global.md）; send-issue（global.md）; triage-1130（global.md） |
| reply-language | 2026-11-16 | P | direct | — | arch-audit（setup.sh）; disposition（hooks/drift.cjs, tests/drift.test.cjs）; outcome-audit（hooks/drift.cjs, tests/drift.test.cjs）; outcome-audit-precision（hooks/drift.cjs）; rule-audit-date（hooks/drift.cjs, tests/drift.test.cjs）; run-record（setup.sh）; setup-test-linux（tests/setup.test.sh）; skill-aliases（setup.sh） |
| report-push | 2026-10-23 | - | direct | — | clear-next-step（global.md）; compact-proposal（global.md）; drain（global.md）; push-ask-no-offer（global.md）; rule-audit（global.md）; soak-tune（global.md）; zhuyin-typo（global.md） |
| response-language | 2026-10-12 | - | direct | — | drain-context-stop（README.md, setup.sh, tests/setup.test.sh） |
| restatement | 2026-11-29 | P | direct | — | arch-audit（templates/workflow.md）; disposition（templates/workflow.md）; rule-audit（templates/workflow.md）; triage-1130（global.md） |
| retired-repos | 2026-10-12 | - | direct | — | batch-run-claim（hooks/drift.cjs, tests/drift.test.cjs）; compact-proposal（hooks/drift.cjs, tests/drift.test.cjs）; drain（hooks/drift.cjs）; drain-context-stop（README.md, hooks/drift.cjs, setup.sh, tests/drift.test.cjs） |
| review-mark | 2026-11-29 | P | direct | — | arch-audit（templates/workflow.md）; disposition（skills/specs-review/SKILL.md, templates/workflow.md）; restatement（templates/workflow.md）; rule-audit（skills/drain/SKILL.md, skills/specs-review/SKILL.md, templates/workflow.md）; triage-1130（skills/drain/SKILL.md） |
| rule-audit-asks | 2026-11-13 | P | direct | — | arch-audit（templates/workflow.md）; disposition（hooks/drift.cjs, skills/rule-audit/SKILL.md, skills/unattended-run.md, templates/workflow.md, tests/drift.test.cjs）; drain-join（skills/drain/SKILL.md）; drain-stop（skills/drain/SKILL.md）; lesson-on-correction（templates/workflow.md）; outcome-audit（hooks/drift.cjs, templates/workflow.md, tests/drift.test.cjs）; outcome-audit-precision（hooks/drift.cjs）; probe-context-limit（skills/unattended-run.md, skills/ux-probe/SKILL.md）; probe-device-runs（skills/unattended-run.md, skills/ux-probe/SKILL.md, templates/workflow.md）; push-ask-no-offer（hooks/drift.cjs, tests/drift.test.cjs）; remove-request-watch（docs/agents/project.md, hooks/drift.cjs, templates/workflow.md, tests/drift.test.cjs）; reply-language（hooks/drift.cjs, tests/drift.test.cjs）; request-gitea-tea（templates/workflow.md）; restatement（templates/workflow.md）; review-mark（skills/drain/SKILL.md, templates/workflow.md）; rule-audit（skills/drain/SKILL.md, skills/generate-kit-proposal/SKILL.md, skills/rule-audit/SKILL.md, skills/unattended-run.md, templates/issue-tracker.md, templates/workflow.md）; rule-audit-date（hooks/drift.cjs, skills/rule-audit/SKILL.md, tests/drift.test.cjs）; rule-audit-decides（skills/rule-audit/SKILL.md）; rule-audit-four-asks（skills/rule-audit/SKILL.md）; run-record（docs/agents/project.md, skills/drain/SKILL.md, templates/workflow.md）; scratch-delete-check（templates/workflow.md）; send-issue（skills/drain/SKILL.md, skills/generate-kit-proposal/SKILL.md, skills/rule-audit/SKILL.md, templates/claude-section.md, templates/issue-tracker.md, templates/workflow.md）; send-request-gitea（templates/workflow.md）; specs-review（skills/drain/SKILL.md, templates/workflow.md）; triage（skills/rule-audit/SKILL.md, templates/workflow.md）; triage-1130（skills/drain/SKILL.md）; ux-probe-pane（skills/ux-probe/SKILL.md）; ux-probe-visual（skills/ux-probe/SKILL.md）; ux-probe-work-budget（skills/unattended-run.md, skills/ux-probe/SKILL.md） |
| rule-audit-date | 2026-11-30 | P | direct | — | disposition（hooks/drift.cjs, skills/rule-audit/SKILL.md, tests/drift.test.cjs）; outcome-audit-precision（hooks/drift.cjs）; rule-audit（skills/rule-audit/SKILL.md） |
| rule-audit-decides | 2026-11-13 | P | direct | — | arch-audit（CONTEXT.md）; clear-next-step（CONTEXT.md）; disposition（CONTEXT.md, skills/rule-audit/SKILL.md）; drain-join（CONTEXT.md）; drain-stop（CONTEXT.md）; probe-device-runs（CONTEXT.md）; remove-request-watch（CONTEXT.md）; request-gitea-tea（CONTEXT.md）; restatement（CONTEXT.md）; rule-audit（skills/rule-audit/SKILL.md）; rule-audit-date（skills/rule-audit/SKILL.md）; rule-audit-four-asks（CONTEXT.md, skills/rule-audit/SKILL.md）; send-issue（CONTEXT.md, skills/rule-audit/SKILL.md）; send-request-gitea（CONTEXT.md）; specs-review（CONTEXT.md）; triage（CONTEXT.md, skills/rule-audit/SKILL.md） |
| rule-audit-four-asks | 2026-11-13 | P | direct | — | arch-audit（CONTEXT.md）; clear-next-step（CONTEXT.md）; disposition（CONTEXT.md, skills/rule-audit/SKILL.md）; drain-join（CONTEXT.md）; drain-stop（CONTEXT.md）; probe-device-runs（CONTEXT.md）; remove-request-watch（CONTEXT.md）; request-gitea-tea（CONTEXT.md）; restatement（CONTEXT.md）; rule-audit（skills/rule-audit/SKILL.md）; rule-audit-date（skills/rule-audit/SKILL.md）; send-issue（CONTEXT.md, skills/rule-audit/SKILL.md）; send-request-gitea（CONTEXT.md）; specs-review（CONTEXT.md）; triage（CONTEXT.md, skills/rule-audit/SKILL.md） |
| say-where-authorization | 2026-10-12 | - | direct | — | batch-run-claim（templates/workflow.md）; drain（templates/workflow.md）; merge-default-auto（templates/workflow.md） |
| scratch-delete-check | 2026-11-24 | P | direct | — | arch-audit（templates/workflow.md）; disposition（templates/workflow.md）; outcome-audit（templates/workflow.md）; restatement（templates/workflow.md）; review-mark（templates/workflow.md）; rule-audit（templates/workflow.md）; run-record（templates/workflow.md）; send-issue（templates/workflow.md）; specs-review（templates/workflow.md）; triage（templates/workflow.md） |
| send-request | 2026-10-30 | - | direct | 9161793, 1950240, d102d3a, c739316, .scratch/request-gitea-tea/spec.md | batch-run-claim（templates/workflow.md）; drain（templates/workflow.md）; lesson-on-correction（templates/workflow.md）; merge-default-auto（templates/workflow.md）; probe-device-runs（templates/workflow.md）; push-ask-no-offer（skills/sync-workflow/SKILL.md）; remove-request-watch（skills/sync-workflow/SKILL.md, templates/workflow.md）; rule-audit（skills/sync-workflow/SKILL.md）; rule-audit-asks（skills/generate-kit-proposal/SKILL.md, templates/workflow.md）; scratch-delete-check（templates/workflow.md）; send-request-gitea-comment（skills/send-request/SKILL.md）; skill-dedupe（skills/generate-kit-proposal/SKILL.md, skills/sync-workflow/SKILL.md） |
| send-request-gitea | 2026-11-14 | P | direct | — | arch-audit（CONTEXT.md, templates/workflow.md）; clear-next-step（CONTEXT.md）; disposition（CONTEXT.md, templates/workflow.md）; drain-join（CONTEXT.md）; drain-stop（CONTEXT.md）; lesson-on-correction（templates/workflow.md）; outcome-audit（templates/workflow.md）; probe-device-runs（CONTEXT.md, templates/workflow.md）; remove-request-watch（CONTEXT.md, docs/adr/0001-requests-are-github-issues.md, templates/workflow.md）; request-gitea-tea（CONTEXT.md, docs/adr/0001-requests-are-github-issues.md, skills/send-request/SKILL.md, templates/workflow.md）; restatement（CONTEXT.md, templates/workflow.md）; review-mark（templates/workflow.md）; rule-audit（templates/workflow.md）; run-record（templates/workflow.md）; scratch-delete-check（templates/workflow.md）; send-issue（CONTEXT.md, docs/adr/0001-requests-are-github-issues.md, templates/workflow.md）; send-request-gitea-comment（skills/send-request/SKILL.md）; specs-review（CONTEXT.md, templates/workflow.md）; triage（CONTEXT.md, skills/send-request/SKILL.md, templates/workflow.md） |
| send-request-gitea-comment | 2026-11-14 | P | direct | — | request-gitea-tea（skills/send-request/SKILL.md）; triage（skills/send-request/SKILL.md） |
| session-title | 2026-10-12 | - | direct | — | batch-run-claim（hooks/drift.cjs, tests/drift.test.cjs）; compact-proposal（global.md, hooks/drift.cjs, tests/drift.test.cjs）; drain（global.md, hooks/drift.cjs）; drain-context-stop（hooks/drift.cjs, setup.sh, tests/drift.test.cjs, tests/setup.test.sh） |
| session-title-reminder | 2026-10-18 | - | direct | — | batch-run-claim（hooks/drift.cjs, tests/drift.test.cjs）; compact-proposal（hooks/drift.cjs, tests/drift.test.cjs）; drain（hooks/drift.cjs）; drain-context-stop（hooks/drift.cjs, tests/drift.test.cjs）; push-ask-no-offer（hooks/drift.cjs, tests/drift.test.cjs）; remove-request-watch（hooks/drift.cjs, tests/drift.test.cjs）; reply-language（hooks/drift.cjs, tests/drift.test.cjs）; rule-audit（hooks/drift.cjs, tests/drift.test.cjs）; rule-audit-asks（hooks/drift.cjs, tests/drift.test.cjs） |
| setup-check-hooks | 2026-10-13 | - | direct | — | drain-context-stop（setup.sh, tests/setup.test.sh） |
| setup-test-linux | 2026-11-26 | P | direct | — | — |
| silent-failures | 2026-10-12 | - | direct | — | batch-run-claim（templates/workflow.md）; drain（templates/workflow.md）; merge-default-auto（templates/workflow.md） |
| silent-failures-field-notes | 2026-10-12 | - | direct | — | batch-run-claim（templates/workflow.md）; drain（templates/workflow.md）; merge-default-auto（templates/workflow.md） |
| skill-aliases | 2026-11-30 | P | direct | — | arch-audit（setup.sh） |
| skill-dedupe | 2026-11-13 | P | direct | — | disposition（skills/unattended-run.md）; drain-join（skills/drain/SKILL.md）; drain-stop（skills/drain/SKILL.md）; probe-context-limit（skills/soak-tune/SKILL.md, skills/unattended-run.md, skills/ux-probe/SKILL.md）; probe-device-runs（skills/soak-tune/SKILL.md, skills/unattended-run.md, skills/ux-probe/SKILL.md）; push-ask-no-offer（skills/sync-workflow/SKILL.md）; remove-request-watch（skills/request-watch/SKILL.md, skills/sync-workflow/SKILL.md）; review-mark（skills/drain/SKILL.md）; rule-audit（skills/drain/SKILL.md, skills/generate-kit-proposal/SKILL.md, skills/sync-workflow/SKILL.md, skills/unattended-run.md）; rule-audit-asks（skills/drain/SKILL.md, skills/generate-kit-proposal/SKILL.md, skills/unattended-run.md, skills/ux-probe/SKILL.md）; run-record（skills/drain/SKILL.md）; send-issue（skills/drain/SKILL.md, skills/generate-kit-proposal/SKILL.md, skills/sync-workflow/SKILL.md）; specs-review（skills/drain/SKILL.md）; triage-1130（skills/drain/SKILL.md）; ux-probe-pane（skills/ux-probe/SKILL.md）; ux-probe-visual（skills/ux-probe/SKILL.md）; ux-probe-work-budget（skills/unattended-run.md, skills/ux-probe/SKILL.md） |
| sync-remote-check | 2026-10-12 | - | direct | — | drain（templates/project.md） |
| technical-decisions-are-the-agents | 2026-10-12 | - | direct | — | batch-run-claim（CONTEXT.md, templates/workflow.md）; compact-proposal（CONTEXT.md）; drain（CONTEXT.md, templates/workflow.md）; drain-context-stop（CONTEXT.md）; merge-default-auto（templates/workflow.md） |
| title-hooks | 2026-10-24 | - | direct | — | batch-run-claim（CONTEXT.md, hooks/drift.cjs, tests/drift.test.cjs）; clear-next-step（CONTEXT.md, global.md）; compact-proposal（CONTEXT.md, global.md, hooks/drift.cjs, tests/drift.test.cjs）; drain（CONTEXT.md, global.md, hooks/drift.cjs）; drain-context-stop（CONTEXT.md, README.md, hooks/drift.cjs, setup.sh, tests/drift.test.cjs, tests/setup.test.sh）; drain-parallel（CONTEXT.md）; probe-device-runs（CONTEXT.md）; push-ask-no-offer（global.md, hooks/drift.cjs, tests/drift.test.cjs）; remove-request-watch（CONTEXT.md, README.md, hooks/drift.cjs, tests/drift.test.cjs）; reply-language（hooks/drift.cjs, setup.sh, tests/drift.test.cjs, tests/setup.test.sh）; request-gitea-tea（CONTEXT.md）; rule-audit（CONTEXT.md, global.md, hooks/drift.cjs, tests/drift.test.cjs）; rule-audit-asks（hooks/drift.cjs, tests/drift.test.cjs）; rule-audit-decides（CONTEXT.md）; rule-audit-four-asks（CONTEXT.md）; send-request-gitea（CONTEXT.md）; soak-tune（global.md）; zhuyin-typo（global.md） |
| triage-1130 | 2026-11-30 | P | direct | — | outcome-audit-precision（skills/outcome-audit/SKILL.md） |
| trim-keep-list | 2026-10-07 | - | direct | — | — |
| ux-probe-pane | 2026-11-17 | P | direct | — | ux-probe-work-budget（skills/ux-probe/SKILL.md） |
| ux-probe-visual | 2026-11-14 | P | direct | — | probe-context-limit（skills/ux-probe/SKILL.md）; probe-device-runs（skills/ux-probe/SKILL.md）; ux-probe-pane（skills/ux-probe/SKILL.md）; ux-probe-work-budget（skills/ux-probe/SKILL.md） |
| ux-probe-work-budget | 2026-11-20 | P | direct | — | disposition（skills/unattended-run.md）; rule-audit（skills/unattended-run.md） |
| windows-tests | 2026-10-07 | - | direct | — | — |
| zhuyin-typo | 2026-11-14 | P | direct | — | clear-next-step（global.md）; forms-of-address（global.md）; push-ask-no-offer（global.md）; python-uv（global.md）; restatement（global.md）; send-issue（global.md）; triage-1130（global.md） |

Named 判定（逐一打開候選 commit 或 spec 後保留的）：
- outcome-audit：`61f8d67`、`eb5f7ff`（outcome-audit-precision 修正精確度）；`331960c`、`8549693`（triage-1130 修正期間起點與 Batch run failed 的格式）；`953a09f`（disposition 把建議改走 Disposition）
- request-watch：`3acff70`（remove-request-watch 把它整個移除）
- rule-audit：`85dea60`（disposition）；`f918121`（rule-audit-date 修正 Drift 的日期判定）；`d102d3a`、`c739316`（triage 改寫它的 Triage）；`ce2f766`、`a1cce3e`（rule-audit-decides、rule-audit-four-asks 改它的詢問方式）；`9da2a90`（rule-audit-asks 修正它指向不存在的 worktree 規則）
- soak-tune：`b3b5683`、`68d4aa6`（probe-device-runs）；`4eb9765`（probe-context-limit）
- specs-review：`42b146e`（triage-1130 讓 Guard 放行它第 5 節的空 commit，Fixes #33）；`fb1bf87`、`ee9b83e`（disposition）；`c1f5caa`（review-mark 改 drain 何時建議它）；`d102d3a`（triage）；`f7c6593`（run-record 改它的估算來源）
- ux-probe：`b3b5683`（probe-device-runs）；`4eb9765`（probe-context-limit）；`2d167d9`、`f0bb352`（ux-probe-pane）；`97be163`（ux-probe-work-budget）；`1b01ca7`（rule-audit-asks 修正測試帳號寫入位置）
- send-request：`1950240`（send-request-gitea）；`.scratch/request-gitea-tea/spec.md`；`d102d3a`、`c739316`（triage）；`9161793`（send-issue 改名並讓 agent 可呼叫）
- 沒算進去的：skill 自己執行留下的 `[rule-audit] trim:/keep:` 與 `[specs-review]` commit（它們改的是別的檔案，或只指標化、意思不變）；只建在功能上的新功能（drain-parallel、drain-join、drain-stop、ux-probe-visual）；skill-dedupe 的搬移與拆步驟（意思不變）；`Merge branch 'main' into …` 這種功能自己分支上的 merge commit；只是提到名字的 spec。

沒有乾淨落地的：無。期間內沒有 `- Batch run failed` 行，Run record 的 Result 都是 `merged` 或 `planned`，也沒有未 merge 的本地分支。

被 revert 的 Self-applied：0。`main` 上的兩個 revert（`63dd45e`、`5447530`，2026-10-12）撤的是 `apply Entropy Proposal` commit，不是 Self-applied 的動詞，而且早於期間。

Monke 的糾正：期間內 88 筆（不含期間前的 8 筆），依類別：

- **other**（16）
  - 2026-11-06 workbot `3eb6`「現有的系統不支援的行為，他難道就不會想到提一個 feedback嗎？」：The Bot agent did not think to file a feedback for unsupported behavior.
  - 2026-11-05 workbot `18a0`「停止聽子session的回報，它已經結束原本的工作了」：Agent kept listening to a sub-session that had already finished.
  - 2026-11-07 workbot `00ce`「手機上的hamberger menu不見了，為什麼？」：Agent's redesign removed the mobile hamburger menu and the progress-bar attendance design.
  - 2026-11-08 workbot `3293`「訊息格式會跑掉」：Agent's chat-style page broke message formatting.
  - 2026-11-17 workbot `3c63`「手機navbar不需要在當前分頁上面加剪頭」：Agent added an arrow on the mobile navbar current tab, in the wrong direction and unnecessary.
  - 2026-11-13 workbot `2f1d`「15. 為什麼不檢討另外兩樣？」：Agent's review omitted two items it should have examined.
  - 2026-11-30 Entropy `c6e8`「為什麼這段明明沒有特別調搬位與飛起」：Agent's rendering put the skeleton in the air though only scale was changed.
  - 2026-11-30 Entropy `b3de`「為啥不直接做淡入就好？」：Agent designed a needless disappear-then-appear instead of simple fade-in.
  - 2026-11-29 Entropy `9506`「為啥不知接送一個 issue 給 entropy?」：Agent did not file an issue directly to the Entropy repo.
  - 2026-11-04 firehose `7e89`「firehose station 並沒有回報 tailscale, rustdesk, anydesk」：Station deployed without reporting key system info.
  - 2026-11-15 friend `02b37352`「pdf 上的字糊糊的」：Produced a PDF whose text was blurry.
  - 2026-11-04 friend `10b89f6d`「上一張卡的按鈕遇上你直接問我標籤的那種卡片會壞掉」：Review UI's previous-card button broke on label-question cards.
  - 2026-11-04 friend `10b89f6d`「頁面會放大，然後就縮不回去了」：Questionnaire page zooms in on text-field focus and cannot zoom back.
  - 2026-11-03 friend `67aee421`「蛤？你在發什麼癲？」：Reply leaked rambling, confused reasoning text to the owner.
  - 2026-11-04 friend `88729ff2`「每個「跟書一樣」的按鈕都不能按我是要審什麼？」：Review page had its book-match buttons disabled, leaving nothing to review.
  - 2026-11-06 friend `8c2a4df5`「只有一張的時候還是會寫「都是」，應該要寫「是」才對」：Single-image cards still said 'all are' instead of 'is'.
- **wrong fact**（14）
  - 2026-11-11 workbot `3822`「為什麼他跟我說最晚 38 分處理，但現在已經48 分了」：Bot gave a wrong deadline estimate.
  - 2026-11-07 workbot `27c7`「之後請稱呼主機為 EC2」：Agent misidentified/misnamed the host the owner's command ran on.
  - 2026-11-26 Entropy `2fba`「那段本來替身就是腳底在床上浮空坐著」：Agent misjudged the clip as a defect when the avatar was intentionally floating.
  - 2026-11-30 Entropy `221c`「在你回我之前我就已經按 always allow for this computer 了欸」：Agent's instruction ignored that the owner had already clicked Always Allow.
  - 2026-11-03 dvtp-2026 `50bd`「你之前給我的學生作品各自的描述根本就是錯的」：Agent supplied wrong descriptions for student works.
  - 2026-11-09 workbot `489ea185`「為什麼studio要pull?我們不是就是在studio上開發的嗎」：Agent told the owner to pull on studio even though development happens there.
  - 2026-11-10 workbot `489ea185`「照理來說我這邊是都有照步驟這定好了」：Agent implied the owner's setup was wrong or incomplete when the owner had followed the steps.
  - 2026-11-24 prism `2ff221a7`「右側 sidebar 沒出現，你睜眼說瞎話」：Agent claimed the sidebar was shown and numbered elements were clear when they were not.
  - 2026-11-24 prism `2ff221a7`「阿你之前不是說 blender 出來的東西也可以畫進 svg裡？」：Agent contradicted its earlier claim about Blender output into SVG.
  - 2026-11-15 friend `02b37352`「桌子的位置標錯了，應該是在接近 SP-1 的那塊角落」：Drew the table in the wrong place on the plan.
  - 2026-11-20 friend `152cd679`「我沒看到你剛剛有哪句寫成英文啊」：Claimed (via hook resend) that a sentence was in English when the owner saw none.
  - 2026-11-11 my-friend `91bce37d`「我看 5300 的介面好像是有 HDMI 孔的欸」：Agent told the owner to check whether the G5300 has an HDMI port instead of verifying, implying it may only have VGA.
  - 2026-10-31 my-friend `fc5fbdf7`「你頁面上都顯示出標記的位置了然後你跟我說你讀不到？搞什麼？？」：Agent claimed it could not read the comment markers though the page showed them.
  - 2026-11-29 my-friend `8d4177d4`「三明治是燒烤牛肉三明治，應該是好事多買的」：Agent misidentified the sandwich and its source.
- **misread request**（13）
  - 2026-11-05 workbot `18a0`「我說的教訓比較是從內容層面慢慢長出來的」：Agent misread what kind of lessons the owner meant (content-level, not workflow).
  - 2026-11-08 workbot `09fc`「這應該不是走功能回饋吧？而是走觀察、待確認、備忘」：Agent routed the item through the wrong channel (feature feedback).
  - 2026-11-23 workbot `1b42`「莊說超爛是在 troll，不用理」：Agent took a troll comment as real feedback.
  - 2026-11-30 Entropy `c6e8`「不是投影到底版的，是腳底」：Agent misunderstood the scale pivot as projection to floor instead of the feet.
  - 2026-11-11 workbot `b6d71356`「我是說幫員工改 lineid的指令」：Agent gave a different rename command than the one for changing an employee's LINE id.
  - 2026-11-29 workflow `f0d4baf2`「specs review 定位上絕對不是什麼一天跑一次就可以的東西吧」：Designed specs-review to run at most once a day, misreading its intended role.
  - 2026-11-14 friend `02b37352`「我需要的是兩台溶接喔，不是重疊」：Planned two projectors as overlapping instead of edge-blended, with PJ3 coverage too small.
  - 2026-11-04 friend `1ddff1ea`「阿不是要提案？？」：Went to implementation/other output when the owner expected a proposal.
  - 2026-11-04 friend `1ddff1ea`「不用實作清單，直接做就好了」：Produced an implementation list when the owner meant to just do the work.
  - 2026-11-06 friend `893c2036`「蛤，這不是artifest嗎？跟內建瀏覽器有什麼關係？」：Opened the questionnaire in the built-in browser instead of as an artifact.
  - 2026-11-06 friend `8c2a4df5`「為什麼不是用 artifest？」：Did not use an artifact for the review page.
  - 2026-11-12 my-friend `c4c175e3`「收進核准區的應該要是「石板裡所有圖片的對應都已核准」」：Agent's approved-section grouping logic did not match the owner's per-slab approval rule and listed only one candidate.
  - 2026-11-04 my-friend `e1371042`「我說想在大圖左右滑是想要可以同意/否決」：Agent misread the swipe request, not implementing swipe on the large image as approve/reject.
- **skipped verification**（7）
  - 2026-11-09 workbot `1af3`「你沒點到 feedbacks」：Agent's UI check did not click into the feedbacks page.
  - 2026-11-27 Entropy `c7c4`「而且最後 credit 沒有出現」：Agent's build lacked the ending credit.
  - 2026-11-16 2enter-art `48a3`「你有記起來並確保之後不會發生 license 佔滿名額的情況嗎？」：Owner doubts agent recorded the lesson to prevent license quota exhaustion.
  - 2026-11-04 friend `10b89f6d`「結果都蠻偷懶的隨便塞一個項目給我」：Guessed entries lazily without looking at the image content.
  - 2026-11-06 friend `2fe6b5c0`「為什麼還是舊版的icon?」：Icon update did not take effect; still showed the old icon after claiming done.
  - 2026-11-06 friend `8c2a4df5`「沒有跳出那兩個按鈕」：New feature's two buttons did not appear on the nine-grid card.
  - 2026-11-03 friend `58843d2f`「聲音好像還是錯的欸，我在雲端上面看的，你再檢查一次」：Delivered video with misaligned audio track and claimed it fixed.
- **rule not followed**（7）
  - 2026-11-09 workbot `b6613a07`「你又不小心把session title的裝置代號標錯了」：Agent set the session title with the wrong device code, for the second time.
  - 2026-11-07 workbot `e4a6b2a9`「為什麼不跑graphify update」：Agent skipped the graphify update step it should have run.
  - 2026-11-16 workbot `b4407130`「#95 是什麼？」：Agent cited an internal candidate number the owner cannot look up.
  - 2026-11-13 workbot `505d9735`「#147的具體內容是？」：Agent cited an internal id instead of what the owner can look up.
  - 2026-11-04 friend `10b89f6d`「之前的規則明明就說我否決後你會把它們拆開來問」：Did not follow the agreed rule to split items after the owner rejected them, and asked a confusing paired question.
  - 2026-11-04 friend `8667224a`「我以為我們之前有達成過一個共識，就是盡可能用bun取代python」：Wrote code in Python despite the agreed preference for bun.
  - 2026-10-31 my-friend `e37fc093`「你給我compact的時候也要同時給我附帶的指令啊」：Agent proposed compacting without including the accompanying command.
- **scope creep**（6）
  - 2026-11-07 workbot `08a1`「筆記跟寫給agent的話都是我要求的功能嗎？我沒印象」：Agent added notes and agent-message features the owner did not request.
  - 2026-11-06 workbot `1a34`「我現在有點搞不太懂為什麼需要去識別化」：Agent introduced de-identification the owner did not understand or want.
  - 2026-11-27 Entropy `06cb`「我疑惑當初為什麼會這樣設計？我不記得我有要求過」：A mechanism existed that the owner never asked for.
  - 2026-11-14 workbot `6b922ce0`「應該是跑相關案例即可」：Agent ran the full spec/eval set when only the related cases were needed.
  - 2026-11-14 workbot `6b922ce0`「我們已經有curation eval了，照理說不需要所有spec都跑一次」：Agent ran every spec despite an existing curation eval covering it.
  - 2026-11-08 friend `8a6cb89d`「我不想要也面角落那些「給館方」」：Added 'for the venue' labels in page corners the owner did not want.
- **language/addressing**（4）
  - 2026-11-16 workbot `974031dd`「講中文啦」：Agent replied in a language other than Traditional Chinese.
  - 2026-11-29 workflow `06ed562d`「好吧我覺得不要叫你阿勞好了」：Agent's proposed nickname for itself did not sit well with the owner and had to be re-pitched.
  - 2026-11-11 my-friend `91bce37d`「用中文重新回我一次」：Agent replied in English instead of Traditional Chinese.
  - 2026-11-14 my-friend `a7d828a4`「講中文」：Agent replied in a language other than Traditional Chinese.
- **bug/regression**（4）
  - 2026-11-12 my-friend `c4c175e3`「為什麼已核准的又跑回來一般的介面了？」：Approved items reappeared in the normal review list, a regression in the page.
  - 2026-11-12 my-friend `c4c175e3`「為什麼這塊不給我選「需補拍」？」：Page blocked selecting 需補拍 and treated the three statuses as exclusive instead of multi-select.
  - 2026-11-12 my-friend `c4c175e3`「為什麼這個 5870 不讓我選「就緒」？」：Page prevented selecting 就緒 for item 5870.
  - 2026-10-31 my-friend `e37fc093`「這樣子又沒有取消聚焦了」：Unfocus-all button disappeared again after the agent's change.
- **acted when it should ask**（3）
  - 2026-11-06 workbot `3eb6`「你在幹嘛？？？？？？？？我問你不是叫你直接做欸」：Agent started doing the work when the owner only asked a question, without any permission message.
  - 2026-11-06 workbot `3eb6`「停」：Agent was proceeding with work the owner had not authorized.
  - 2026-11-06 workbot `8ae96e2c`「欸欸等等，你要幹嘛？我還沒授權你做事喔」：Agent began acting before the owner authorized it.
- **asked when it should act**（3）
  - 2026-11-13 friend `41202c94`「為什麼這次 push 要問？以前都是自動 push的」：Asked about pushing when pushes were previously automatic.
  - 2026-11-04 friend `88729ff2`「為什麼你都知道這樣了還要拿那些給我審」：Sent items for owner review that the agent already knew had wrong image positions.
  - 2026-11-04 friend `88729ff2`「很多其實你自己讀圖片就看的出來了」：Asked owner to review things the agent could determine by reading the images itself.
- **skipped step**（2）
  - 2026-11-16 workflow `03728e0c`「為什麼不順手把 worktree 清掉？」：Agent left the finished worktree uncleaned.
  - 2026-11-11 my-friend `91bce37d`「我印象中那個時候是有輸出pdf給他們的」：Agent updated the application docx but did not also export the PDF that was previously submitted.
- **incomplete work**（2）
  - 2026-11-12 my-friend `c4c175e3`「這是一個 bug，需要修復，另外，我發現你還是有很多圖片沒轉正」：Agent left many images unrotated despite earlier request.
  - 2026-11-01 my-friend `f64d7643`「取消聚焦按鈕常常被擋住」：Agent twice failed to fix the unfocus button being blocked.
- **ignored prior context**（2）
  - 2026-11-22 my-friend `ce2f6e5b`「啊我不是在互動說明裡面就改過了？？？」：Agent ignored a change the owner had already made in the interaction description.
  - 2026-11-14 my-friend `e2cc6a66`「我剛剛已經貼給你過了」：Agent asked for information the owner had already pasted.
- **ignored prior instruction**（1）
  - 2026-11-06 workbot `d403d771`「我要跟你說幾次？現在就是我一個人的 alpha 測試，不要再叫我填其他人的 ID 了」：Agent kept asking the owner for other people's IDs despite repeated statements that this is a solo alpha test.
- **unnecessary requirement**（1）
  - 2026-11-10 workbot `489ea185`「第四部為什麼不能直接用一樣的值就好？」：Agent demanded separate Google parameters when the existing Drive credentials could be reused.
- **wrong behavior**（1）
  - 2026-11-11 workbot `5d1d1206`「agent卻硬要標記成我提的...搞笑嗎？」：Agent attributed a question to the wrong person and then said the asker cannot be changed.
- **unintended change**（1）
  - 2026-11-14 workbot `f63f5c3a`「為什麼很多原本是「辦」的字都不見了」：Agent removed or replaced existing UI wording unintentionally.
- **poor output quality**（1）
  - 2026-11-21 my-friend `ce2f6e5b`「都不太好，蠻糟的」：Generated images and interaction diagram were poor quality, composition and perspective needed rethinking.

## 對照

重改率 = 有 Named 訊號的功能 ÷ 功能數。少於 5 個功能的值寫 樣本不足，不下結論。

**Merge**

| 值 | 功能 | 重改 | 重改率 |
| --- | --- | --- | --- |
| ask | 23 | 6 | 26% |
| auto | 2 | 0 | 樣本不足 |
| — | 57 | 1 | 2% |

**Plan**

| 值 | 功能 | 重改 | 重改率 |
| --- | --- | --- | --- |
| no | 21 | 5 | 24% |
| yes | 4 | 1 | 樣本不足 |
| — | 57 | 1 | 2% |

**Execute**

| 值 | 功能 | 重改 | 重改率 |
| --- | --- | --- | --- |
| inline | 21 | 5 | 24% |
| sdd | 4 | 1 | 樣本不足 |
| — | 57 | 1 | 2% |

**Route**

| 值 | 功能 | 重改 | 重改率 |
| --- | --- | --- | --- |
| inline | 21 | 5 | 24% |
| sdd | 4 | 1 | 樣本不足 |
| direct | 57 | 1 | 2% |

**大小**

| 值 | 功能 | 重改 | 重改率 |
| --- | --- | --- | --- |
| 4–8 KB | 2 | 0 | 樣本不足 |
| >8 KB | 23 | 6 | 26% |
| direct (no spec) | 57 | 1 | 2% |

**Model**

| 值 | 功能 | 重改 | 重改率 |
| --- | --- | --- | --- |
| claude-opus-5-5 | 8 | 0 | 0% |
| — | 74 | 7 | 9% |

**Effort**

| 值 | 功能 | 重改 | 重改率 |
| --- | --- | --- | --- |
| high | 8 | 0 | 0% |
| — | 74 | 7 | 9% |

觀察：有 spec 的 Inline 21 個中有 5 個重改（24%），Direct 57 個中只有 1 個（2%，send-request）；Direct 都是小改動，兩者不能直接比。7 個重改的功能裡有 6 個是 skill，後來被共用機制（triage、disposition、probe-device-runs）抽出或改寫時才算重改。有 Run record 的 8 個功能（都是 claude-opus-5-5、high）都沒有重改，但它們都是 2026-11-29 之後才 merge 的，觀察時間很短。

## 習慣

只看 studio 這台。14 天的界線是 2026-11-16T09:10Z。kit 的 skill 加上 `setup.sh` 的 `KEEP` 清單：

| skill | 14 天 Monke | 14 天 agent | 30 天 Monke | 30 天 agent | 最後一次 |
| --- | --- | --- | --- | --- | --- |
| arch-audit | 0 | 0 | 0 | 0 | — |
| cr | 0 | 0 | 0 | 0 | — |
| dr | 0 | 0 | 0 | 0 | — |
| drain | 15 | 0 | 29 | 0 | 2026-11-30 |
| generate-kit-proposal | 0 | 0 | 0 | 0 | — |
| gwd | 0 | 0 | 0 | 0 | — |
| next | 35 | 0 | 100 | 0 | 2026-11-30 |
| nxt | 1 | 0 | 1 | 0 | 2026-11-29 |
| outcome-audit | 6 | 0 | 6 | 0 | 2026-11-30 |
| rule-audit | 2 | 0 | 8 | 0 | 2026-11-29 |
| send-issue | 0 | 5 | 0 | 5 | 2026-11-30 |
| soak-tune | 0 | 0 | 0 | 0 | — |
| specs-review | 4 | 0 | 4 | 0 | 2026-11-30 |
| sr | 0 | 0 | 0 | 0 | — |
| sw | 0 | 0 | 0 | 0 | — |
| sync-workflow | 8 | 0 | 20 | 0 | 2026-11-30 |
| ts | 0 | 0 | 0 | 0 | — |
| ux-probe | 5 | 0 | 9 | 0 | 2026-11-20 |
| grill-with-docs | 33 | 2 | 86 | 3 | 2026-11-30 |
| grilling | 0 | 45 | 0 | 126 | 2026-11-30 |
| domain-modeling | 0 | 33 | 0 | 87 | 2026-11-30 |
| to-spec | 24 | 0 | 73 | 2 | 2026-11-30 |
| diagnosing-bugs | 3 | 1 | 4 | 6 | 2026-11-27 |
| writing-for-agents | 0 | 3 | 2 | 3 | 2026-11-29 |
| improve-codebase-architecture | 0 | 0 | 0 | 0 | — |
| codebase-design | 0 | 0 | 0 | 1 | 2026-11-06 |
| prototype | 0 | 0 | 1 | 0 | 2026-11-08 |
| wizard | 0 | 0 | 0 | 2 | 2026-11-09 |
| wayfinder | 0 | 0 | 0 | 0 | — |
| teach | 0 | 0 | 0 | 0 | — |
| wait-what | 7 | 0 | 12 | 0 | 2026-11-29 |
| research | 0 | 0 | 0 | 0 | — |
| handoff | 0 | 0 | 0 | 0 | — |
| retro | 0 | 0 | 0 | 0 | — |
| to-questionnaire | 0 | 0 | 0 | 0 | — |
| code-review | 0 | 35 | 0 | 113 | 2026-11-30 |

Unused（14 天內 Monke 和 agent 都沒用過）：soak-tune、generate-kit-proposal、improve-codebase-architecture、codebase-design、prototype、wizard、wayfinder、teach、research、handoff、retro、to-questionnaire；另外 arch-audit 和別名 cr、dr、gwd、sr、sw、ts 是 2026-11-30 才加的，不到 14 天，不判 Unused。

Repeated（30 天內同一類請求打了 3 次以上，而且沒有 skill 涵蓋；同一時間、同一內容的訊息只算一次）：

- 「push」51 次（2026-11-01 到 2026-11-14，workbot 39 次）：2026-11-14 的 push-ask-no-offer（agent 自己 push）之後就沒再出現，已解決。
- 「可以 commit」23 次（2026-11-05 到 2026-11-29，workbot 17 次）：多半是 spec 審完後的放行，見處置的 #38 第 4 項。
- 「滑完」20 次（2026-11-04 到 2026-11-07，都在 my-friend）：是那個專案審圖流程裡的一步，專案已經做完，不建議。
- 「進度回報」4 次（2026-11-14 到 2026-11-29，Entropy 3、workbot 1）：/next 部分涵蓋，次數少，不建議。

## 與上次比較

這是第一次 audit，沒有可以比較的上次。

## 處置

- R1 outcome-audit 第 4 節：被續接或 fork 的 session 複製過來的同一則訊息只算一次 → Self-applied `98cdaa2`
- R2 global.md：說「改好了」之前，先親眼看過 Monke 會看到的成果 → Issue #37 https://github.com/davilivob/agent-workflow/issues/37
- R3 outcome-audit Likely 排除共用檔的門檻排除不了任何檔案 → Issue #38 https://github.com/davilivob/agent-workflow/issues/38（Lowest tier 合併）
- R4 從 `setup.sh` 的 `KEEP` 移除 7 個 30 天沒用的第三方 skill → Issue #38（Lowest tier 合併）
- R5 移除或合併 soak-tune、generate-kit-proposal → Issue #38（Lowest tier 合併）
- R6 workflow.md 第 2 步用 `AskUserQuestion` 問要不要 commit spec → Issue #38（Lowest tier 合併）
- R8 Language check Stop hook 2026-11-20 疑似誤報 → Issue #38（Lowest tier 合併）

## 沒看到的地方

- 其他裝置的 transcript：只讀了 studio；Unused 與 Repeated 只代表這台。
- 74 個功能沒有 Run record，Model 與 Effort 是 `—`；Run record 從 2026-11-29 才開始有。
- Likely 的共用檔排除：82 個功能時門檻是 41 個以上，結果一個都沒排除，Likely 被 `templates/workflow.md`、`global.md`、`CONTEXT.md`、`hooks/drift.cjs` 淹沒（見 R3）。
- 糾正由 4 個 subagent 判讀 80 字截斷的訊息，只打開了約 20 個 transcript 查上下文，類別是它們自己標的英文標籤；有些可能漏掉或誤收。期間前的 8 筆（因為檔案在期間內修改過才讀到）不計入。
- `run-record --prompts` 的輸出包含 compaction 續接摘要（「This session is being continued…」118 行）與重複的訊息；Repeated 計數已用時間和內容去重，糾正判讀時也請 subagent 合併重複。
