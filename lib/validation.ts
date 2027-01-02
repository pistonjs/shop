import * as z from 'zod'

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD'] as const
export type Currency = (typeof CURRENCIES)[number]

export const MAX_CART_QUANTITY = 99
export const cartQuantityLimit = `Maximum ${MAX_CART_QUANTITY} per item`

export const PRODUCT_STATUSES = ['draft', 'active', 'archived'] as const
export type ProductStatus = (typeof PRODUCT_STATUSES)[number]

export const ORDER_STATUSES = ['new', 'packed', 'shipped', 'cancelled'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const emailSchema = z.email().max(254).toLowerCase()

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    'Use lowercase letters, numbers and hyphens',
  )

export const hexColorSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^#[0-9a-f]{6}$/, 'Use a six-digit hex colour such as #1d4e4f')

export const currencySchema = z.enum(CURRENCIES)
export const productStatusSchema = z.enum(PRODUCT_STATUSES)
export const orderStatusSchema = z.enum(ORDER_STATUSES)
