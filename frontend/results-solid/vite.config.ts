import { defineConfig } from 'vite';
import solidPlugin from 'vite-plugin-solid';

export default defineConfig({
  plugins: [
    solidPlugin({
      solid: {
        moduleName: 'solid-js/web',
        generate: 'dom',
        hydratable: false
      }
    })
  ],
  build: {
    target: 'esnext',
    lib: {
      entry: 'src/main.ts',
      name: 'SolidResults',
      fileName: 'solid-results',
      formats: ['es']
    },
    rollupOptions: {
      external: [],
      output: {
        inlineDynamicImports: true
      }
    }
  },
  server: {
    port: 5174
  }
});
