import * as z from 'zod'

export class SignInForm extends ApplicationForm.fields({
  email: z.email().toLowerCase(),
  password: z.string().min(1),
}) {}
