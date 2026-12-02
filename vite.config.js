import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        settlement: fileURLToPath(new URL('./index.html', import.meta.url)),
        expedition: fileURLToPath(new URL('./expedition.html', import.meta.url)),
      },
    },
  },
});
