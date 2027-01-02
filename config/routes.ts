import { isAdminOpen } from '../lib/admin_gate.js'

export default routes((r) => {
  r.root(StoresController, 'index')

  r.scope('/stores/:slug', (r) => {
    r.inside(
      Store,
      (c) => Store.findBy({ slug: c.req.param('slug') }),
      (r) => {
        r.get('/', StoresController, 'show')
        r.get('/products/:productSlug', ProductsController, 'show')
        r.get('/cart', CartsController, 'show')
        r.post('/cart/items', CartItemsController, 'create')
        r.patch('/cart/items/:id', CartItemsController, 'update')
        r.delete('/cart/items/:id', CartItemsController, 'destroy')
        r.get('/checkout', CheckoutsController, 'new')
        r.post('/checkout', CheckoutsController, 'create')
        r.get('/orders/:token', OrdersController, 'show')
      },
    )
  })

  r.scope('/admin/:store', (r) => {
    // Reject requests before the router looks up the store in D1.
    r.use((c, next) => {
      if (!isAdminOpen(c.env)) throw new RouteNotFound()
      return next()
    })
    r.inside(
      Store,
      (c) => Store.findBy({ slug: c.req.param('store') }),
      (r) => {
        r.get('/', AdminOrdersController, 'index')
        r.get('/orders/:id', AdminOrdersController, 'show')
        r.patch('/orders/:id', AdminOrdersController, 'update')

        r.get('/products', AdminProductsController, 'index')
        r.get('/products/new', AdminProductsController, 'new')
        r.post('/products', AdminProductsController, 'create')
        r.get('/products/:id/edit', AdminProductsController, 'edit')
        r.patch('/products/:id', AdminProductsController, 'update')
        r.post('/products/:id/archive', AdminProductsController, 'archive')
        r.post('/products/:id/restore', AdminProductsController, 'restore')

        r.get('/categories', AdminCategoriesController, 'index')
        r.get('/categories/new', AdminCategoriesController, 'new')
        r.post('/categories', AdminCategoriesController, 'create')
        r.get('/categories/:id/edit', AdminCategoriesController, 'edit')
        r.patch('/categories/:id', AdminCategoriesController, 'update')
        r.delete('/categories/:id', AdminCategoriesController, 'destroy')

        r.get('/settings', AdminSettingsController, 'edit')
        r.patch('/settings', AdminSettingsController, 'update')
      },
    )
  })
})
