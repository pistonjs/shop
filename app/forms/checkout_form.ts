import * as z from 'zod'
import { currencySchema } from '../../lib/validation.js'

export class CheckoutForm extends ApplicationForm.fields({
  totalPrice: z.int().min(0),
  currency: currencySchema,
  customerName: z.string().trim().min(1, 'Required').max(120),
  customerEmail: z.email().toLowerCase().max(160),
  shippingAddress: z
    .string()
    .trim()
    .min(5, 'Enter a full shipping address')
    .max(500),
}) {}
