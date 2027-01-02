export function AccountLinks({ signedIn }: { signedIn: boolean }) {
  return signedIn ? (
    <>
      <a href={pathTo(AccountsController, 'show')}>Your stores</a>
      <form action={pathTo(SessionsController, 'destroy')} method="post">
        <input type="hidden" name="_method" value="DELETE" />
        <button class="btn btn-small" type="submit">
          Sign out
        </button>
      </form>
    </>
  ) : (
    <a href={pathTo(SessionsController, 'new')}>Sign in</a>
  )
}
