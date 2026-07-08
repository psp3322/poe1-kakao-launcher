import { defineConfig, externalizeDepsPlugin } from 'electron-vite'

// POE_GAME=poe2 로 빌드하면 POE2용 런처가 된다 (기본값 poe1)
const poeGame = process.env.POE_GAME === 'poe2' ? 'poe2' : 'poe1'

export default defineConfig({
  main: {
    define: {
      __POE_GAME__: JSON.stringify(poeGame)
    },
    plugins: [externalizeDepsPlugin()]
  },
  preload: {
    plugins: [externalizeDepsPlugin()]
  },
  renderer: {}
})
