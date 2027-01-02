export function AdminMembersPage({
  store,
  slug,
  isOwner,
  members,
  invitations,
  form,
}: {
  store: StoreProfile
  slug: string
  isOwner: boolean
  members: readonly { id: number; email: string; role: Membership['role'] }[]
  invitations: readonly { id: number; email: string; link: string }[]
  form: Form<StaffInviteForm>
}) {
  return (
    <AdminShell store={store} slug={slug} isOwner={isOwner} active="members">
      <title>Members | {store.name} admin</title>
      <h1>Members</h1>
      <div class="table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th scope="col">Email</th>
              <th scope="col">Role</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {members.map(({ id, email, role }) => (
              <tr key={id}>
                <td>{email}</td>
                <td>{role === 'owner' ? 'Owner' : 'Staff'}</td>
                <td>
                  {role === 'staff' && (
                    <form
                      action={pathTo(
                        AdminMembersController,
                        'destroy',
                        slug,
                        id,
                      )}
                      method="post"
                    >
                      <input type="hidden" name="_method" value="DELETE" />
                      <button
                        class="btn btn-small btn-danger"
                        type="submit"
                        aria-label={`Remove ${email}`}
                      >
                        Remove
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section class="members-section">
        <h2>Invite staff</h2>
        <p>
          Copy the invitation link and send it yourself. It expires after 7
          days.
        </p>
        <form
          class="form-stack"
          action={pathTo(AdminInvitationsController, 'invite', slug)}
          method="post"
        >
          <p {...form.error('base')} class="alert-error" role="alert" />
          <div class="field">
            <label {...form.label('email')}>Email</label>
            <input {...form.input('email')} type="email" />
            <p {...form.error('email')} class="field-error" role="alert" />
          </div>
          <div>
            <button class="btn btn-primary" type="submit">
              Create invitation
            </button>
          </div>
        </form>
      </section>

      <section class="members-section">
        <h2>Open invitations</h2>
        {invitations.length === 0 ? (
          <p>There are no open invitations.</p>
        ) : (
          <ul class="invitation-list" role="list">
            {invitations.map(({ id, email, link }) => (
              <li key={id}>
                <form
                  class="form-stack"
                  action={pathTo(
                    AdminInvitationsController,
                    'cancel',
                    slug,
                    id,
                  )}
                  method="post"
                >
                  <input type="hidden" name="_method" value="DELETE" />
                  <div class="field">
                    <label for={`invitation-${id}`}>Link for {email}</label>
                    <input
                      id={`invitation-${id}`}
                      type="text"
                      value={link}
                      readonly
                    />
                  </div>
                  <div>
                    <button
                      class="btn btn-small btn-danger"
                      type="submit"
                      aria-label={`Cancel invitation for ${email}`}
                    >
                      Cancel invitation
                    </button>
                  </div>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AdminShell>
  )
}
