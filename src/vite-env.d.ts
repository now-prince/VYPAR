/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

declare module '*.ttf?inline' {
  const src: string;
  export default src;
}
