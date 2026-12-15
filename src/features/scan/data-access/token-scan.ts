// Scan Before You Buy — token scan data layer.
//
// Data sources (all keyless, no API key is ever used or stored):
// - CoinGecko on-chain data via GeckoTerminal (api.geckoterminal.com), CoinGecko's
//   on-chain API: token price / FDV / market cap / volume, top pool, pool liquidity,
//   pool age, 24h buy/sell counts and recent trades.
// - Solana public RPC (api.mainnet-beta.solana.com, fallback solana-rpc.publicnode.com)
//   for on-chain security facts: mint authority, freeze authority and top holders.
//
// The CoinGecko V3 on-chain endpoints require a paid API key, so this app deliberately
// uses the keyless GeckoTerminal endpoints instead. See README "How CoinGecko API is used".

export type VerdictLevel = 'safe' | 'caution' | 'risky' | 'unknown'

export type CheckStatus = 'good' | 'warn' | 'bad' | 'unknown'

export interface ScanCheck {
  id: string
  label: string
  detail: string
  status: CheckStatus
  points: number
}

export interface RecentTrade {
  kind: 'buy' | 'sell'
  volumeUsd: number
  time: string
}

export interface TokenScanResult {
  address: string
  name: string
  symbol: string
  imageUrl: string | null
  priceUsd: number | null
  marketCapUsd: number | null
  fdvUsd: number | null
  volume24hUsd: number | null
  priceChange24hPct: number | null
  poolName: string | null
  poolAddress: string | null
  liquidityUsd: number | null
  poolAgeDays: number | null
  poolCreatedAt: string | null
  buys24h: number | null
  sells24h: number | null
  mintAuthority: string | null | undefined // null = renounced, undefined = unknown
  freezeAuthority: string | null | undefined // null = none, undefined = unknown
  top10SharePct: number | null
  recentTrades: RecentTrade[]
  checks: ScanCheck[]
  riskPoints: number
  verdict: VerdictLevel
  verdictReason: string
  scannedAt: string
}

// Well-known regulated stablecoins: mint/freeze authority is held by the issuer
// by design, so it is not scored as a rug-pull signal for these mints.
const STABLECOIN_ISSUERS: Record<string, string> = {
  '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXoW': 'PayPal (PYUSD)',
  EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: 'Circle (USDC)',
  Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB: 'Tether (USDT)',
}

const GECKO_TERMINAL_BASE = 'https://api.geckoterminal.com/api/v2'

const SOLANA_RPC_ENDPOINTS = [
  // Optional override, e.g. a personal RPC endpoint. Set EXPO_PUBLIC_SOLANA_RPC_URL
  // in .env — see .env.example. Never put an API key in the repo.
  typeof process !== 'undefined' ? process.env.EXPO_PUBLIC_SOLANA_RPC_URL : undefined,
  'https://api.mainnet-beta.solana.com',
  'https://solana-rpc.publicnode.com',
].filter((url): url is string => Boolean(url))

const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

export function isValidSolanaAddress(value: string): boolean {
  return BASE58_RE.test(value.trim())
}

function num(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }
  if (typeof value === 'string') {
    const parsed = Number.parseFloat(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

async function fetchJson(url: string, timeoutMs = 20000): Promise<unknown> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${url}`)
    }
    return (await res.json()) as unknown
  } finally {
    clearTimeout(timer)
  }
}

async function rpcCall(endpoint: string, method: string, params: unknown[]): Promise<unknown> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20000)
  try {
    const res = await fetch(endpoint, {
      body: JSON.stringify({ id: 1, jsonrpc: '2.0', method, params }),
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
      signal: controller.signal,
    })
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${endpoint}`)
    }
    const body = (await res.json()) as { error?: { message?: string }; result?: unknown }
    if (body.error) {
      throw new Error(body.error.message ?? 'RPC error')
    }
    return body.result
  } finally {
    clearTimeout(timer)
  }
}

