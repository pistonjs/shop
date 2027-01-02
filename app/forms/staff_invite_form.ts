import { invitationEmail } from '../models/invitation.js'

export class StaffInviteForm extends ApplicationForm.fields({
  email: invitationEmail,
}) {}
