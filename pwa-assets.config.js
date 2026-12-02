import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Generates PWA icons (64/192/512, maskable, apple-touch) from public/logo.svg.
// Run once: npm run generate-icons
export default defineConfig({
  preset: {
    ...minimal2023Preset,
    // Maskable icons need a safe zone; fill the padding with the brand green.
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: '#15803d' } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: '#15803d' } },
  },
  images: ['public/logo.svg'],
})
