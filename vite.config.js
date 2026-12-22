import { fileURLToPath, URL } from 'node:url'
import process from 'node:process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { obfuscationPlugin } from './vite-obfuscation-plugin.js'
import { trackPages } from './scripts/trackPages.js'

function beatsProxy() {
  return {
    target: 'https://collection.linturomusic.com',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/beats-cdn/, '/beats'),
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), obfuscationPlugin(), trackPages()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src/beats', import.meta.url)),
    },
  },
  server: { proxy: { '/beats-cdn': beatsProxy() } },
  preview: { proxy: { '/beats-cdn': beatsProxy() } },
  build: {
    // Enable minification
    minify: 'terser',
    // Terser options for better minification and obfuscation
    terserOptions: {
      compress: {
        drop_console: true, // Remove console.log in production
        drop_debugger: true, // Remove debugger statements
        pure_funcs: ['console.log', 'console.info', 'console.debug', 'console.warn'],
      },
      mangle: {
        // Mangle variable names for obfuscation
        toplevel: true,
        reserved: ['React', 'ReactDOM', 'framer-motion'], // Don't mangle these
      },
      format: {
        comments: false, // Remove comments
      },
    },
    // Bundle optimization
    rollupOptions: {
      output: {
        // Split vendor chunks for better caching
        manualChunks: {
          vendor: ['react', 'react-dom'],
          ui: ['framer-motion'],
          icons: ['@heroicons/react'],
        },
        // Obfuscate chunk names
        chunkFileNames: 'assets/[hash].js',
        entryFileNames: 'assets/[hash].js',
        assetFileNames: 'assets/[hash].[ext]',
      },
    },
    // Enable source maps for debugging (optional - remove for production)
    sourcemap: false,
    // Optimize dependencies
    optimizeDeps: {
      include: ['react', 'react-dom', 'framer-motion', '@heroicons/react'],
    },
  },
  // Environment variable handling
  define: {
    // Replace sensitive strings with environment variables
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version),
  },
})
