declare global {
  namespace Cloudflare {
    interface Env {
      ADMIN_OPEN?: string
    }
  }

  interface ImportMeta {
    readonly PISTON_SHOP_DEV_ADMIN_OPEN?: boolean
  }
}

export {}
