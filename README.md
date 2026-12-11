# Portfolio foundation — Phase 2

Requires Node.js 22+ and Python 3 for local serving. No npm dependencies.

```sh
npm ci
npm test
npm run build
npm run dev
```
Open http://127.0.0.1:8765. Stop any existing server on that port first.

Production-shaped build (replace example origin with your actual domain):

```sh
SITE_URL=https://example.com npm run build
SITE_URL=https://username.github.io BASE_PATH=/portfolio npm run build
```
Serve the second build under `/portfolio/`, not at the server root. Deploy only `dist/`. No deployment workflow or Sanity connection is configured yet.

`baseline/` preserves the original public files; `src/content/` contains trusted local HTML fixtures, not CMS-ready structured documents. `src/templates/` contains shared shell, header and footer. Do not pass untrusted CMS HTML to the template assembler. Future Sanity rendering must escape values and explicitly serialize supported Portable Text blocks.

## Changes and verification
- 11 routes generated; 10 indexed routes in sitemap; 404 excluded.
- Main markup preserved exactly apart from configured URL prefixes.
- CSS unchanged. JavaScript retains navigation and filtering; runtime SEO mutation removed in favor of build-time metadata.
- 404 now shares mobile navigation and script, fixing a missing toggle in original.
- Node tests pass for root and subpath links, main content parity, sitemap count and invalid configuration.
- Browser automation attempted but Chromium blocked navigation (ERR_BLOCKED_BY_ADMINISTRATOR); visual and interactive parity remain unverified. External fonts, fragment links and accessibility require further checks.
- No Nunjucks: registry unavailable in execution environment. Minimal trusted template assembly is provisional.
- No changes to original archive or production deployment.

## Next gate
Review local desktop/mobile appearance and Notes filters, then approve Phase 3 (Sanity schemas, structured migration and safe rendering). Confirm domain and employment dates before production publishing.

## Phase 3A: Sanity featured-work pilot

The default build remains local. Only the homepage featured-work section is CMS-enabled; case detail pages and Work listings remain local. New slugs are rejected until corresponding detail pages exist. Existing evidence labels are preserved, not independently verified.

1. Create a Sanity project and production dataset in Sanity Manage. In `studio/`, run `npm install` (commit the generated lockfile after verifying dependencies). Set `SANITY_STUDIO_PROJECT_ID` and `SANITY_STUDIO_DATASET` in `studio/.env.local` for Studio. Export the same variables in your shell for CLI commands.
2. From `studio/`, run `npx sanity login`, then `npx sanity dataset import seed.ndjson production` on a new dataset. Do not use replace flags on an existing dataset. Run `npm run dev` and inspect Homepage and Case study preview documents.
3. From the repository root, run `CONTENT_SOURCE=sanity SANITY_PROJECT_ID=YOUR_ID SANITY_DATASET=production npm run build`. For a private dataset supply `SANITY_READ_TOKEN` via a secure environment variable (read-only token). Root build does not load .env automatically. Never use a Studio-prefixed variable for secrets.
4. Run `npm run dev` from the root and compare the homepage. Edit and publish a preview in Studio, rebuild, and confirm the change. Drafts are excluded. A failed CMS fetch or validation stops the build.

Studio dependencies and live API access have not been verified in this environment. Webhooks, Studio deployment, full case study migration and evidence validation are later milestones. The seed file is an initial migration, not a synchronization mechanism.
