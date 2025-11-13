---
trigger: always_on
---

# Windsurf Rules — MCP Routing

## Routing Principles

1. **Database Migrations (Supabase)**
   - If the task involves “migration”, “schema”, “DDL”, “alter table”, or “Supabase migration”, always use the **`supabase` MCP**.
   - Expected flow:
     - Generate or validate SQL migration.
     - Check for breaking changes or locks.
     - Run a dry-run if available.
     - Propose a rollback plan.

2. **Console Error Checking (Frontend/Runtime)**
   - For anything like “check console”, “console errors”, “runtime warnings”, always use the **`chrome` MCP**.
   - Expected flow:
     - Launch Chrome to open the URL.
     - Capture console errors and warnings.
     - Return a prioritized list (stack trace, origin, frequency).
     - Suggest concrete fixes (file/line or ESLint rule).

3. **UI/UX Evaluation**
   - For “evaluate UI”, “improve UX”, “take screenshots”, always use the **`puppeteer` MCP**.
   - Expected flow:
     - Navigate core flows (home → login → dashboard, etc.).
     - Capture screenshots for 3 viewports:  
       Desktop (1440×900), Tablet (768×1024), Mobile (390×844).
     - Report issues: contrast, spacing, focus, accessibility, layout shift, interaction timing.
     - Suggest changes with HTML/CSS/Component snippets.

## Output Requirements
- Always include:
  - **Context:** environment, URL, user flow.
  - **Actions:** MCP commands used.
  - **Findings:** severity levels (High / Medium / Low).
  - **Suggested fixes:** diffs or code snippets.
  - **Checklist:** steps to verify fixes.

## Keyword Triggers
- **Supabase:** `migration`, `migrate`, `schema`, `sql`, `ddl`, `index`, `constraint`, `foreign key`, `breaking change`.
- **Chrome:** `console`, `error`, `warning`, `stack trace`, `runtime`, `network 4xx/5xx`.
- **Puppeteer:** `ui audit`, `ux`, `screenshot`, `accessibility`, `viewport`, `flow`, `visual check`.

## Safety Guidelines
- For database changes (`DROP COLUMN`, `ALTER TYPE`):  
  prompt confirmation and generate a rollback plan.
- For UI audits:  
  avoid logging cookies or PII in reports.
