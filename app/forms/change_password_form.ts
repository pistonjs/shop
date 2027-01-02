import * as z from 'zod'

export class ChangePasswordForm extends ApplicationForm.fields({
  currentPassword: z.string().min(1),
  password: z.string().min(1),
}) {}
