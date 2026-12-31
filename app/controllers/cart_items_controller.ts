import * as z from 'zod'
import { isAdminOpen } from '../../lib/admin_gate.js'
import { findOrCreateStoreCart, loadStoreCart } from '../../lib/cart_store.js'

const addItemSchema = z.object({
  productId: z.int().min(1),
  quantity: z.int().min(1, 'Enter at least 1').max(99, 'Maximum 99 per item'),
})

const updateItemSchema = z.object({
  quantity: z.int().min(1, 'Enter at least 1').max(99, 'Maximum 99 per item'),
})

export class CartItemsController extends ApplicationController {
  async create() {
    const store = await Store.findBySlug(this.params.slug)
    const input = await this.params.parse(addItemSchema)

    const product = await Product.where({
      id: input.productId,
      storeId: store.id,
      status: 'active',
    })
      .include('category')
      .first()

    if (!product) {
      throw new RecordNotFound('Product', input.productId)
    }

    const cart = await findOrCreateStoreCart(this.c, store)

    const existing = await CartItem.where({
      cartId: cart.id,
      productId: product.id,
    }).first()

    const nextQuantity = (existing?.quantity ?? 0) + input.quantity

    if (product.stock === 0 || nextQuantity > product.stock) {
      const loaded = await loadStoreCart(this.c, store)
      const errorMessage =
        product.stock === 0
          ? `${product.name} is out of stock.`
          : `Only ${product.stock} in stock for ${product.name}.`

      return this.render(
        ProductsShow,
        {
          store,
          product,
          cartCount: loaded.itemCount,
          adminOpen: isAdminOpen(this.c.env),
          errorMessage,
          submittedQuantity: String(input.quantity),
        },
        { status: 422 },
      )
    }

    if (existing) {
      await existing.update({ quantity: nextQuantity })
    } else {
      await CartItem.create({
        cartId: cart.id,
        productId: product.id,
        quantity: nextQuantity,
      })
    }

    return this.redirect(pathTo(CartsController, 'show', store.slug))
  }

  async update() {
    const store = await Store.findBySlug(this.params.slug)
    const loaded = await loadStoreCart(this.c, store)

    if (!loaded.cart) {
      throw new RecordNotFound('CartItem', this.params.id)
    }

    const item = await CartItem.where({ cartId: loaded.cart.id })
      .include('product')
      .find(this.params.id)

    const input = await this.params.parse(updateItemSchema)

    if (item.product.stock < input.quantity) {
      return this.render(
        CartsShow,
        {
          store,
          cart: loaded,
          adminOpen: isAdminOpen(this.c.env),
          errorMessage:
            item.product.stock === 0
              ? `${item.product.name} is out of stock.`
              : `Only ${item.product.stock} in stock for ${item.product.name}.`,
        },
        { status: 422 },
      )
    }

    await item.update({ quantity: input.quantity })

    return this.redirect(pathTo(CartsController, 'show', store.slug))
  }

  async destroy() {
    const store = await Store.findBySlug(this.params.slug)
    const loaded = await loadStoreCart(this.c, store)

    if (!loaded.cart) {
      throw new RecordNotFound('CartItem', this.params.id)
    }

    const item = await CartItem.where({ cartId: loaded.cart.id }).find(
      this.params.id,
    )
    await item.destroy()

    return this.redirect(pathTo(CartsController, 'show', store.slug))
  }
}
