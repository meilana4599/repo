import type { MMKV } from 'react-native-mmkv'

import { parseCacheValue, stringifyCacheValue } from './cache-json'
import type { SyncCache } from './sync-cache'

export class MmkvCache<T> implements SyncCache<T> {
  constructor(
    private readonly storage: MMKV,
    private readonly storageKey: string,
  ) {}

  clear() {
    try {
      this.storage.remove(this.storageKey)
    } catch {
      // Web SSR: storage is unavailable on the server; ignore.
    }
  }

  get() {
    try {
      const cached = this.storage.getString(this.storageKey)
      return cached ? parseCacheValue<T>(this.storageKey, cached) : undefined
    } catch {
      // Web SSR: storage is unavailable on the server; fall back to defaults.
      return undefined
    }
  }

  set(value: T) {
    try {
      this.storage.set(this.storageKey, stringifyCacheValue(value))
    } catch {
      // Web SSR: storage is unavailable on the server; ignore.
    }
  }
}

export interface CreateMmkvCacheConfig {
  storage: MMKV
  storageKey: string
}

export function createMmkvCache<T>({ storage, storageKey }: CreateMmkvCacheConfig) {
  return new MmkvCache<T>(storage, storageKey)
}
