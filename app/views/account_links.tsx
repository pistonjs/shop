export function AccountLinks({
  signedIn,
  current = false,
}: {
  signedIn: boolean
  current?: boolean | undefined
}) {
  return signedIn ? (
    <>
      <a
        href={pathTo(AccountsController, 'show')}
        aria-current={current ? 'page' : undefined}
      >
        Your stores
      </a>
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
