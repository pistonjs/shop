import { type MiddlewareHandler } from 'hono'

const noStore: MiddlewareHandler = async (c, next) => {
  await next()
  c.header('Cache-Control', 'no-store')
}

export default routes((r) => {
  r.root(StoresController, 'index')
  r.use('/account/*', noStore)
  r.use('/password', noStore)
  r.use('/sign-out', noStore)
  r.get('/account', AccountsController, 'show')
  r.get('/account/stores/new', AccountStoresController, 'new')
  r.post('/account/stores', AccountStoresController, 'create')

  r.scope('/invitations/:token', (r) => {
    r.use('/', noStore, async (c, next) => {
      await next()
      c.header('Referrer-Policy', 'no-referrer')
    })
    r.get('/', InvitationsController, 'show')
    r.post('/', InvitationsController, 'accept')
  })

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
    r.use(noStore)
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

        r.get('/members', AdminMembersController, 'index')
        r.delete('/members/:id', AdminMembersController, 'destroy')
        r.post('/members/invitations', AdminInvitationsController, 'invite')
        r.delete(
          '/members/invitations/:id',
          AdminInvitationsController,
          'cancel',
        )
      },
    )
  })
  r.get('/sign-in', SessionsController, 'new')
  r.post('/sign-in', SessionsController, 'create')
  r.delete('/sign-out', SessionsController, 'destroy')
  r.get('/password', PasswordsController, 'edit')
  r.patch('/password', PasswordsController, 'update')
  r.get('/sign-up', SignUpsController, 'new')
  r.post('/sign-up', SignUpsController, 'create')
})
