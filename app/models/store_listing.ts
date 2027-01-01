import * as z from 'zod'
import { patternMotifSchema } from '../../lib/patterns.js'
import {
  type Currency,
  currencySchema,
  hexColorSchema,
  slugSchema,
} from '../../lib/validation.js'

const samplePatternSchema = z.object({
  id: z.int(),
  patternMotif: patternMotifSchema,
  patternColor1: hexColorSchema,
  patternColor2: hexColorSchema,
  patternColor3: hexColorSchema.nullable(),
  patternColor4: hexColorSchema.nullable(),
  patternScale: z.int(),
  patternRotation: z.int(),
})

export type SamplePattern = z.infer<typeof samplePatternSchema>

const samplePatternsSchema = z.array(samplePatternSchema).max(3)

export class StoreListing extends ApplicationModel.fields({
  objectId: string().required().unique(),
  slug: string().required().unique().max(60).check(slugSchema),
  name: string().required().max(80),
  tagline: string().required().max(160),
  currency: string().required().check(currencySchema),
  accentColor: string().required().check(hexColorSchema),
  productCount: integer().required().min(0).default(0),
  samplePatterns: text().required().default('[]'),
}) {
  get samples(): readonly SamplePattern[] {
    try {
      const parsed = samplePatternsSchema.safeParse(
        JSON.parse(this.samplePatterns),
      )
      return parsed.success ? parsed.data : []
    } catch {
      return []
    }
  }

  static async upsertForStore(values: {
    objectId: string
    slug: string
    name: string
    tagline: string
    currency: Currency
    accentColor: string
    productCount: number
    samples: readonly SamplePattern[]
  }): Promise<void> {
    const { objectId, samples, ...listing } = values
    const fields = {
      ...listing,
      samplePatterns: JSON.stringify(samples.slice(0, 3)),
      updatedAt: new Date(),
    }

    await db()
      .insert(this.table)
      .values({ ...fields, objectId, createdAt: fields.updatedAt })
      .onConflictDoUpdate({ target: this.table.objectId, set: fields })
  }
}
