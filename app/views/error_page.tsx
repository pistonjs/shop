export function ErrorPage({
  status,
  message,
}: {
  status: number
  message: string
}) {
  return (
    <>
      <title>{status} — Piston shop</title>
      <header class="site-header">
        <div class="container site-header-inner">
          <a class="brand-link" href="/">
            Piston shop
          </a>
        </div>
      </header>
      <main id="main-content" class="container page-main">
        <h1>{message}</h1>
        <p class="muted">Status {status}</p>
        <p>
          <a href="/">All stores</a>
        </p>
      </main>
    </>
  )
}
