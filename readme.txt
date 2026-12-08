Jaimini Gruh Udyog Website Bridge
1. In WordPress Admin go to Plugins > Add New > Upload Plugin.
2. Zip the jaimini-website-bridge folder, upload it, and activate it.
3. Orders appear in Website Orders. Reviews appear in Customer Reviews as Pending until approved.
4. Set wordpressUrl in js/config.js to the WordPress site base URL. Best setup: host this frontend on the same WordPress domain.
Security: the public endpoints accept customer-submitted data and sanitize it. Add rate limiting / CAPTCHA before public production launch to reduce spam.
