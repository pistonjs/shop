import * as z from 'zod'
import { cartQuantityLimit } from '../forms/cart_quantity_form.js'
import { writeCartToken } from '../../lib/cart_cookie.js'
import { findOpenStoreCart, loadStoreCart } from '../../lib/cart_store.js'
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
    const store = await Store.findBySlug(this.params.slug)
    const { productId } = await this.params.parse(addItemSchema)

    const product = await Product.activeForStore(store.id)
      .include('category')
      .find(productId)

    try {
      const { quantity } = await this.params.parse(CartQuantityForm)
      const cart = await findOpenStoreCart(this.c, store.id)
      const existing = cart
        ? await CartItem.where({ cartId: cart.id, productId }).first()
        : null

      checkQuantity(product, (existing?.quantity ?? 0) + quantity)

      const destination =
        cart ??
        (await Cart.create({ storeId: store.id, token: crypto.randomUUID() }))
      await CartItem.addQuantity(destination.id, productId, quantity)
      if (!cart) writeCartToken(this.c, store.id, destination.token)
    } catch (error) {
      if (!(error instanceof InvalidInput) || !this.wantsHtml) throw error

      const cart = await loadStoreCart(this.c, store)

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
    const store = await Store.findBySlug(this.params.slug)
    const cart = await findOpenStoreCart(this.c, store.id)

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
          cart: await loadStoreCart(this.c, store),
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
    const store = await Store.findBySlug(this.params.slug)
    const cart = await findOpenStoreCart(this.c, store.id)

    if (!cart) {
      throw new RecordNotFound('CartItem', this.params.id)
    }

    const item = await CartItem.where({ cartId: cart.id }).find(this.params.id)
    await item.destroy()

    return this.redirect(pathTo(CartsController, 'show', store.slug))
  }
}
