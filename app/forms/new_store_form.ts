import * as z from 'zod'
import {
  isSampleStoreSlug,
  reservedSampleSlugMessage,
} from '../../lib/sample_stores.js'
import { slugSchema } from '../../lib/validation.js'

export class NewStoreForm extends ApplicationForm.fields({
  name: z.string().trim().min(1, 'Required').max(80),
  slug: slugSchema
    .max(60)
    .refine((slug) => !isSampleStoreSlug(slug), reservedSampleSlugMessage),
}) {}
