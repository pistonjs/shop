import { type Child } from 'hono/jsx'
import { APP_STYLES } from '../../lib/styles.js'

export function ApplicationLayout({ children }: { children: Child }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>{APP_STYLES}</style>
      </head>
      <body>
        <a class="skip-link" href="#main-content">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  )
}
