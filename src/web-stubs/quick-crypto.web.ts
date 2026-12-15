// Web-only stub for `react-native-quick-crypto`.
//
// The real package is a native JSI module: importing it (and calling its
// `install()`, which the Solana template's dependency tree does at startup)
// pulls in a chain of native-only modules that crashes web hydration
// (TurboModuleRegistry / NativeModules are not available on web).
// The scan flow is read-only and uses fetch + pure-JS base58, so it never needs
// native crypto; on web the browser's WebCrypto API is already present.
// Used ONLY when Metro resolves for platform === 'web' (see metro.config.js);
// the native Android build is untouched and keeps the real module.
export const install = () => {}

function unavailable(name: string): never {
  throw new Error(`react-native-quick-crypto.${name} is not available on web`)
}

export const subtle = globalThis.crypto?.subtle
export const isCryptoKeyPair = () => false
export const constants = {}
export const Buffer = globalThis.Buffer
export const getCurves = (): string[] => []

export function randomBytes(size: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(size)
  globalThis.crypto.getRandomValues(bytes)
  return bytes
}

export function randomFillSync(buffer: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer> {
  globalThis.crypto.getRandomValues(buffer)
  return buffer
}

export function randomUUID(): string {
  return globalThis.crypto.randomUUID()
}

export function createHash(): never {
  return unavailable('createHash')
}
export function createHmac(): never {
  return unavailable('createHmac')
}
export function createCipheriv(): never {
  return unavailable('createCipheriv')
}
export function createDecipheriv(): never {
  return unavailable('createDecipheriv')
}
export function createSign(): never {
  return unavailable('createSign')
}
export function createVerify(): never {
  return unavailable('createVerify')
}
export function createDiffieHellman(): never {
  return unavailable('createDiffieHellman')
}
export function createECDH(): never {
  return unavailable('createECDH')
}
export function generateKeyPairSync(): never {
  return unavailable('generateKeyPairSync')
}
export function generateKeySync(): never {
  return unavailable('generateKeySync')
}
export function pbkdf2Sync(): never {
  return unavailable('pbkdf2Sync')
}
export function scryptSync(): never {
  return unavailable('scryptSync')
}
export function hkdfSync(): never {
  return unavailable('hkdfSync')
}
export function argon2Sync(): never {
  return unavailable('argon2Sync')
}
export function createBlake3(): never {
  return unavailable('createBlake3')
}
export function blake3(): never {
  return unavailable('blake3')
}
export function generatePrimeSync(): never {
  return unavailable('generatePrimeSync')
}
export function getHashes(): string[] {
  return []
}

export class Certificate {
  constructor() {
    throw new Error('Certificate is not available on web')
  }
}
export class X509Certificate {
  constructor() {
    throw new Error('X509Certificate is not available on web')
  }
}

const QuickCrypto = {
  install,
  subtle,
  getRandomValues: (buffer: Uint8Array<ArrayBuffer>) => globalThis.crypto.getRandomValues(buffer),
  randomUUID: () => globalThis.crypto.randomUUID(),
}

export default QuickCrypto
