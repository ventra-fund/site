// Partner passwords, hashed in place of Better Auth's default scrypt. Scrypt is slow on purpose:
// about 37 ms of CPU per hash on an M4, several times the 10 ms a request gets on Workers Free
// (which the site stays on), so every sign-in would risk Error 1102. PBKDF2 runs
// natively through WebCrypto at a cost we choose, and a pepper makes up for the lower cost: the
// password is first HMAC'd with a key derived from BETTER_AUTH_SECRET, so a copy of the AUTH_DB
// rows alone can't be cracked offline without the Worker's secret as well.
//
// Stored as `pbkdf2-sha256$<iterations>$<salt>$<hash>` (base64url), so the cost can be raised later
// (on Workers Paid, say) without breaking existing hashes: verify reads the count from the hash.
//
// Rotating BETTER_AUTH_SECRET invalidates every password (as it already does every authenticator
// secret, which Better Auth encrypts with it).

const SCHEME = 'pbkdf2-sha256';
// About 4 ms on an M4. Workers caps PBKDF2 at 100,000; keep well under the 10 ms budget.
const ITERATIONS = 50_000;
const SALT_BYTES = 16;
const HASH_BITS = 256;
const PEPPER_LABEL = 'ventra-fund/partner-password-pepper/v1';

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

const hmacKey = (raw: BufferSource) => crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

/** Better Auth's `emailAndPassword.password` option, peppered with a key derived from `secret`. */
export function createPasswordHasher(secret: string) {
  // The pepper is its own key (HMAC of a fixed label under the auth secret), so the secret itself
  // is never used for two different jobs. Derived once per isolate.
  let pepper: Promise<CryptoKey> | undefined;
  const getPepper = () =>
    (pepper ??= hmacKey(encoder.encode(secret))
      .then((key) => crypto.subtle.sign('HMAC', key, encoder.encode(PEPPER_LABEL)))
      .then(hmacKey));

  async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<Uint8Array> {
    // NFKC, like Better Auth's own hasher, so the same password typed on different keyboards matches.
    const peppered = await crypto.subtle.sign('HMAC', await getPepper(), encoder.encode(password.normalize('NFKC')));
    const material = await crypto.subtle.importKey('raw', peppered, 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, material, HASH_BITS);
    return new Uint8Array(bits);
  }

  return {
    async hash(password: string): Promise<string> {
      const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
      const hash = await derive(password, salt, ITERATIONS);
      return [SCHEME, ITERATIONS, toBase64Url(salt), toBase64Url(hash)].join('$');
    },

    async verify({ hash, password }: { hash: string; password: string }): Promise<boolean> {
      const [scheme, count, salt, expected] = hash.split('$');
      const iterations = Number(count);
      if (scheme !== SCHEME || !Number.isInteger(iterations) || iterations < 1 || !salt || !expected) {
        console.error('[auth] unrecognized password hash format');
        return false;
      }
      return timingSafeEqual(await derive(password, fromBase64Url(salt), iterations), fromBase64Url(expected));
    },
  };
}
