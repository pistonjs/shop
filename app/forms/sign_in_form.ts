import * as z from 'zod'
import { emailSchema } from '../../lib/validation.js'

export class SignInForm extends ApplicationForm.fields({
  email: emailSchema,
  password: z.string().min(1),
}) {}
