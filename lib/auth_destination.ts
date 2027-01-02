export function authPath(path: string, returnTo: string): string {
  return returnTo !== '/'
    ? `${path}?${new URLSearchParams({ return_to: returnTo })}`
    : path
}
