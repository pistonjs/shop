import * as z from 'zod'
import { cartQuantityLimit } from '../forms/cart_quantity_form.js'
import { readCartToken, writeCartToken } from '../../lib/cart_cookie.js'
import { MAX_CART_QUANTITY } from '../../lib/validation.js'

const addItemSchema = z.object({ productId: z.int().min(1) })

function checkQuantity(product: Product, quantity: number): void {
  if (quantity > MAX_CART_QUANTITY) {
    throw new InvalidInput({ quantity: [cartQuantityLimit] })
  }

  if (product.status !== 'active') {
    throw new InvalidInput({
      quantity: [`${product.name} is no longer available.`],
    })
  }

  if (quantity > product.stock) {
    const message =
      product.stock === 0
        ? `${product.name} is out of stock.`
        : `Only ${product.stock} in stock for ${product.name}.`
    throw new InvalidInput({ quantity: [message] })
  }
}

export class CartItemsController extends ApplicationController {
  async create() {
    const store = await StoreProfile.forSlug(this.params.slug)
    const { productId } = await this.params.parse(addItemSchema)
    const product = await Product.active().include('category').find(productId)

    try {
      const { quantity } = await this.params.parse(CartQuantityForm)
      const { cartToken } = await Store.get(store.objectId).addCartItem({
        cartToken: readCartToken(this.c, store.objectId),
        productId,
        quantity,
      })
      if (cartToken) writeCartToken(this.c, store.objectId, cartToken)
    } catch (error) {
      if (!(error instanceof InvalidInput) || !this.wantsHtml) throw error

      const cart = await Cart.loadOpen(readCartToken(this.c, store.objectId))

      return this.render(
        ProductsShow,
        {
          store,
          product,
          cartCount: cart.itemCount,
          quantityForm: this.form(CartQuantityForm, error),
        },
        { status: 422 },
      )
    }

    return this.redirect(pathTo(CartsController, 'show', store.slug))
  }

  async update() {
    const store = await StoreProfile.forSlug(this.params.slug)
    const cart = await Cart.findOpenByToken(
      readCartToken(this.c, store.objectId),
    )

    if (!cart) {
      throw new RecordNotFound('CartItem', this.params.id)
    }

    const item = await CartItem.where({ cartId: cart.id })
      .include('product')
      .find(this.params.id)

    try {
      const { quantity } = await this.params.parse(CartQuantityForm)
      checkQuantity(item.product, quantity)
      await item.update({ quantity })
    } catch (error) {
      if (!(error instanceof InvalidInput) || !this.wantsHtml) throw error

      return this.render(
        CartsShow,
        {
          store,
          cart: await Cart.loadOpen(readCartToken(this.c, store.objectId)),
          rejectedItem: {
            id: item.id,
            form: this.form(CartQuantityForm, error),
          },
        },
        { status: 422 },
      )
    }

    return this.redirect(pathTo(CartsController, 'show', store.slug))
  }

  async destroy() {
    const store = await StoreProfile.forSlug(this.params.slug)
    const cart = await Cart.findOpenByToken(
      readCartToken(this.c, store.objectId),
    )

    if (!cart) {
      throw new RecordNotFound('CartItem', this.params.id)
    }

    const item = await CartItem.where({ cartId: cart.id }).find(this.params.id)
    await item.destroy()

    return this.redirect(pathTo(CartsController, 'show', store.slug))
  }
}
