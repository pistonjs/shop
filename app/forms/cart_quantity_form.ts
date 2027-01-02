import * as z from 'zod'
import { cartQuantityLimit, MAX_CART_QUANTITY } from '../../lib/validation.js'

export class CartQuantityForm extends ApplicationForm.fields({
  quantity: z
    .int()
    .min(1, 'Enter at least 1')
    .max(MAX_CART_QUANTITY, cartQuantityLimit),
}) {}
