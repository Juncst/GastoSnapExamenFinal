import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.ionic.starter',
  appName: 'GastoSnap',
  webDir: 'www',
  server: {
    androidScheme: 'http'
  }
};

export default config;