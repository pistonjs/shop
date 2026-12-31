export function isAdminOpen(env: Cloudflare.Env): boolean {
  if (env.ADMIN_OPEN !== undefined) {
    return env.ADMIN_OPEN === 'true'
  }

  return import.meta.env.DEV && import.meta.env.MODE !== 'test'
}
