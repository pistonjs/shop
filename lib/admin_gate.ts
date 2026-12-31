export function isAdminOpen(env: Cloudflare.Env): boolean {
  if (env.ADMIN_OPEN !== undefined) {
    return env.ADMIN_OPEN === 'true'
  }

  return import.meta.PISTON_SHOP_DEV_ADMIN_OPEN === true
}
