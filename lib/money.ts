import { CURRENCIES, type Currency } from './validation.js'

const validCurrencies = new Set<string>(CURRENCIES)

export function formatPrice(amountMinor: number, currency: string): string {
  const safeCurrency: Currency = validCurrencies.has(currency)
    ? (currency as Currency)
    : 'USD'

  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency: safeCurrency,
  }).format(amountMinor / 100)
}
