# Demo video script — Scan Before You Buy (max 3:00)

Record on an Android emulator (or a Seeker device) with the **Fake Wallet** installed.
The APK is attached to the GitHub release for this repo.

## Setup before recording

1. Start an emulator (API 35, e.g. `solana-mobile emulator start` or Android Studio).
2. Install the Fake Wallet APK on the emulator (Solana Mobile docs: Fake Wallet is the
   test wallet for Mobile Wallet Adapter flows).
3. Install the release APK: `adb install app-release.apk`.
4. Make sure the emulator has internet (CoinGecko + Solana RPC are live APIs).
5. Screen-record the emulator (Android Studio "Record screen" or `adb screenrecord`).

## Shots

| Time | What to show | What to say / caption |
| --- | --- | --- |
| 0:00–0:15 | App icon on the launcher, tap to open. Scan tab opens. | "Scan Before You Buy — check a Solana token before you buy it." |
| 0:15–0:45 | Tap **Connect wallet to sign verdicts**. Fake Wallet opens, tap Authorize, back in the app the wallet address shows as Connected. | "Wallet connect works through Mobile Wallet Adapter — no seed phrase, no browser." |
| 0:45–1:20 | Tap the **USDC** example chip. Loading spinner, then the green **LOOKS SAFE · USDC** verdict card. Scroll through the checks (issuer-controlled mint/freeze, $9.9B liquidity, pool age). | "USDC: no red flags. The app explains every check in plain language." |
| 1:20–2:00 | Paste the BONK address (or tap the BONK chip). Verdict + numbers + recent trades list. Point at the liquidity and sell-pressure rows. | "BONK: safe overall, but thin liquidity and more sells than buys — the app says so plainly." |
| 2:00–2:30 | Tap **Scan QR**, point the camera at a printed BONK QR code (print one from the BONK mint address). The app fills the address and scans. | "On a real phone you just point the camera — no typing a 44-character address." |
| 2:30–2:55 | Tap **Sign verdict**. Fake Wallet opens, approve the message signature, back in the app the truncated signature shows under the verdict. | "Sign the verdict to prove you checked — a message signature, no transaction, no funds moved." |
| 2:55–3:00 | Scroll to the attribution footer. End card: app name + "Data: CoinGecko · Solana". | "Scan Before You Buy — data by CoinGecko, security from Solana." |

## Notes

- Keep the whole video under 3:00 (target ~2:50).
- If the Fake Wallet is not installed, the connect step shows the wallet picker with
  "No wallet found" — install Fake Wallet first (see setup).
- If the public Solana RPC rate-limits the top-holders call, the check shows
  "unknown" — that is expected behaviour; mention it or re-record that shot later.
- Do not show any API key anywhere: the app uses keyless CoinGecko endpoints.
