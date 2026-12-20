# Property website handoff

This is the bilingual website for Devendra Pujari & Associates in Indore. Visitors should be able to understand the services, see evidence of experience and reach Devendra by phone, WhatsApp or a required enquiry form. Start with [AGENTS.md](AGENTS.md) for the working instructions.

## Product decisions

- Devendra started part time in 2005 and went full time in 2012. The 20+ years include the part-time period. Attribute the project and homebuyer counts to the Hindi newspaper feature.
- Cover Indore, Indore–Ujjain Road, Super Corridor and Bypass Road. Buying, Selling and Renting have service cards. Investment remains a form option.
- The desktop hero fills the first screen. Keep the bold name and navy background beside the unframed portrait. Architectural illustrations belong behind the translucent service cards. Let narrower screens and longer Hindi text grow naturally.
- The sticky header blends into the homepage at the top and becomes opaque on scroll. Keep branding left and navigation, language and the gold call button right. Preserve the mobile menu, scroll cue and restrained magnetic interactions.
- Gold calls the displayed number, green opens WhatsApp and the white Gmail-marked button jumps to the website form. The Gmail symbol on a mailto link opens the mail client. Keep the newspaper visible without requiring a click.
- The RERA link opens the supplied certificate A-IND-22-991. It lists 2 March 2022 through 1 March 2027. Recheck current status before publication or renewal claims. The NAR-India association certificate ran through March 2025. The IPRA recognition is from 2023.

## Code map

| File under public/ | Responsibility |
| --- | --- |
| index.html | Hero, services, areas, story and press, process, recognition, contact form and structured data |
| why-choose-us.html | Separate page with reasons and links back to homepage sections |
| style.css | Shared layout, typography, breakpoints and motion |
| navigation.js and magnet.js | Shared menu, scroll state, active links and contact interactions |
| hindi.js and language.js | Translation dictionary and DOM bindings. The URL language takes priority over local storage |
| main.js | Homepage gallery, mobile contact bar, enquiry submission and document viewer |
| assets/ | Local fonts, illustrations, brand marks and public document images in records/ |

## Enquiry delivery

The local Python server serves the site at the domain root. The form posts URL-encoded fields to `/enquiries`. Required fields are `name`, `phone` and `interest`. Optional fields are `email` and `message`. Leave the hidden `website` honeypot empty. The client converts Devanagari phone digits. Both layers validate the submission.

The browser requests JSON with `ok`, `message` and optional field-specific `errors`. Without JavaScript, a successful POST redirects to `/received`. Local delivery writes to ignored `private/enquiries.jsonl`. SMTP delivery uses environment variables and skips that file. See the README for settings.

## Hosting work still open

The goal is a free shareable link with working enquiries. Netlify with Netlify Forms was proposed. No Netlify integration or verified live deployment is recorded here. A static upload of `public/` alone leaves the current Python endpoint unavailable.

If that hosting path is selected, configure form detection and spam protection, adapt the current JSON-dependent submit handler, and preserve local testing. Recreate the server-generated canonical URL, social metadata, robots and sitemap behaviour as appropriate. Confirm who receives notifications, review publication of personal documents and signatures, then verify both dashboard receipt and email delivery with an authorized test. A success screen alone does not confirm email delivery.
