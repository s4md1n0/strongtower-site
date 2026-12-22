# Strongtower Consulting website

Astro builds the homepage and Labs as static pages. Both share the site layout, navigation, footer, and surface styles. The Atlas API runs as a standalone Vercel Function.

## Preview locally

```bash
npm ci
npm run dev
```

Use Node.js 26 and open http://localhost:4321. To exercise the Labs API locally, run the site through Vercel dev with the preview workflow environment variables.

## Before launch: edit these

- `src/scripts/contact.js` → `CONFIG.contactEmail` and `CONFIG.sfOrgId` (Salesforce Org ID for Web-to-Lead; see below).
- `src/pages/index.astro` → copy for services, "Typical projects", and About.
- `src/layouts/SiteLayout.astro` → `og:url` if the domain changes.

## Contact form → Salesforce leads

1. In Salesforce: Setup → search "Web-to-Lead" → enable it.
2. Setup → Company Information → copy the **Salesforce.com Organization ID**.
3. Paste it into `CONFIG.sfOrgId` in `src/scripts/contact.js`.
4. Submit a test message; a Lead should appear with Lead Source = Web.

Until the Org ID is set, the form opens the visitor's email app addressed to `CONFIG.contactEmail`.

## Deploy to Vercel

1. Import [s4md1n0/strongtower-site](https://github.com/s4md1n0/strongtower-site) into a Vercel Pro team. Use the repository root, the **Other** framework preset, and `main` as the production branch.
2. Vercel runs Astro using `vercel.json`, publishes `dist/`, and builds the Atlas API from `api/atlas.mjs`. The **Other** preset keeps the standalone function and Astro output in the same deployment. Once Git is connected, pushes to other branches create previews.
3. Open the Vercel deployment URL and check navigation, mobile layout, and contact form validation. If you send a test inquiry, confirm receipt in Salesforce before switching domains.

### Switch the custom domain

1. Save the current GoDaddy website DNS records so they can be restored if needed. Keep GitHub Pages enabled during the cutover.
2. Add `strongtowersec.com` and `www.strongtowersec.com` to the Vercel project. Set `www` to redirect to `strongtowersec.com`.
3. In GoDaddy, replace the GitHub Pages `@` A records and the `www` CNAME with the values Vercel shows for the project. Preserve the Google Workspace MX, verification, SPF, DKIM, and DMARC records, plus `_domainconnect`.
4. Verify HTTPS on both hostnames, the `www` redirect, and Google MX resolution. If the site cutover fails, restore the saved website records. Once the Vercel site is stable, retire the GitHub Pages deployment.

## StrongTower Labs

Atlas Industries is a fictional manufacturer. The overview at `/labs` links to workflows by department.

- **Sales** at `/labs#quote-to-order` runs in the browser with sample data. Discounts above 10% require manager approval. Recording customer acceptance creates a simulated ERP order from the Salesforce quote.
- **Customer Support** at `/labs#customer-support` shows the webhook and workflow outcome as the visitor checks sample orders and reviews a draft. After confirmation, the latest case appears in the simulated Salesforce Service Console. The case exists in that demo session. The workflow uses no Salesforce credentials, and n8n is configured to skip execution history for the workflow.

1. Export the importable n8n workflow with `node n8n/export-atlas.mjs > atlas-workflow.json`. Import it into n8n.
2. Attach a Header Auth credential to the webhook node. Use `X-Atlas-Token` as the header name and a randomly generated secret as the value. Publish the workflow and copy its production webhook URL.
3. In the StrongTower Vercel project, set `ATLAS_N8N_URL` to that webhook URL and `ATLAS_N8N_TOKEN` to the Header Auth secret. Scope these variables to the preview branch during testing. Redeploy that branch after setting them.
4. Track either sample order, select **Report a shortage**, and give a sample count when Atlas asks. Review the subject and quantities in the draft, then open the simulated case and check that its status is **New**. For a typed example, try `AT-1042` and report that only eight units arrived.

Open `/labs?sample=1#customer-support` on localhost or a Vercel preview to try the support flow with the bundled workflow.

For AI-assisted interpretation, set `ATLAS_AI_MODEL` to an AI Gateway model ID. The function uses `AI_GATEWAY_API_KEY` or Vercel's OIDC token when configured. Sample prompts and common phrasing also work through the n8n rules. AI output can suggest an intent or extract an order ID and count. The workflow looks up the actual sample data and requires a separate confirmation to open a case.
