export default routes((r) => {
  r.root(StoresController, 'index')

  r.get('/stores/:slug', StoresController, 'show')
  r.get('/stores/:slug/products/:productSlug', ProductsController, 'show')
  r.get('/stores/:slug/cart', CartsController, 'show')
  r.post('/stores/:slug/cart/items', CartItemsController, 'create')
  r.patch('/stores/:slug/cart/items/:id', CartItemsController, 'update')
  r.delete('/stores/:slug/cart/items/:id', CartItemsController, 'destroy')
  r.get('/stores/:slug/checkout', CheckoutsController, 'new')
  r.post('/stores/:slug/checkout', CheckoutsController, 'create')
  r.get('/stores/:slug/orders/:token', OrdersController, 'show')

  r.get('/admin/:store', AdminOrdersController, 'index')
  r.get('/admin/:store/orders/:id', AdminOrdersController, 'show')
  r.patch('/admin/:store/orders/:id', AdminOrdersController, 'update')

  r.get('/admin/:store/products', AdminProductsController, 'index')
  r.get('/admin/:store/products/new', AdminProductsController, 'new')
  r.post('/admin/:store/products', AdminProductsController, 'create')
  r.get('/admin/:store/products/:id/edit', AdminProductsController, 'edit')
  r.patch('/admin/:store/products/:id', AdminProductsController, 'update')
  r.post(
    '/admin/:store/products/:id/archive',
    AdminProductsController,
    'archive',
  )
  r.post(
    '/admin/:store/products/:id/restore',
    AdminProductsController,
    'restore',
  )

  r.get('/admin/:store/categories', AdminCategoriesController, 'index')
  r.get('/admin/:store/categories/new', AdminCategoriesController, 'new')
  r.post('/admin/:store/categories', AdminCategoriesController, 'create')
  r.get('/admin/:store/categories/:id/edit', AdminCategoriesController, 'edit')
  r.patch('/admin/:store/categories/:id', AdminCategoriesController, 'update')
  r.delete('/admin/:store/categories/:id', AdminCategoriesController, 'destroy')

  r.get('/admin/:store/settings', AdminSettingsController, 'edit')
  r.patch('/admin/:store/settings', AdminSettingsController, 'update')
})
