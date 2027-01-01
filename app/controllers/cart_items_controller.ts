import * as z from 'zod'
import { readCartToken, writeCartToken } from '../../lib/cart_cookie.js'

const addItemSchema = z.object({ productId: z.int().min(1) })

export class CartItemsController extends ApplicationController {
  async create() {
    const slug = this.params.slug
    const cartToken = readCartToken(this.c, Store.current().id)
    const { productId } = await this.params.parse(addItemSchema)
    const product = await Product.active().include('category').find(productId)

    try {
      const { quantity } = await this.params.parse(CartQuantityForm)
      const cart = await Cart.add(productId, quantity, cartToken)
      if (cart.token !== cartToken) {
        writeCartToken(this.c, Store.current().id, cart.token)
      }
    } catch (error) {
      if (!(error instanceof InvalidInput) || !this.wantsHtml) throw error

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
    const slug = this.params.slug
    const cartToken = readCartToken(this.c, Store.current().id)
    const cart = await Cart.findOpenByToken(cartToken)

    if (!cart) {
      throw new RecordNotFound('CartItem', this.params.id)
    }

    const item = await CartItem.where({ cartId: cart.id })
      .include('product')
      .find(this.params.id)

    try {
      const { quantity } = await this.params.parse(CartQuantityForm)
      CartItem.checkQuantity(item.product, quantity)
      await item.update({ quantity })
    } catch (error) {
      if (!(error instanceof InvalidInput) || !this.wantsHtml) throw error

      return this.render(
        CartsShow,
        {
          store: await StoreProfile.current(),
          slug,
          cart: await Cart.loadOpen(cartToken),
          rejectedItem: {
            id: item.id,
            form: this.form(CartQuantityForm, error),
          },
        },
        { status: 422 },
      )
    }

    return this.redirect(pathTo(CartsController, 'show', slug))
  }

  async destroy() {
    const slug = this.params.slug
    const cartToken = readCartToken(this.c, Store.current().id)
    const cart = await Cart.findOpenByToken(cartToken)

    if (!cart) {
      throw new RecordNotFound('CartItem', this.params.id)
    }

    const item = await CartItem.where({ cartId: cart.id }).find(this.params.id)
    await item.destroy()

    return this.redirect(pathTo(CartsController, 'show', slug))
  }
}
