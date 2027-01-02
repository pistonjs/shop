import * as z from 'zod'
import { readCartToken, writeCartToken } from '../../lib/cart_cookie.js'

const addItemSchema = z.object({ productId: z.int().min(1) })

export class CartItemsController extends StorefrontController {
  static before: Before<CartItemsController> = [
    [StorefrontController.limitShopping, { only: ['create'] }],
  ]

  async create() {
    const slug = this.params.slug
    const cartToken = readCartToken(this.c, Store.current().id)
    const { productId } = await this.params.parse(addItemSchema)

    try {
      const { quantity } = await this.params.parse(CartQuantityForm)
      const cart = await Cart.add(productId, quantity, cartToken)
      if (cart.token !== cartToken) {
        writeCartToken(this.c, Store.current().id, cart.token)
      }
    } catch (error) {
      if (!(error instanceof InvalidInput) || !this.wantsHtml) throw error

      const product = await Product.active().include('category').find(productId)
      const cart = await Cart.loadOpen(cartToken)

      return this.render(
        ProductsShow,
        {
          store: await StoreProfile.current(),
          slug,
          product,
          cartCount: cart.itemCount,
          quantityForm: this.form(CartQuantityForm, error),
        },
        { status: 422 },
      )
    }

    return this.redirect(pathTo(CartsController, 'show', slug))
  }

  async update() {
    const { slug, id } = this.params
    const cartToken = readCartToken(this.c, Store.current().id)

    try {
      const { quantity } = await this.params.parse(CartQuantityForm)
      await Cart.updateItem(id, quantity, cartToken)
    } catch (error) {
      if (!(error instanceof InvalidInput) || !this.wantsHtml) throw error

      return this.render(
        CartsShow,
        {
          store: await StoreProfile.current(),
          slug,
          cart: await Cart.loadOpen(cartToken),
          rejectedItem: {
            id: Number(id),
            form: this.form(CartQuantityForm, error),
          },
        },
        { status: 422 },
      )
    }

    return this.redirect(pathTo(CartsController, 'show', slug))
  }

  async destroy() {
    const { slug, id } = this.params
    const cartToken = readCartToken(this.c, Store.current().id)
    await Cart.removeItem(id, cartToken)

    return this.redirect(pathTo(CartsController, 'show', slug))
  }
}
