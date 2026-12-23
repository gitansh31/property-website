# Devendra Pujari & Associates

## Local preview

From this folder run `python3 server.py` (Python 3.10 or newer). Visit http://127.0.0.1:8765/ and stop the server with Control-C. No package installation or build step is required. The live preview needs the server for form submissions.

The default local inbox is `private/enquiries.jsonl`. Each saved line contains one enquiry and its UTC timestamp. It is outside the served folder and excluded from Git. Use dummy details during review, keep the file private and remove entries when no longer needed. Local mode sends no emails. Phone and WhatsApp buttons open real contact destinations.

## Publishing layout

The homepage is `index.html` at the repository root. Preserve the `public/` subdirectory beside it. For a static build, copy just those two entries into a clean publish directory. Publishing only `public/` omits the homepage. Never serve the whole local working directory. Static hosting shows the enquiry form with submission disabled and an email link until a form backend is connected. The Python preview enables the local form.

## Before launch

- Review the copy, contact numbers, address spelling, brokerage process and experience with Devendra. Confirm office pin and registration status before adding directions, RERA details or certificate links. No tracking is installed.
- Keep the domain and hosting recovery information with the family. Confirm an inbox owner and backup, check it daily and agree on retention.
- The included Python HTTP server is for local preview. For deployment, serve the static files and use a production service for the POST handler or port it to a hosted function. A static upload alone cannot process enquiries. Apply rate limits at the public edge, enforce HTTPS and use a single canonical hostname. Keep the private folder, credentials, planning notes and source documents outside the public root.
- For an authorised SMTP test, configure the server environment with DELIVERY=smtp, SMTP_HOST, SMTP_PORT (implicit TLS, default 465), SMTP_USER, SMTP_PASSWORD, SMTP_FROM and ENQUIRY_TO. Use a secret manager for credentials. SMTP mode sends directly and skips the local inbox. Test receipt in the approved inbox and retry handling before publication.
- Set SITE_URL to the final HTTPS origin for public metadata, sitemap and robots routes. Without this setting the preview discourages indexing. Ensure the production handler serves equivalent metadata and removes the local preview note. Verify the social preview, official records and links on actual phones. Retain the previous deployment for rollback.

## Maintenance

Edit index.html for copy, structured data and contact links, public/style.css for layout and public/main.js for interactions. Replace generated illustrations with approved photographs in public/assets using matching WebP (full and small) and JPEG variants. Update share.jpg and the illustration notice as needed. See ARTWORK.md for the generation prompts. Font license files accompany the locally hosted fonts.

## Newspaper and recognition gallery

The hero uses an AI-retouched portrait from the supplied Hindi Impact Feature. The original newspaper crop is devendra.webp for comparison. The family clarified that Devendra began working in real estate part time in 2005 and moved to full-time work in 2012. The 20+ years of experience include the part-time years. Project and homebuyer counts come from the clipping. Confirm the likeness and permission to share the clipping, family details and signatures before publication. The registration dates are from the certificate. Verify current standing independently before making a live status claim. The NAR-India record is historical.

To refresh the images with Node and Sharp 0.35 installed, use tools/photos.cjs with the original named JPGs in private/source, then tools/retouch.cjs with the two private/retouched PNGs. Keep the supplied clipping unchanged as public/assets/records/impact-feature.jpg. These scripts are only for preparing images. The website has no Node dependency.

## English and Hindi

Use the globe in the header to switch languages. Direct links can end in /?lang=hi or /?lang=en. An explicit choice overrides the saved language for that browser. English is the default. Language switching requires JavaScript. The clipping and certificates retain their original lettering.

When editing index.html or form messages, update the matching English keys and Hindi translations in public/hindi.js. Keep option values stable for the enquiry endpoint. The two Devanagari typefaces are hosted locally.
