const { getDefaultConfig } = require('expo/metro-config')
const { withUniwindConfig } = require('uniwind/metro') // make sure this import exists
const path = require('path')

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname)

// Apply uniwind modifications before exporting
const uniwindConfig = withUniwindConfig(config, {
  // relative path to your global.css file
  cssEntryFile: './src/global.css',
  // optional: path to typings
  dtsFile: './src/uniwind-types.d.ts',
})

// Cache transforms per project; the machine-wide Metro cache can serve stale transforms from other projects.
uniwindConfig.cacheStores = ({ FileStore }) => [
  new FileStore({ root: path.join(__dirname, 'node_modules', '.cache', 'metro') }),
]

// Web-only module shims: some native-only dependencies crash the web bundle at import
// time (they call TurboModuleRegistry.getEnforcing(...) at module scope, and
// react-native-web does not export TurboModuleRegistry). Redirect them to local JS
// implementations when resolving for platform === 'web'. Native Android resolution is
// untouched.
const defaultResolveRequest = uniwindConfig.resolver?.resolveRequest
uniwindConfig.resolver = {
  ...uniwindConfig.resolver,
  resolveRequest(context, moduleName, platform) {
    if (platform === 'web' && moduleName === 'react-native-quick-base64') {
      return {
        filePath: path.resolve(__dirname, 'src/web-stubs/quick-base64.web.ts'),
        type: 'sourceFile',
      }
    }
    if (platform === 'web' && moduleName === 'react-native-quick-crypto') {
      return {
        filePath: path.resolve(__dirname, 'src/web-stubs/quick-crypto.web.ts'),
        type: 'sourceFile',
      }
    }
    if (platform === 'web' && moduleName === 'react-native-reanimated') {
      return {
        filePath: path.resolve(__dirname, 'src/web-stubs/reanimated.web.ts'),
        type: 'sourceFile',
      }
    }
    if (typeof defaultResolveRequest === 'function') {
      return defaultResolveRequest(context, moduleName, platform)
    }
    return context.resolveRequest(context, moduleName, platform)
  },
}

module.exports = uniwindConfig
