/// <reference types="vite/client" />

declare global {
  namespace Cloudflare {
    interface Env {
      ADMIN_OPEN?: string
    }
  }
}

export {}
