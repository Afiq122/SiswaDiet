SiswaDiet is a rule-based meal planning app that helps university students in Malaysia find affordable meals based on their daily budget, dietary preferences, food allergies, and nutrition goals.

## Website configuration

Use Node.js 22 or newer. Copy .env.example to .env and fill in the nine public Firebase and Worker settings. Run npm run build and serve _site/ locally. Capacitor builds read the same settings.

For GitHub Pages, set the Actions secret SISWADIET_PUBLIC_ENV to the multiline contents of the public settings file. Pages publishes only the files in _site/. Missing or malformed settings stop publication.

These values are visible in the built app. Keep Gemini keys, Cloudflare API tokens, service account credentials and private Web Push keys exclusively on the server. Never commit .env or paste private credentials into the public settings.
