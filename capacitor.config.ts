import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.vypar.app',
  appName: 'VYPAR',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
