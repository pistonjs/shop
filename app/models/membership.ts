import * as z from 'zod'

const roles = z.enum(['owner', 'staff'])

export class Membership extends ApplicationModel.fields({
  user: belongsTo(() => User).required(),
  objectId: string().required(),
  role: string().required().check(roles),
}) {}
