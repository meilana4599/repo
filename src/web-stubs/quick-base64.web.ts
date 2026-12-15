// Web-only stub for `react-native-quick-base64`.
//
// The real package is a native TurboModule (`TurboModuleRegistry.getEnforcing('QuickBase64')`
// at import time) and has no web implementation, so it crashes the web bundle during
// hydration. On web we implement the same API with atob/btoa. Used ONLY when Metro
// resolves for platform === 'web' (see metro.config.js); the native Android build is
// untouched and keeps using the real TurboModule.
function getLens(b64: string): [number, number] {
  const len = b64.length
  if (len % 4 > 0) {
    throw new Error('Invalid string. Length must be a multiple of 4')
  }
  let validLen = b64.indexOf('=')
  if (validLen === -1) validLen = len
  const placeHoldersLen = validLen === len ? 0 : 4 - (validLen % 4)
  return [validLen, placeHoldersLen]
}

export function byteLength(b64: string): number {
  const [validLen, placeHoldersLen] = getLens(b64)
  return ((validLen + placeHoldersLen) * 3) / 4 - placeHoldersLen
}

export function toByteArray(b64: string, _removeLinebreaks = false): Uint8Array {
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i)
  }
  return bytes
}

export function fromByteArray(uint8: Uint8Array, urlSafe = false): string {
  let bin = ''
  uint8.forEach((b) => {
    bin += String.fromCharCode(b)
  })
  let out = btoa(bin)
  if (urlSafe) {
    out = out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  }
  return out
}

export const trimBase64Padding = (str: string): string => str.replace(/[.=]{1,2}$/, '')
