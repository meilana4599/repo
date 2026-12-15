// QR scanner modal — the phone-only feature of Scan Before You Buy.
// Uses expo-camera; the camera only exists on a real phone / Seeker device.
import { useState } from 'react'
import { Modal, StyleSheet, Text, View } from 'react-native'
import { Button } from 'heroui-native/button'
import { CameraView, useCameraPermissions } from 'expo-camera'

import { isValidSolanaAddress } from '@/features/scan/data-access/token-scan'

export function ScanCameraModal({
  onClose,
  onScanned,
  visible,
}: {
  onClose(): void
  onScanned(address: string): void
  visible: boolean
}) {
  const [permission, requestPermission] = useCameraPermissions()
  const [scanned, setScanned] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function handleBarcode({ data }: { data: string }) {
    if (scanned) {
      return
    }
    const raw = data.trim()
    // Accept a bare address, or a solana: deep link / URL carrying one.
    const candidate = raw.replace(/^solana:/i, '').split(/[?/]/)[0]
    if (isValidSolanaAddress(candidate)) {
      setScanned(true)
      onScanned(candidate)
      return
    }
    setError('That QR code is not a Solana token address. Try another one.')
  }

  return (
    <Modal animationType="slide" onRequestClose={onClose} visible={visible}>
      <View style={styles.container}>
        <Text style={styles.title}>Scan a token QR code</Text>
        <Text style={styles.subtitle}>Point the camera at a QR code containing a Solana token address.</Text>

        {permission?.granted ? (
          <View style={styles.cameraBox}>
            <CameraView
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={handleBarcode}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.frame} />
          </View>
        ) : (
          <View style={styles.permissionBox}>
            <Text style={styles.permissionText}>Camera access is needed to scan QR codes.</Text>
            <Button
              onPress={async () => {
                const result = await requestPermission()
                if (!result.granted) {
                  setError('Camera permission was denied. You can still paste an address instead.')
                }
              }}
            >
              Allow camera
            </Button>
          </View>
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button
          variant="outline"
          onPress={() => {
            setScanned(false)
            setError(null)
            onClose()
          }}
        >
          Cancel
        </Button>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  cameraBox: {
    aspectRatio: 1,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    width: '100%',
  },
  container: {
    backgroundColor: '#000',
    flex: 1,
    gap: 16,
    padding: 24,
    paddingTop: 64,
  },
  error: {
    color: '#F87171',
    fontSize: 14,
    textAlign: 'center',
  },
  frame: {
    borderColor: '#22C55E',
    borderRadius: 16,
    borderWidth: 3,
    bottom: 48,
    left: 48,
    position: 'absolute',
    right: 48,
    top: 48,
  },
  permissionBox: {
    alignItems: 'center',
    gap: 16,
    paddingVertical: 48,
  },
  permissionText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
  },
  subtitle: {
    color: '#9CA3AF',
    fontSize: 14,
    textAlign: 'center',
  },
  title: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
  },
})
