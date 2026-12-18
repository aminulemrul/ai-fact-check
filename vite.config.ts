import { defineConfig } from 'vite';

export default defineConfig({
  base: '/ai-fact-check/',
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['@huggingface/transformers', '@contentauth/c2pa-web'] },
  test: { environment: 'node' },
});
