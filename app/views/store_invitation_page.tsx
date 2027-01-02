import { authPath } from '../../lib/auth_destination.js'

export function StoreInvitationPage({
  storeName,
  path,
  invitedEmail,
  userEmail,
}: {
  storeName: string
  path: string
  invitedEmail: string
  userEmail: string | undefined
}) {
  return (
    <ShopPage
      title={`Invitation to ${storeName}`}
      signedIn={userEmail !== undefined ? true : undefined}
    >
      <p>You are invited to join {storeName} as staff.</p>
      {userEmail && userEmail !== invitedEmail ? (
        <p>
          You are signed in as {userEmail}. Sign in or sign up as {invitedEmail}{' '}
          to accept this invitation.
        </p>
      ) : (
        <p>This invitation is for {invitedEmail}.</p>
      )}
      {userEmail === invitedEmail ? (
        <form action={path} method="post">
          <button class="btn btn-primary" type="submit">
            Accept invitation
          </button>
        </form>
      ) : (
        <div class="actions-inline">
          <a
            class="btn btn-primary"
            href={authPath(pathTo(SessionsController, 'new'), path)}
          >
            Sign in
          </a>
          <a href={authPath(pathTo(SignUpsController, 'new'), path)}>Sign up</a>
        </div>
      )}
    </ShopPage>
  )
}
