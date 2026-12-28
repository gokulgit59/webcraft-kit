// What went wrong, in words a person can act on.
import { createRequire } from 'node:module';

const firstLine = e => String(e?.message ?? e).split('\n')[0];

// The address as given, or the reason it cannot be opened.
export function addressError(url) {
  if (URL.canParse(url) && ['http:', 'https:'].includes(new URL(url).protocol)) return null;
  // "localhost:3000" parses as a URL with the scheme "localhost".
  if (/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(url)) return `Write the address in full: http://${url}`;
  if (/^[\w-]+(\.[\w-]+)+(:\d+)?(\/|$)/.test(url)) return `Write the address in full: https://${url}`;
  if (!URL.canParse(url)) return `Not a URL: ${url}. Write it in full, for example http://localhost:3000`;
  return 'Only http and https URLs are allowed.';
}

export function loadError(e, url) {
  const why = firstLine(e);
  const { host } = new URL(url);
  const known = [
    [/ERR_NAME_NOT_RESOLVED/, `No server was found for ${host}. Check the spelling of the address.`],
    [/ERR_CONNECTION_REFUSED/, `Nothing is answering at ${host}. Is the server running, and is the port right?`],
    [/ERR_UNSAFE_PORT/, `Chromium does not open this port (${host}). Serve the page on another one.`],
    [/ERR_CERT_/, `The certificate of ${host} was not accepted.`],
    [/ERR_SSL_/, `No secure connection to ${host}. A local server usually needs http, not https.`],
    [/ERR_UNSAFE_REDIRECT/, 'The page redirects to an address that may not be opened.'],
    [/Download is starting/, 'The address is a file to download, not a page.'],
    [/page\.goto: Timeout/, `The page at ${host} did not finish loading within 30 seconds.`],
  ].find(([pattern]) => pattern.test(why));
  return `Audit failed: ${known ? `${known[1]} (${why.match(/net::\w+|Timeout \d+ms|Download is starting/)?.[0] ?? why})` : why}`;
}

export function browserError(e) {
  const own = process.env.WEBCRAFT_CHROMIUM;
  if (own) return `Could not start the browser named in WEBCRAFT_CHROMIUM (${own}). Correct the path or unset it. ${firstLine(e)}`;
  const { version } = createRequire(import.meta.url)('playwright/package.json');
  const missingLibraries = /missing dependencies|shared libraries/i.test(String(e?.message));
  return `Could not start Chromium. Run: npx playwright@${version} install ${missingLibraries ? '--with-deps ' : ''}chromium. On Linux add --with-deps if it still does not start. ${firstLine(e)}`;
}
