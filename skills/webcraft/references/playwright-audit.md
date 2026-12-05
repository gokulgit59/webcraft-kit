# Auditing a page with Playwright

Playwright is Apache-2.0 licensed (https://github.com/microsoft/playwright). Two ways to use it with this kit:

1. The `audit_page` MCP tool (see the README). It opens a URL at three widths and returns structured findings plus screenshot paths.
2. The playwright-cli skill, if installed, for ad-hoc interaction, tracing and video.

Manual recipe with Playwright directly:

```bash
npx playwright install chromium
npx playwright screenshot --viewport-size=375,812 --full-page http://localhost:3000 mobile.png
npx playwright screenshot --viewport-size=1440,900 --full-page http://localhost:3000 desktop.png
```

Always check: horizontal overflow at 375px, console errors, keyboard focus visibility, reduced-motion behaviour (`emulateMedia({ reducedMotion: 'reduce' })`), and contrast of the main text.
