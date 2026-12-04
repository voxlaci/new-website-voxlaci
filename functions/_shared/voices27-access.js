const issuer = 'https://long-violet-d658.cloudflareaccess.com';
const audience = '0ae8779563c22825084ae305707704dada34ca648795942bf8bf191c88240546';
const admins = new Set(['info@voxlaci.com', 'voxlaci@gmail.com', 'voxlaci2016@gmail.com']);

async function getModulus(kid, diagnostic) {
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
  return undefined;
}
const bytes = value => Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const decode = value => JSON.parse(new TextDecoder().decode(bytes(value)));

export async function verifyVoicesAccess(request, diagnostic = () => {}) {
  const assertion = request.headers.get('Cf-Access-Jwt-Assertion');
  const cookie = request.headers.get('Cookie')?.match(/(?:^|;\s*)CF_Authorization=([^;]+)/)?.[1];
  if (!assertion && !cookie) diagnostic('missing');
  for (const token of new Set([assertion, cookie].filter(Boolean))) {
    if (await verifyAccessToken(token, diagnostic)) return true;
  }
  return false;
}

async function verifyAccessToken(token, diagnostic) {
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
    const n = await getModulus(kid, diagnostic);
    if (!n) return reject();
    const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    const key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n, e: 'AQAB' }, algorithm, false, ['verify']);
    stage = 'signature';
    return (await crypto.subtle.verify(algorithm, key, bytes(signature), new TextEncoder().encode(header + '.' + payload))) || reject();
  } catch {
    return reject();
  }
}