async function rpcCallWithFallback(method: string, params: unknown[]): Promise<unknown> {
  let lastError: unknown = null
  for (const endpoint of SOLANA_RPC_ENDPOINTS) {
    try {
      return await rpcCall(endpoint, method, params)
    } catch (error) {
      lastError = error
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Solana RPC unavailable')
}

interface GeckoTokenAttributes {
  address: string
  name: string
  symbol: string
  decimals: number
  image_url?: string
  price_usd?: string
  fdv_usd?: string
  market_cap_usd?: string
  total_supply?: string
  volume_usd?: { h24?: string }
}

interface GeckoPoolAttributes {
  address: string
  name: string
  pool_created_at?: string
  reserve_in_usd?: string
  fdv_usd?: string
  market_cap_usd?: string
  base_token_price_usd?: string
  price_change_percentage?: { h24?: string }
  transactions?: { h24?: { buys?: number; sells?: number } }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null
}

export async function scanToken(addressInput: string): Promise<TokenScanResult> {
  const address = addressInput.trim()
  if (!isValidSolanaAddress(address)) {
    throw new Error(
      'That does not look like a Solana token address. Paste a base58 token mint address (32-44 characters).',
    )
  }

  const scannedAt = new Date().toISOString()

  // 1. CoinGecko (GeckoTerminal): token + top pool ---------------------------------
  const tokenJson = await fetchJson(`${GECKO_TERMINAL_BASE}/networks/solana/tokens/${address}`)
  const tokenData = asRecord(asRecord(tokenJson)?.data)
  if (!tokenData) {
    throw new Error('CoinGecko has no data for this token yet. It may be brand new or not listed on any pool.')
  }
  const tokenAttrs = asRecord(tokenData.attributes) as unknown as GeckoTokenAttributes | null
  if (!tokenAttrs) {
    throw new Error('CoinGecko returned an unexpected response for this token.')
  }
  const topPools = asRecord(tokenData.relationships)?.top_pools
  const topPoolList = Array.isArray(asRecord(topPools)?.data) ? (asRecord(topPools)?.data as { id?: string }[]) : []
  const topPoolId = topPoolList[0]?.id?.replace(/^solana_/, '')

  // The token's pools, sorted by liquidity (deepest first). The deepest pool is the
  // one that matters for trading; the oldest pool tells us how long the token has
  // actually been trading.
  let poolsList: GeckoPoolAttributes[] = []
  try {
    const poolsJson = await fetchJson(`${GECKO_TERMINAL_BASE}/networks/solana/tokens/${address}/pools?page=1`)
    const list = asRecord(poolsJson)?.data
    if (Array.isArray(list)) {
      poolsList = list.flatMap((entry) => {
        const attrs = asRecord(asRecord(entry)?.attributes)
        return attrs ? [attrs as unknown as GeckoPoolAttributes] : []
      })
    }
  } catch {
    poolsList = []
  }
  const deepestPool = poolsList.reduce<GeckoPoolAttributes | null>((best, pool) => {
    const reserve = num(pool.reserve_in_usd)
    if (reserve === null) {
      return best
    }
    if (!best || reserve > (num(best.reserve_in_usd) ?? 0)) {
      return pool
    }
    return best
  }, null)
  const oldestPoolCreatedAt = poolsList.reduce<string | null>((oldest, pool) => {
    const created = pool.pool_created_at
    if (!created) {
      return oldest
    }
    if (!oldest || new Date(created).getTime() < new Date(oldest).getTime()) {
      return created
    }
    return oldest
  }, null)
  const effectivePoolId = deepestPool?.address ?? topPoolId

  let poolAttrs: GeckoPoolAttributes | null = null
  if (effectivePoolId) {
    try {
      const poolJson = await fetchJson(`${GECKO_TERMINAL_BASE}/networks/solana/pools/${effectivePoolId}`)
      poolAttrs = asRecord(asRecord(poolJson)?.data)?.attributes as unknown as GeckoPoolAttributes | null
    } catch {
      poolAttrs = null // pool detail is best-effort; token data alone is still useful
    }
  }
  // Fall back to the list entry when the detail call fails.
  if (!poolAttrs && deepestPool) {
    poolAttrs = deepestPool
  }

  // Recent trades on the deepest pool (best-effort, for the sell-pressure view)
  let recentTrades: RecentTrade[] = []
  if (effectivePoolId) {
    try {
      const tradesJson = await fetchJson(
        `${GECKO_TERMINAL_BASE}/networks/solana/pools/${effectivePoolId}/trades?trade_volume_in_usd_greater_than=0`,
      )
      const trades = asRecord(tradesJson)?.data
      if (Array.isArray(trades)) {
        recentTrades = trades.slice(0, 8).flatMap((trade) => {
          const attrs = asRecord(asRecord(trade)?.attributes)
          if (!attrs) {
            return []
          }
          const kind = attrs.kind === 'sell' ? 'sell' : 'buy'
          const volumeUsd = num(attrs.volume_in_usd)
          const time = typeof attrs.block_timestamp === 'string' ? attrs.block_timestamp : ''
          return volumeUsd === null ? [] : [{ kind, time, volumeUsd }]
        })
      }
    } catch {
      recentTrades = []
    }
  }

  // 2. Solana RPC: mint authority / freeze authority / top holders ------------------
  let mintAuthority: string | null | undefined
  let freezeAuthority: string | null | undefined
  let top10SharePct: number | null = null
  let supplyRaw: number | null = null

  try {
    const accountInfo = await rpcCallWithFallback('getAccountInfo', [address, { encoding: 'jsonParsed' }])
    const parsed = asRecord(asRecord(asRecord(accountInfo)?.value)?.data)?.parsed
    const info = asRecord(asRecord(parsed)?.info)
    if (info) {
      mintAuthority = (info.mintAuthority as string | null) ?? null
      freezeAuthority = (info.freezeAuthority as string | null) ?? null
      supplyRaw = num(info.supply)
    }
  } catch {
    mintAuthority = undefined
    freezeAuthority = undefined
  }

  if (supplyRaw !== null && supplyRaw > 0) {
    // getTokenLargestAccounts is rate-limited on the public RPCs; retry once after a
    // short pause before giving up and marking holders "unknown".
    let largest: unknown = null
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        largest = await rpcCallWithFallback('getTokenLargestAccounts', [address])
        break
      } catch {
        if (attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, 1500))
        }
      }
    }
    try {
      const accounts = asRecord(largest)?.value
      if (Array.isArray(accounts)) {
        const top10 = accounts.slice(0, 10).reduce((sum, entry) => sum + (num(asRecord(entry)?.uiAmount) ?? 0), 0)
        // uiAmount is in whole tokens only when the RPC returns it; fall back to amount/decimals
        const decimals = typeof tokenAttrs.decimals === 'number' ? tokenAttrs.decimals : 0
        const totalSupplyWhole = supplyRaw / 10 ** decimals
        if (totalSupplyWhole > 0) {
          top10SharePct = (top10 / totalSupplyWhole) * 100
        }
      }
    } catch {
      top10SharePct = null // public RPC rate-limits this call; the verdict degrades gracefully
    }
  }

  // 3. Derived numbers --------------------------------------------------------------
  const priceUsd = num(tokenAttrs.price_usd)
  const marketCapUsd = num(tokenAttrs.market_cap_usd)
  const fdvUsd = num(tokenAttrs.fdv_usd)
  const volume24hUsd = num(tokenAttrs.volume_usd?.h24)
  const priceChange24hPct = poolAttrs ? num(poolAttrs.price_change_percentage?.h24) : null
  const liquidityUsd = poolAttrs ? num(poolAttrs.reserve_in_usd) : null
  // Pool age uses the OLDEST pool: that is how long the token has actually been trading.
  const poolCreatedAt = oldestPoolCreatedAt ?? poolAttrs?.pool_created_at ?? null
  const poolAgeDays = poolCreatedAt ? Math.max(0, (Date.now() - new Date(poolCreatedAt).getTime()) / 86400000) : null
  const buys24h = poolAttrs?.transactions?.h24?.buys ?? null
  const sells24h = poolAttrs?.transactions?.h24?.sells ?? null

  // 4. Verdict engine (plain-language checks, risk points) ---------------------------
  const checks: ScanCheck[] = []
  let riskPoints = 0

  const addCheck = (check: ScanCheck) => {
    checks.push(check)
    riskPoints += check.points
  }

  const issuer = STABLECOIN_ISSUERS[address]

  if (mintAuthority === undefined) {
    addCheck({
      detail: 'The Solana network was too busy to check this. Treat the token with extra care until this loads.',
      id: 'mint',
      label: 'Mint authority: unknown',
      points: 0,
      status: 'unknown',
    })
  } else if (issuer) {
    addCheck({
      detail: `Minting is controlled by ${issuer} — normal for a regulated stablecoin. The issuer can mint or freeze funds if required by law.`,
      id: 'mint',
      label: `Mint authority: issuer-controlled (${issuer.split(' ')[0]})`,
      points: 0,
      status: 'good',
    })
  } else if (mintAuthority) {
    addCheck({
      detail: 'The creator can still mint new tokens, which dilutes everyone holding the token.',
      id: 'mint',
      label: 'Mint authority: still active',
      points: 25,
      status: 'bad',
    })
  } else {
    addCheck({
      detail: 'No new tokens can ever be created. The supply is fixed.',
      id: 'mint',
      label: 'Mint authority: renounced',
      points: 0,
      status: 'good',
    })
  }

  if (freezeAuthority === undefined) {
    addCheck({
      detail: 'The Solana network was too busy to check this. Treat the token with extra care until this loads.',
      id: 'freeze',
      label: 'Freeze authority: unknown',
      points: 0,
      status: 'unknown',
    })
  } else if (issuer) {
    addCheck({
      detail: `Freezing is controlled by ${issuer} — normal for a regulated stablecoin, but the issuer can freeze funds if required by law.`,
      id: 'freeze',
      label: `Freeze authority: issuer-controlled (${issuer.split(' ')[0]})`,
      points: 0,
      status: 'good',
    })
  } else if (freezeAuthority) {
    addCheck({
      detail: 'The creator can freeze any wallet holding this token, including yours.',
      id: 'freeze',
      label: 'Freeze authority: still active',
      points: 20,
      status: 'bad',
    })
  } else {
    addCheck({
      detail: 'Nobody can freeze your tokens. Once you hold them, they are yours to move.',
      id: 'freeze',
      label: 'Freeze authority: none',
      points: 0,
      status: 'good',
    })
  }

  if (liquidityUsd === null) {
    addCheck({
      detail: 'No pool with measurable liquidity was found. You may not be able to sell after buying.',
      id: 'liquidity',
      label: 'Liquidity: unknown',
      points: 15,
      status: 'warn',
    })
  } else if (liquidityUsd < 10000) {
    addCheck({
      detail: `Only $${formatCompact(liquidityUsd)} in the pool. Even a small sell can crash the price.`,
      id: 'liquidity',
      label: `Liquidity: $${formatCompact(liquidityUsd)} (very low)`,
      points: 25,
      status: 'bad',
    })
  } else if (liquidityUsd < 50000) {
    addCheck({
      detail: `Only $${formatCompact(liquidityUsd)} in the pool. Big orders will move the price a lot.`,
      id: 'liquidity',
      label: `Liquidity: $${formatCompact(liquidityUsd)} (low)`,
      points: 15,
      status: 'warn',
    })
  } else if (liquidityUsd < 200000) {
    addCheck({
      detail: `$${formatCompact(liquidityUsd)} in the pool. Fine for small amounts, thin for large ones.`,
      id: 'liquidity',
      label: `Liquidity: $${formatCompact(liquidityUsd)}`,
      points: 5,
      status: 'warn',
    })
  } else {
    addCheck({
      detail: `$${formatCompact(liquidityUsd)} in the pool. Healthy depth for normal trades.`,
      id: 'liquidity',
      label: `Liquidity: $${formatCompact(liquidityUsd)}`,
      points: 0,
      status: 'good',
    })
  }

  if (poolAgeDays === null) {
    addCheck({
      detail: 'No pool creation date was found. New pools are the riskiest.',
      id: 'age',
      label: 'Pool age: unknown',
      points: 10,
      status: 'warn',
    })
  } else if (poolAgeDays < 1) {
    addCheck({
      detail: `The pool is less than a day old (${formatAge(poolAgeDays)}). Most rug pulls happen in the first days.`,
      id: 'age',
      label: `Pool age: ${formatAge(poolAgeDays)} (brand new)`,
      points: 15,
      status: 'bad',
    })
  } else if (poolAgeDays < 7) {
    addCheck({
      detail: `The pool is only ${formatAge(poolAgeDays)} old. Still very young — extra caution.`,
      id: 'age',
      label: `Pool age: ${formatAge(poolAgeDays)}`,
      points: 10,
      status: 'warn',
    })
  } else if (poolAgeDays < 30) {
    addCheck({
      detail: `The pool is ${formatAge(poolAgeDays)} old. Young, but it has survived the first week.`,
      id: 'age',
      label: `Pool age: ${formatAge(poolAgeDays)}`,
      points: 0,
      status: 'good',
    })
  } else {
    addCheck({
      detail: `The pool is ${formatAge(poolAgeDays)} old. It has been trading for a while.`,
      id: 'age',
      label: `Pool age: ${formatAge(poolAgeDays)}`,
      points: 0,
      status: 'good',
    })
  }

  if (top10SharePct === null) {
    addCheck({
      detail: 'Holder data was unavailable (the public Solana RPC is rate-limited). Check again in a minute.',
      id: 'holders',
      label: 'Top 10 holders: unknown',
      points: 0,
      status: 'unknown',
    })
  } else if (top10SharePct > 50) {
    addCheck({
      detail: `The top 10 wallets hold ${top10SharePct.toFixed(0)}% of the supply. A few wallets can dump on everyone.`,
      id: 'holders',
      label: `Top 10 holders: ${top10SharePct.toFixed(0)}% (concentrated)`,
      points: 15,
      status: 'bad',
    })
  } else if (top10SharePct > 30) {
    addCheck({
      detail: `The top 10 wallets hold ${top10SharePct.toFixed(0)}% of the supply. Worth watching.`,
      id: 'holders',
      label: `Top 10 holders: ${top10SharePct.toFixed(0)}%`,
      points: 8,
      status: 'warn',
    })
  } else {
    addCheck({
      detail: `The top 10 wallets hold only ${top10SharePct.toFixed(0)}% of the supply. Ownership is spread out.`,
      id: 'holders',
      label: `Top 10 holders: ${top10SharePct.toFixed(0)}%`,
      points: 0,
      status: 'good',
    })
  }

  if (buys24h !== null && sells24h !== null && buys24h + sells24h > 0) {
    const sellShare = sells24h / (buys24h + sells24h)
    if (sellShare > 0.6) {
      addCheck({
        detail: `${sells24h} sells vs ${buys24h} buys in the last 24h — sellers dominate right now.`,
        id: 'pressure',
        label: `Sell pressure: ${(sellShare * 100).toFixed(0)}% of trades are sells`,
        points: 10,
        status: 'warn',
      })
    } else if (sellShare > 0.55) {
      addCheck({
        detail: `${sells24h} sells vs ${buys24h} buys in the last 24h — slightly more selling than buying.`,
        id: 'pressure',
        label: `Sell pressure: ${(sellShare * 100).toFixed(0)}% of trades are sells`,
        points: 5,
        status: 'warn',
      })
    } else {
      addCheck({
        detail: `${buys24h} buys vs ${sells24h} sells in the last 24h — buying and selling are balanced.`,
        id: 'pressure',
        label: `Sell pressure: ${(sellShare * 100).toFixed(0)}% of trades are sells`,
        points: 0,
        status: 'good',
      })
    }
  } else {
    addCheck({
      detail: 'No trades were recorded in the last 24h, so sell pressure cannot be measured.',
      id: 'pressure',
      label: 'Sell pressure: no trades in 24h',
      points: 5,
      status: 'warn',
    })
  }

  if (priceChange24hPct !== null && priceChange24hPct < -30) {
    addCheck({
      detail: `The price fell ${Math.abs(priceChange24hPct).toFixed(0)}% in the last 24h. Something spooked the market.`,
      id: 'price',
      label: `Price: ${priceChange24hPct.toFixed(1)}% in 24h`,
      points: 5,
      status: 'warn',
    })
  }

  if (volume24hUsd !== null && volume24hUsd < 1000) {
    addCheck({
      detail: `Only $${formatCompact(volume24hUsd)} traded in the last 24h. Almost nobody is trading this token.`,
      id: 'volume',
      label: `24h volume: $${formatCompact(volume24hUsd)} (very low)`,
      points: 5,
      status: 'warn',
    })
  }

  // 5. Verdict -----------------------------------------------------------------------
  let verdict: VerdictLevel
  let verdictReason: string
  const hasPoolData = poolAttrs !== null
  if (!hasPoolData && priceUsd === null) {
    verdict = 'unknown'
    verdictReason =
      'No trading data found for this token. It may be too new to have a pool, or the address may be wrong.'
  } else if (riskPoints >= 40) {
    verdict = 'risky'
    verdictReason = 'Several red flags: this token looks dangerous. Do not buy without understanding every flag below.'
  } else if (riskPoints >= 16) {
    verdict = 'caution'
    verdictReason = 'Some warning signs. Only consider a small amount you can afford to lose, if any.'
  } else {
    verdict = 'safe'
    verdictReason =
      'No major red flags found in the checks below. Stay careful — no scan can guarantee a token is safe.'
  }

  return {
    address,
    buys24h,
    checks,
    fdvUsd,
    freezeAuthority,
    imageUrl: tokenAttrs.image_url ?? null,
    liquidityUsd,
    marketCapUsd,
    mintAuthority,
    name: tokenAttrs.name ?? 'Unknown token',
    poolAddress: poolAttrs?.address ?? null,
    poolAgeDays,
    poolCreatedAt,
    poolName: poolAttrs?.name ?? null,
    priceChange24hPct,
    priceUsd,
    recentTrades,
    riskPoints,
    scannedAt,
    sells24h,
    symbol: tokenAttrs.symbol ?? '???',
    top10SharePct,
    verdict,
    verdictReason,
    volume24hUsd,
  }
}

