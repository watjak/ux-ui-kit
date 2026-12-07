# ux-audit rules for this project

<!-- Read by ux-ui-kit:ux-audit after .ux-ui-kit/config.json. Keep all six headings, even when a section is short.
     Precedence: AGENTS.md / CLAUDE.md, then this file, then the skill. -->

## Who walks

Name the personas who walk every task, and which persona owns which task.
<!-- e.g. "Always PS1 and PS2. T1, T9 → PS3; T6 → PS6 reading the exported file." -->

## How to run

Say how to launch the product on fictional data, which commands give walk counts, and which sizes to repeat at.
<!-- e.g. "make demo (temp user-data dir); make budgets; repeat at 1280×720 with the largest font." -->

Name the biggest realistic dataset for the heavy-data walk, and how to load it on fictional data.
<!-- e.g. "20+ cycles, 15 people (make demo-large)." -->

Name the slowest device or network profile for the slow-device walk, and which tasks have a time budget.
<!-- e.g. "a low-end phone on 4G (CPU 4× slower, Slow 4G throttling); N24 is timed." -->

Name where the walk scripts and their screenshots live, so the audit can read what they work around.
<!-- e.g. "test/e2e/*.e2e.ts; SHOTS=<dir> make e2e" -->

## Judgement rules

List the project's own pass/fail rules, and the task frequency order findings are sorted by.
<!-- e.g. "Frequency: T4 > T5 > T3 > T6. Keyboard-only completion of T4 is required." -->

## Severity

Refine P1–P4 for this product (you may raise a level; a wrong write or a false belief is never graded below P1): what counts as a false belief, and which tasks are daily for which persona.
<!-- e.g. "P1: wrong totals, blank shown as day off. P2: a block in T3, T4a–T4g, T5, T6, T7 for PS1 or PS2." -->

## Output contract

Give the report's exact headings in the project's language, its columns, and where it is saved.
<!-- e.g. "สรุป · ตารางงาน · จุดที่ผู้ใช้ติด · ข้อความที่ควรเปลี่ยน · ลำดับแนะนำ; saved in docs/ux/audit/." -->

## Checklist

List the project-specific checks to tick before the report is handed over.
<!-- e.g. "- [ ] every word checked against docs/hig/glossary.md" -->
