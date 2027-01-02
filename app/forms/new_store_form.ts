import * as z from 'zod'
import { slugSchema } from '../../lib/validation.js'

export class NewStoreForm extends ApplicationForm.fields({
  name: z.string().trim().min(1, 'Required').max(80),
  slug: slugSchema.max(60),
}) {}
