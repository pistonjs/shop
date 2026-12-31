import * as z from 'zod'

export class CheckoutForm extends ApplicationForm.fields({
  customerName: z.string().trim().min(1, 'Required').max(120),
  customerEmail: z.email().toLowerCase().max(160),
  shippingAddress: z
    .string()
    .trim()
    .min(5, 'Enter a full shipping address')
    .max(500),
}) {}
