// Serves the fixture pages so you have something to audit: npm run example
import { serveFixtures } from '../test/serve.mjs';

const { base } = await serveFixtures(8123);
console.log(`Broken page: ${base}/broken.html\nClean page:  ${base}/good.html\nPress Ctrl+C to stop.`);
