// Scan Before You Buy — main screen.
// Paste or QR-scan a Solana token address, get a plain-language verdict built from
// CoinGecko on-chain data (GeckoTerminal) and Solana RPC security facts, then
// optionally sign the verdict with the connected Mobile Wallet Adapter wallet.
import { useState } from 'react'
import { Image, Pressable, Text, View } from 'react-native'
import * as Clipboard from 'expo-clipboard'
import { useMutation } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import Ionicons from '@expo/vector-icons/Ionicons'
import { Button } from 'heroui-native/button'
import { Card } from 'heroui-native/card'
import { Input } from 'heroui-native/input'

import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { ScanCameraModal } from '@/features/scan/ui/scan-camera-modal'
import {
  EXAMPLE_TOKENS,
  formatAge,
  formatCompact,
  formatUsd,
  isValidSolanaAddress,
  scanToken,
  type CheckStatus,
  type TokenScanResult,
  type VerdictLevel,
} from '@/features/scan/data-access/token-scan'
import { executeWalletSignMessage } from '@/features/wallet/util/execute-wallet-sign-message'
import { formatError } from '@/features/wallet/util/format-error'
import { ellipsify } from '@/features/wallet/util/ellipsify'

const VERDICT_STYLE: Record<VerdictLevel, { bg: string; label: string; text: string }> = {
  caution: { bg: '#FEF3C7', label: 'CAUTION', text: '#92400E' },
  risky: { bg: '#FEE2E2', label: 'RISKY', text: '#991B1B' },
  safe: { bg: '#DCFCE7', label: 'LOOKS SAFE', text: '#166534' },
  unknown: { bg: '#E5E7EB', label: 'UNKNOWN', text: '#374151' },
}

const CHECK_ICON: Record<
  CheckStatus,
  { color: string; name: 'alert-circle' | 'checkmark-circle' | 'close-circle' | 'help-circle' }
> = {
  bad: { color: '#DC2626', name: 'close-circle' },
  good: { color: '#16A34A', name: 'checkmark-circle' },
  unknown: { color: '#6B7280', name: 'help-circle' },
  warn: { color: '#D97706', name: 'alert-circle' },
}

interface HistoryEntry {
  address: string
  symbol: string
  verdict: VerdictLevel
}

