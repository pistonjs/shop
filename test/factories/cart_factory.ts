import { generateToken } from '../../lib/validation.js'

export const CartFactory = factory(Cart, async ({ values }) => ({
  storeId: values.storeId ?? (await StoreFactory.create()).id,
  token: generateToken(),
}))
