const ENCODER = new TextEncoder();

/**
 * Derives a CryptoKey for HMAC-SHA256 from the secret string.
 */
async function getCryptoKey(secret) {
  const keyData = ENCODER.encode(secret);
  return crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

/**
 * Computes an HMAC-SHA256 signature for the given value.
 */
export async function signValue(value, secret) {
  const key = await getCryptoKey(secret);
  const data = ENCODER.encode(value);
  const signatureBuffer = await crypto.subtle.sign('HMAC', key, data);
  const signatureArray = Array.from(new Uint8Array(signatureBuffer));
  return signatureArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Verifies an HMAC-SHA256 signature for the given value.
 */
export async function verifyValue(value, signature, secret) {
  try {
    const key = await getCryptoKey(secret);
    const data = ENCODER.encode(value);
    
    // Convert hex signature back to Uint8Array
    const sigArray = new Uint8Array(
      signature.match(/.{1,2}/g).map(byte => parseInt(byte, 16))
    );
    
    return await crypto.subtle.verify('HMAC', key, sigArray, data);
  } catch {
    return false;
  }
}

/**
 * Sets a secure cookie with strict properties.
 */
export function setCookie(name, value, maxAgeSeconds) {
  const safeName = encodeURIComponent(name);
  const safeValue = encodeURIComponent(value);
  let cookieString = `${safeName}=${safeValue}; Path=/; SameSite=Strict; Secure`;
  if (typeof maxAgeSeconds === 'number') {
    cookieString += `; Max-Age=${maxAgeSeconds}`;
  }
  document.cookie = cookieString;
}

/**
 * Gets a secure cookie value by name.
 */
export function getCookie(name) {
  const safeName = encodeURIComponent(name);
  const cookies = document.cookie.split(';');
  for (let cookie of cookies) {
    const [cookieName, cookieValue] = cookie.trim().split('=');
    if (cookieName === safeName) {
      try {
        return decodeURIComponent(cookieValue);
      } catch {
        return null;
      }
    }
  }
  return null;
}

/**
 * Deletes a cookie by setting its max-age to 0.
 */
export function removeCookie(name) {
  const safeName = encodeURIComponent(name);
  document.cookie = `${safeName}=; Path=/; SameSite=Strict; Secure; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

/**
 * Sets a cryptographically signed cookie to prevent client-side tampering.
 */
export async function setSignedCookie(name, data, secret, maxAgeSeconds) {
  try {
    const stringifiedData = JSON.stringify(data);
    const signature = await signValue(stringifiedData, secret);
    const payload = `${stringifiedData}.${signature}`;
    setCookie(name, payload, maxAgeSeconds);
  } catch (err) {
    console.error('Failed to set signed cookie:', err);
  }
}

/**
 * Retrieves and validates a cryptographically signed cookie.
 * Returns null if the signature is invalid or the cookie does not exist.
 */
export async function getSignedCookie(name, secret) {
  try {
    const payload = getCookie(name);
    if (!payload) return null;
    
    const lastDotIndex = payload.lastIndexOf('.');
    if (lastDotIndex === -1) return null;
    
    const dataString = payload.substring(0, lastDotIndex);
    const signature = payload.substring(lastDotIndex + 1);
    
    const isValid = await verifyValue(dataString, signature, secret);
    if (!isValid) {
      console.warn(`Cookie signature verification failed for: ${name}`);
      return null;
    }
    
    return JSON.parse(dataString);
  } catch (err) {
    console.error('Failed to parse signed cookie:', err);
    return null;
  }
}

/**
 * Custom storage adapter for Supabase Client using secure cookies.
 */
export const supabaseCookieStorage = {
  getItem(key) {
    return getCookie(key);
  },
  setItem(key, value) {
    // Persist session for 30 days
    setCookie(key, value, 2592000);
  },
  removeItem(key) {
    removeCookie(key);
  }
};
