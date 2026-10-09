# Strongtower Consulting website

Static site (HTML, CSS, vanilla JS). No build step, no dependencies.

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

## Deploy (GitHub Pages, free)

1. Create a GitHub repo and push this folder. The file `CNAME` (contains `strongtowersec.com`) must be in the repo root.
2. Repo → Settings → Pages → Source: deploy from the `main` branch, `/` root. Set the custom domain to `strongtowersec.com` and tick "Enforce HTTPS" once it becomes available.
3. Change DNS at GoDaddy (below). HTTPS certificate is issued automatically after DNS propagates (can take up to an hour).

Free GitHub Pages needs a public repo. The site is static marketing content, so that is fine; just never commit secrets.

## DNS at GoDaddy: do not break email

Email for this domain runs on Google (MX = `aspmx.l.google.com`). Leave all of these alone:
**MX** (all five Google records), **TXT** records (SPF `v=spf1 ...`, `google-site-verification`, DMARC at `_dmarc`), and **`google._domainkey`** (DKIM).

Change only the website records:

| Type | Name | Value |
|---|---|---|
| A | `@` | delete the two GoDaddy parking IPs (`13.248.243.5`, `76.223.105.230`) and add `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` |
| CNAME | `www` | change from `strongtowersec.com` to `<your-github-username>.github.io` |

Leave the `_domainconnect` CNAME alone. After the change, `dig +short A strongtowersec.com` should list the four GitHub IPs, and `dig +short MX strongtowersec.com` should still list the five Google servers.

Updating the site later: edit, `git commit`, `git push`. It redeploys in about a minute.
