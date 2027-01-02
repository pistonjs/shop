import { ownedStoreLimitMessage } from '../models/user.js'

export function AccountPage({
  email,
  stores,
  canCreateStore,
  passwordChanged,
}: {
  email: string
  stores: readonly { name: string; slug: string; role: Membership['role'] }[]
  canCreateStore: boolean
  passwordChanged: boolean
}) {
  return (
    <ShopPage title="Your stores" signedIn accountCurrent>
      {passwordChanged && (
        <p class="notice" role="status">
          Your password has been changed. Other browsers have been signed out.
        </p>
      )}
      <p>Signed in as {email}.</p>
      {stores.length === 0 ? (
        <div class="empty-state">
          <p>You do not belong to any stores yet.</p>
        </div>
      ) : (
        <div class="table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th scope="col">Store</th>
                <th scope="col">Role</th>
                <th scope="col">Storefront</th>
              </tr>
            </thead>
            <tbody>
              {stores.map(({ name, slug, role }) => (
                <tr key={slug}>
                  <td>
                    <a href={pathTo(AdminOrdersController, 'index', slug)}>
                      {name} admin
                    </a>
                  </td>
                  <td>
                    <span class="status-badge">
                      {role === 'owner' ? 'Owner' : 'Staff'}
                    </span>
                  </td>
                  <td>
                    <a href={pathTo(StoresController, 'show', slug)}>
                      View {name}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div class="actions-inline account-actions">
        {canCreateStore ? (
          <a
            class="btn btn-primary"
            href={pathTo(AccountStoresController, 'new')}
          >
            Create a store
          </a>
        ) : (
          <span>{ownedStoreLimitMessage}</span>
        )}
        <a href={pathTo(PasswordsController, 'edit')}>Change password</a>
      </div>
    </ShopPage>
  )
}
