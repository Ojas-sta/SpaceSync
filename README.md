# SpaceSync

Next.js 14 STEM lab inventory and check-out station combining multimodal Gemini/OpenRouter vision component identification, SSE real-time stock tracking, Supabase persistence, and ISO/IEC 7810 ID-1 badge printing.

*(No license file committed yet — add `LICENSE` before adding a license badge.)*

Live demo: [space-sync-weld.vercel.app](https://space-sync-weld.vercel.app)

## Verified Benchmarks

| Metric | Value | Source / Verification |
| :--- | :--- | :--- |
| Stack | Next.js `14` (App Router), React `18`, TypeScript `5`, Supabase PostgreSQL | `package.json` & `README.md` |
| ID card print precision | `85.60mm × 53.98mm` ISO/IEC 7810 ID-1 Code 128 + QR | `/print-barcode` |
| Real-time sync & AI vision | Server-Sent Events (SSE) + `/api/recognize-component` (OpenRouter / Gemini) | `/inventory` & API route |

## Demo

![SpaceSync Kiosk Flow](/docs/demo.gif)

## Architecture & Trade-offs

- **Multimodal component checkout:** Captures live hardware snapshots and routes them through `/api/recognize-component` to identify part numbers, pinouts, voltage limits, and safety notes.
- **Hybrid persistence:** Backs inventory state with Supabase PostgreSQL while keeping a local demo fallback store so kiosk flows still run when cloud DB credentials are absent.
- **Dual check-in path:** Pairs live camera recognition with Code 128 / QR barcode fallback and a shared kiosk admin PIN gate for fast lab turnover.
- **Trade-off:** Demo-mode kiosk PIN (`8888`) and local fallback simplify makerspace deployment, so production multi-school deployments must replace shared PIN auth with proper RBAC.

## Quickstart

```bash
git clone https://github.com/Ojas-sta/SpaceSync.git
cd SpaceSync
npm install
cp .env.local.example .env.local
npm run dev
# Open http://localhost:3000
```

Production deploy:

```bash
npx vercel --prod
```
