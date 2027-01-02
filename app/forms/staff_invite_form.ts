import { emailSchema } from '../../lib/validation.js'

export class StaffInviteForm extends ApplicationForm.fields({
  email: emailSchema,
}) {}