export function ScanFeature() {
  const wallet = useMobileWallet()
  const { account, connect, signMessages } = wallet
  const [address, setAddress] = useState('')
  const [cameraOpen, setCameraOpen] = useState(false)
  const [result, setResult] = useState<TokenScanResult | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [signature, setSignature] = useState<string | null>(null)
  const [signError, setSignError] = useState<string | null>(null)

  const scanMutation = useMutation({
    mutationFn: (value: string) => scanToken(value),
    onSuccess: (data) => {
      setResult(data)
      setSignature(null)
      setSignError(null)
      setHistory((prev) =>
        [
          { address: data.address, symbol: data.symbol, verdict: data.verdict },
          ...prev.filter((h) => h.address !== data.address),
        ].slice(0, 3),
      )
    },
  })

  const signMutation = useMutation({
    mutationFn: async () => {
      if (!result) {
        throw new Error('Scan a token first.')
      }
      const text = [
        'Scan Before You Buy — verdict',
        `Token: ${result.symbol} (${result.address})`,
        `Verdict: ${result.verdict.toUpperCase()} (${result.riskPoints} risk points)`,
        `Scanned: ${result.scannedAt}`,
        'Data: CoinGecko (GeckoTerminal) + Solana RPC. Not financial advice.',
      ].join('\n')
      return executeWalletSignMessage({ signMessages, text })
    },
    onSuccess: (sig) => {
      setSignature(sig)
      setSignError(null)
    },
    onError: (error) => setSignError(formatError(error)),
  })

  const canScan = isValidSolanaAddress(address) && !scanMutation.isPending

  function runScan(value: string) {
    setAddress(value)
    scanMutation.mutate(value)
  }

  const verdictStyle = result ? VERDICT_STYLE[result.verdict] : null

  return (
    <ShellUiPage>
      {/* Header */}
      <View className="gap-1">
        <Text className="text-3xl font-extrabold text-black dark:text-white">Scan Before You Buy</Text>
        <Text className="text-base leading-relaxed text-neutral-500">
          Paste or scan a Solana token address. We check the token in plain language — before you spend a cent.
        </Text>
      </View>

      {/* Wallet */}
      {account ? (
        <Card className="flex-row items-center gap-2 p-4">
          <Ionicons color="#16A34A" name="wallet" size={20} />
          <Text className="flex-1 font-semibold text-black dark:text-white">{ellipsify(account.address)}</Text>
          <Text className="text-xs text-emerald-600">Connected</Text>
        </Card>
      ) : (
        <Button variant="outline" onPress={() => void connect()}>
          Connect wallet to sign verdicts
        </Button>
      )}

      {/* Scanner input */}
      <Card className="gap-3 p-4">
        <Card.Title className="text-lg font-bold">Token address</Card.Title>
        <Input
          autoCapitalize="none"
          autoCorrect={false}
          onChangeText={(value) => setAddress(value.trim())}
          placeholder="Paste a Solana token mint address…"
          value={address}
        />
        <View className="flex-row gap-2">
          <Button
            className="flex-1"
            variant="outline"
            onPress={async () => {
              const text = await Clipboard.getStringAsync()
              if (text) {
                setAddress(text.trim())
              }
            }}
          >
            Paste
          </Button>
          <Button className="flex-1" variant="outline" onPress={() => setCameraOpen(true)}>
            Scan QR
          </Button>
        </View>
        <View className="flex-row flex-wrap gap-2">
          {EXAMPLE_TOKENS.map((example) => (
            <Pressable
              key={example.address}
              className="rounded-full border border-neutral-300 px-3 py-1.5 dark:border-neutral-700"
              onPress={() => runScan(example.address)}
            >
              <Text className="text-sm font-semibold text-black dark:text-white">
                {example.label} · {example.note}
              </Text>
            </Pressable>
          ))}
        </View>
        <Button
          isDisabled={!canScan}
          onPress={() => {
            if (canScan) {
              runScan(address)
            }
          }}
        >
          {scanMutation.isPending ? 'Scanning…' : 'Scan token'}
        </Button>
        {scanMutation.isError ? <Text className="text-sm text-red-600">{formatError(scanMutation.error)}</Text> : null}
      </Card>

      {/* Result */}
      {result && verdictStyle ? (
        <View className="gap-4">
          <Card className="gap-3 p-4" style={{ backgroundColor: verdictStyle.bg }}>
            <View className="flex-row items-center gap-3">
              {result.imageUrl ? (
                <Image source={{ uri: result.imageUrl }} style={{ borderRadius: 20, height: 40, width: 40 }} />
              ) : null}
              <View className="flex-1">
                <Text className="text-xl font-extrabold" style={{ color: verdictStyle.text }}>
                  {verdictStyle.label} · {result.symbol}
                </Text>
                <Text className="text-sm" style={{ color: verdictStyle.text }}>
                  {result.name} · {result.riskPoints} risk points
                </Text>
              </View>
            </View>
            <Text className="text-base leading-relaxed" style={{ color: verdictStyle.text }}>
              {result.verdictReason}
            </Text>
          </Card>

          {/* Key numbers */}
          <Card className="gap-3 p-4">
            <Card.Title className="text-lg font-bold">The numbers</Card.Title>
            <StatRow label="Price" value={formatUsd(result.priceUsd)} />
            <StatRow
              label="Market cap"
              value={result.marketCapUsd !== null ? `$${formatCompact(result.marketCapUsd)}` : '—'}
            />
            <StatRow
              label="24h volume"
              value={result.volume24hUsd !== null ? `$${formatCompact(result.volume24hUsd)}` : '—'}
            />
            <StatRow
              label="24h change"
              value={result.priceChange24hPct !== null ? `${result.priceChange24hPct.toFixed(1)}%` : '—'}
            />
            <StatRow
              label="Liquidity"
              value={result.liquidityUsd !== null ? `$${formatCompact(result.liquidityUsd)}` : '—'}
            />
            <StatRow label="Pool" value={result.poolName ?? 'No pool found'} />
            <StatRow label="Pool age" value={result.poolAgeDays !== null ? formatAge(result.poolAgeDays) : '—'} />
            <StatRow
              label="24h trades"
              value={
                result.buys24h !== null && result.sells24h !== null
                  ? `${result.buys24h} buys / ${result.sells24h} sells`
                  : '—'
              }
            />
          </Card>

          {/* Checks */}
          <Card className="gap-3 p-4">
            <Card.Title className="text-lg font-bold">What we checked</Card.Title>
            {result.checks.map((check) => {
              const icon = CHECK_ICON[check.status]
              return (
                <View key={check.id} className="flex-row gap-3">
                  <Ionicons color={icon.color} name={icon.name} size={22} />
                  <View className="flex-1 gap-0.5">
                    <Text className="font-semibold text-black dark:text-white">{check.label}</Text>
                    <Text className="text-sm leading-relaxed text-neutral-500">{check.detail}</Text>
                  </View>
                </View>
              )
            })}
          </Card>

          {/* Recent trades */}
          {result.recentTrades.length > 0 ? (
            <Card className="gap-3 p-4">
              <Card.Title className="text-lg font-bold">Recent trades (top pool)</Card.Title>
              {result.recentTrades.slice(0, 5).map((trade, index) => (
                <View key={`${trade.time}-${index}`} className="flex-row justify-between">
                  <Text
                    className={trade.kind === 'sell' ? 'font-semibold text-red-600' : 'font-semibold text-emerald-600'}
                  >
                    {trade.kind === 'sell' ? 'SELL' : 'BUY'}
                  </Text>
                  <Text className="text-black dark:text-white">${trade.volumeUsd.toFixed(2)}</Text>
                  <Text className="text-neutral-500">{new Date(trade.time).toLocaleTimeString()}</Text>
                </View>
              ))}
            </Card>
          ) : null}

          {/* Sign the verdict with the wallet */}
          {account ? (
            <Card className="gap-3 p-4">
              <Card.Title className="text-lg font-bold">Prove you checked</Card.Title>
              <Text className="text-sm leading-relaxed text-neutral-500">
                Sign this verdict with your connected wallet. The signature proves you ran the check — it moves no
                funds.
              </Text>
              <Button
                isDisabled={signMutation.isPending}
                variant="outline"
                onPress={() => void signMutation.mutateAsync()}
              >
                {signMutation.isPending ? 'Waiting for wallet…' : 'Sign verdict'}
              </Button>
              {signature ? <Text className="text-sm text-emerald-600">Signed: {ellipsify(signature, 12)}</Text> : null}
              {signError ? <Text className="text-sm text-red-600">{signError}</Text> : null}
            </Card>
          ) : null}

          <Text className="text-center text-xs leading-relaxed text-neutral-400">
            Price & pool data: CoinGecko (GeckoTerminal) · Token security: Solana RPC · Scanned{' '}
            {new Date(result.scannedAt).toLocaleString()} · Not financial advice.
          </Text>
        </View>
      ) : null}

      {/* History */}
      {history.length > 0 ? (
        <Card className="gap-3 p-4">
          <Card.Title className="text-lg font-bold">Recent scans</Card.Title>
          {history.map((entry) => (
            <Pressable key={entry.address} onPress={() => runScan(entry.address)}>
              <View className="flex-row items-center justify-between">
                <Text className="font-semibold text-black dark:text-white">{entry.symbol}</Text>
                <Text className="text-sm text-neutral-500">{ellipsify(entry.address, 8)}</Text>
                <Text className="text-sm font-bold" style={{ color: VERDICT_STYLE[entry.verdict].text }}>
                  {VERDICT_STYLE[entry.verdict].label}
                </Text>
              </View>
            </Pressable>
          ))}
        </Card>
      ) : null}

      <ScanCameraModal
        onClose={() => setCameraOpen(false)}
        onScanned={(scannedAddress) => {
          setCameraOpen(false)
          runScan(scannedAddress)
        }}
        visible={cameraOpen}
      />
    </ShellUiPage>
  )
}

function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between">
      <Text className="text-neutral-500">{label}</Text>
      <Text className="font-semibold text-black dark:text-white">{value}</Text>
    </View>
  )
}
