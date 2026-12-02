import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// 홈 화면에 추가했을 때 쓰는 앱 정보(manifest). 이름은 환경 변수(.env / .env.local)에서 읽어
// 실제 이름이 공개 저장소에 들어가지 않게 한다.
function webManifest(env) {
  const manifest = JSON.stringify(
    {
      name: env.VITE_APP_TITLE || '공간 비품 관리',
      short_name: env.VITE_APP_SHORT_NAME || '비품 관리',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      orientation: 'portrait',
      lang: 'ko',
      background_color: '#fff4e6',
      theme_color: '#fff4e6',
      icons: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    null,
    2,
  )
  return {
    name: 'web-manifest',
    configureServer(server) {
      server.middlewares.use('/manifest.webmanifest', (_req, res) => {
        res.setHeader('Content-Type', 'application/manifest+json')
        res.end(manifest)
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: manifest })
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), webManifest(loadEnv(mode, process.cwd(), 'VITE_'))],
}))
