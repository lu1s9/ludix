import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'mx.ludix.app',
  appName: 'Ludix',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    hostname: 'app.ludix.mx',
  },
  android: {
    backgroundColor: '#111827',
    allowMixedContent: false,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      launchShowDuration: 900,
      backgroundColor: '#111827',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#111827',
    },
  },
}

export default config
