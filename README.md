# Strongtower Consulting website

Static site (HTML, CSS, vanilla JS). No dependencies or compilation.

## Preview locally

```bash
python3 -m http.server 4173 --directory .
```

Then open http://localhost:4173.

## Before launch: edit these

- `script.js` → `CONFIG.contactEmail` (your real address on the domain) and `CONFIG.sfOrgId` (Salesforce Org ID for Web-to-Lead; see below).
- `index.html` → copy for services, "Typical projects", and About. Replace with real details and, when you have them, real case studies.
- `index.html` → `og:url` and the footer if the domain changes.

## Contact form → Salesforce leads

1. In Salesforce: Setup → search "Web-to-Lead" → enable it.
2. Setup → Company Information → copy the **Salesforce.com Organization ID**.
3. Paste it into `CONFIG.sfOrgId` in `script.js`.
4. Submit a test message; a Lead should appear with Lead Source = Web.

Until the Org ID is set, the form opens the visitor's email app addressed to `CONFIG.contactEmail`.

## Deploy to Vercel

1. Import [s4md1n0/strongtower-site](https://github.com/s4md1n0/strongtower-site) into a Vercel Pro team. Use the repository root, the **Other** framework preset, and `main` as the production branch.
2. Vercel reads the build settings from `vercel.json` and publishes the HTML, CSS, JavaScript, and SVG files in `dist/`. Once the Git integration is connected, pushes to other branches create previews.
3. Open the Vercel deployment URL and check navigation, mobile layout, and contact form validation. If you send a test inquiry, confirm receipt in Salesforce before switching domains.

### Switch the custom domain

1. Save the current GoDaddy website DNS records so they can be restored if needed. Keep GitHub Pages enabled during the cutover.
2. Add `strongtowersec.com` and `www.strongtowersec.com` to the Vercel project. Set `www` to redirect to `strongtowersec.com`.
3. In GoDaddy, replace the GitHub Pages `@` A records and the `www` CNAME with the values Vercel shows for the project. Preserve the Google Workspace MX, verification, SPF, DKIM, and DMARC records, plus `_domainconnect`.
4. Verify HTTPS on both hostnames, the `www` redirect, and Google MX resolution. If the site cutover fails, restore the saved website records. Once the Vercel site is stable, retire the GitHub Pages deployment.

## StrongTower Labs

Add the first demo at `/labs` and include its files in the static build. Use a Vercel Function at `/api/demo` to validate and rate-limit requests before calling the separately hosted n8n workflow. Store the webhook URL and authentication secret in Vercel server-side environment variables. Use fictional Atlas Industries data for public demos.
