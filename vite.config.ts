import { piston } from '@pistonjs/cli/vite'
import { defineConfig } from 'vite'

export default defineConfig(({ command, isPreview, mode }) => {
  const isLocalDev =
    command === 'serve' && isPreview === false && mode === 'development'

  return {
    plugins: [piston()],
    define: {
      'import.meta.PISTON_SHOP_DEV_ADMIN_OPEN':
        isLocalDev && process.env.ADMIN_OPEN !== 'false',
    },
  }
})
