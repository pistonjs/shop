export function AccountPage({
  stores,
}: {
  stores: readonly { name: string; slug: string; role: Membership['role'] }[]
}) {
  return (
    <ShopPage title="Your stores" signedIn>
      {stores.length === 0 ? (
        <p>You do not belong to any stores yet.</p>
      ) : (
        <ul>
          {stores.map(({ name, slug, role }) => (
            <li key={slug}>
              <a href={pathTo(AdminOrdersController, 'index', slug)}>
                {name} admin
              </a>{' '}
              ({role === 'owner' ? 'Owner' : 'Staff'}) ·{' '}
              <a href={pathTo(StoresController, 'show', slug)}>
                View storefront
              </a>
            </li>
          ))}
        </ul>
      )}
      <div class="actions-inline">
        <a
          class="btn btn-primary"
          href={pathTo(AccountStoresController, 'new')}
        >
          Create a store
        </a>
        <a href={pathTo(PasswordsController, 'edit')}>Change password</a>
      </div>
    </ShopPage>
  )
}
