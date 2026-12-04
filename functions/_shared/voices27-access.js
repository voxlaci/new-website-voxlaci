const issuer = 'https://long-violet-d658.cloudflareaccess.com';
const audience = '0ae8779563c22825084ae305707704dada34ca648795942bf8bf191c88240546';
const admins = new Set(['info@voxlaci.com', 'voxlaci@gmail.com', 'voxlaci2016@gmail.com']);
const bytes = value => Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const decode = value => JSON.parse(new TextDecoder().decode(bytes(value)));

export async function verifyVoicesAccess(request) {
  const assertion = request.headers.get('Cf-Access-Jwt-Assertion');
  const cookie = request.headers.get('Cookie')?.match(/(?:^|;\s*)CF_Authorization=([^;]+)/)?.[1];
  for (const token of new Set([assertion, cookie].filter(Boolean))) {
    if (await verifyAccessToken(token)) return true;
  }
  return false;
}

async function verifyAccessToken(token) {
  try {
    if (!token || token.length > 16384 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) return false;
    const [header, payload, signature] = token.split('.');
    const { alg, kid } = decode(header);
    const claims = decode(payload);
    const now = Math.floor(Date.now() / 1000);
    if (alg !== 'RS256' || typeof kid !== 'string' || claims.iss !== issuer ||
        !Array.isArray(claims.aud) || !claims.aud.includes(audience) ||
        !Number.isSafeInteger(claims.exp) || claims.exp <= now ||
        (claims.nbf !== undefined && (!Number.isSafeInteger(claims.nbf) || claims.nbf > now)) ||
        !admins.has(String(claims.email || '').trim().toLowerCase())) return false;
    const response = await fetch(issuer + '/cdn-cgi/access/certs', { redirect: 'error' });
    if (!response.ok) return false;
    const jwk = (await response.json()).keys.find(key => key.kid === kid && key.kty === 'RSA');
    if (!jwk) return false;
    const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    const key = await crypto.subtle.importKey('jwk', jwk, algorithm, false, ['verify']);
    return await crypto.subtle.verify(algorithm, key, bytes(signature), new TextEncoder().encode(header + '.' + payload));
  } catch {
    return false;
  }
}
