import * as z from 'zod'
import {
  currencySchema,
  hexColorSchema,
  slugSchema,
} from '../../lib/validation.js'

export class StoreSettingsForm extends ApplicationForm.fields({
  name: z.string().trim().min(1, 'Required').max(80),
  slug: slugSchema.max(60),
  tagline: z.string().trim().min(1, 'Required').max(160),
  currency: currencySchema,
  accentColor: hexColorSchema,
}) {}