export function formatCompact(value: number): string {
  if (value >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(2)}B`
  }
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(2)}M`
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1)}K`
  }
  return value.toFixed(value < 10 ? 2 : 0)
}

export function formatUsd(value: number | null): string {
  if (value === null) {
    return '—'
  }
  if (value === 0) {
    return '$0'
  }
  if (value < 0.0001) {
    return `$${value.toExponential(2)}`
  }
  if (value < 1) {
    return `$${value.toFixed(4)}`
  }
  return `$${formatCompact(value)}`
}

export function formatAge(days: number): string {
  if (days < 1) {
    const hours = Math.max(1, Math.round(days * 24))
    return `${hours}h`
  }
  if (days < 30) {
    return `${Math.floor(days)}d`
  }
  if (days < 365) {
    return `${(days / 30).toFixed(1)}mo`
  }
  return `${(days / 365).toFixed(1)}y`
}

export const EXAMPLE_TOKENS: { address: string; label: string; note: string }[] = [
  {
    address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    label: 'USDC',
    note: 'Stablecoin — should look safe',
  },
  {
    address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    label: 'BONK',
    note: 'Big memecoin — mixed signals',
  },
  {
    address: 'So11111111111111111111111111111111111111112',
    label: 'wSOL',
    note: 'Wrapped SOL — should look safe',
  },
]
