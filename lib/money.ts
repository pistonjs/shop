import { type Currency } from './validation.js'

export function formatPrice(amountMinor: number, currency: Currency): string {
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency,
  }).format(amountMinor / 100)
}
