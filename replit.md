# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Browser Automation**: Playwright (Chromium headless)
- **AI**: Anthropic Claude (Replit AI Integration) - for captcha solving

## Artifacts

### Bot Pendaftaran Pangan Bersubsidi (`artifacts/bot-pangan`)
- Preview path: `/`
- React + Vite frontend
- Website bot for auto-registering subsidized food (pangan bersubsidi)
- Supports Dharma Jaya and Pasar Jaya registration sites
- Features:
  - Scheduling registration down to the second
  - AI-powered captcha solving using Claude vision
  - Auto-fill form fields with Playwright
  - Auto-check disclaimer checkbox (Pasar Jaya)
  - Real-time task monitoring with live logs

### API Server (`artifacts/api-server`)
- Preview path: `/api`
- Express 5 backend
- Bot execution logic using Playwright
- Task management with in-memory store (tasks persist only during runtime)
- Routes:
  - POST /api/bot/schedule - Schedule a new bot task
  - GET /api/bot/tasks - List all tasks
  - GET /api/bot/tasks/:id - Get task details
  - GET /api/bot/tasks/:id/logs - Get task execution logs
  - POST /api/bot/tasks/:id/cancel - Cancel a task
  - DELETE /api/bot/tasks/:id - Delete a task

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Notes

- Tasks are stored in-memory; they reset when server restarts
- Playwright Chromium is installed at `.cache/ms-playwright/`
- AI integration uses `AI_INTEGRATIONS_ANTHROPIC_BASE_URL` and `AI_INTEGRATIONS_ANTHROPIC_API_KEY` env vars
- Bot uses CSS selectors to find form fields; may need updates if target websites change their HTML structure

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
