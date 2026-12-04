const issuer = 'https://long-violet-d658.cloudflareaccess.com';
const audience = '0ae8779563c22825084ae305707704dada34ca648795942bf8bf191c88240546';
const admins = new Set(['info@voxlaci.com', 'voxlaci@gmail.com', 'voxlaci2016@gmail.com']);
// Public keys observed at the issuer's HTTPS endpoint on 4 December 2026.
// Temporary fallback for Pages-to-Access fetch failures; never override a live JWKS.
const fallbackUntil = Date.parse('2026-12-11T00:00:00Z');
const fallbackModuli = new Map([
  ['f79af04352f00b8d70810a25b5f078d49b914b9b980d5af039158a558443b511', 'vgka0VwO7saEKNvrtIH6xk6P3IHTtQo2APhBGLLA9OJlSlHwLJm60AILtw2q8-A-uJuzvcyCFJiYd6krDF5gWRwwvJqdDrFK7gpe-8q-ZNZ4mIJ7SC57BXe-kmdpKeFxOxoMa9YMz2XcA4L-reQq740oQZkOFQFAZY4DxEPO_WpBp7KrMx5LKMA4xRZyPNpvZdpX0jdYPMWXZAfoubqvBLDjJA3MW9WYVCvu8jK3US8OjlXvdV78FrBm_WpwCr85b6oI7UPzw0vz9cM0mR67WM2O4Zk0a-8x59yubpJfRf3SIK8S7ySosbQlpRny03xmYIlH6MBduiPJUhpNJkQVjQ'],
  ['4b36461dbd1b3757b64b5f37fdb7b84a693e95a4555647f509bf089d13036cbc', '5mwXGTPlkKqrlhT0Dt7S1f0JufYGuYxBKuNOplcjujqkR5AGgBU6ulJktDYCeBMhiB4Bew2Wb2RSA9pnV-JsVVnrJ3xbLepO1kRIZSZ42HMkrwcJyGIqwyBrT2l-c-84XwybMVSeymJZQykO9aoGd5qzUAmtHAOHBqSoSDKipQKQWyVnEvOn83dO1e70xzYYwbW69dP7SFlfhH3WmTBbbpci_cPSkEqmiYeyDmad4L3WDKevB5iO5G4E4J1BrmLECFduvfDrku-MiJmntrN1q3w9DvuNN1GkKCZkrRS5Q-nqPjKUEpV3IFWbWQ0s5RhUXy7yH_6Z2JjZ59MjGHUKPw'],
]);

async function getModulus(kid, diagnostic, liveOnly) {
  try {
    const response = await fetch(issuer + '/cdn-cgi/access/certs', {
      redirect: 'manual',
      headers: { Accept: 'application/json', 'User-Agent': 'VoxLaci-Access-JWKS/1.0' },
    });
    if (response.ok) {
      const { keys } = await response.json();
      if (Array.isArray(keys)) {
        diagnostic('jwks-live');
        return keys.find(key => key.kid === kid && key.kty === 'RSA' && key.e === 'AQAB')?.n;
      }
    }
    diagnostic(`jwks-http-${response.status}`);
  } catch {
    diagnostic('jwks-fetch-error');
  }
  return !liveOnly && Date.now() < fallbackUntil ? fallbackModuli.get(kid) : undefined;
}
const bytes = value => Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const decode = value => JSON.parse(new TextDecoder().decode(bytes(value)));

export async function verifyVoicesAccess(request, diagnostic = () => {}) {
  const liveOnly = new URL(request.url).searchParams.get('jwks') === 'live';
  const assertion = request.headers.get('Cf-Access-Jwt-Assertion');
  const cookie = request.headers.get('Cookie')?.match(/(?:^|;\s*)CF_Authorization=([^;]+)/)?.[1];
  if (!assertion && !cookie) diagnostic('missing');
  for (const token of new Set([assertion, cookie].filter(Boolean))) {
    if (await verifyAccessToken(token, diagnostic, liveOnly)) return true;
  }
  return false;
}

async function verifyAccessToken(token, diagnostic, liveOnly) {
  let stage = 'format';
  const reject = () => { diagnostic(stage); return false; };
  try {
    if (!token || token.length > 16384 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) return reject();
    const [header, payload, signature] = token.split('.');
    const { alg, kid } = decode(header);
    const claims = decode(payload);
    const now = Math.floor(Date.now() / 1000);
    stage = 'claims';
    if (alg !== 'RS256' || typeof kid !== 'string' || claims.iss !== issuer ||
        !Array.isArray(claims.aud) || !claims.aud.includes(audience) ||
        !Number.isSafeInteger(claims.exp) || claims.exp <= now ||
        (claims.nbf !== undefined && (!Number.isSafeInteger(claims.nbf) || claims.nbf > now)) ||
        !admins.has(String(claims.email || '').trim().toLowerCase())) return reject();
    stage = 'keys';
    const n = await getModulus(kid, diagnostic, liveOnly);
    if (!n) return reject();
    const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    const key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n, e: 'AQAB' }, algorithm, false, ['verify']);
    stage = 'signature';
    return (await crypto.subtle.verify(algorithm, key, bytes(signature), new TextEncoder().encode(header + '.' + payload))) || reject();
  } catch {
    return reject();
  }
}
