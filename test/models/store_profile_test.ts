import { expect, test } from 'vitest'
import { createStore } from '../support/store_helper.js'

test('StoreProfile normalizes accent colour and rejects invalid settings', async () => {
  const store = await createStore({
    name: 'Quarrel',
    slug: 'quarrel',
    currency: 'EUR',
    accentColor: '#1D4E4F',
  })

  expect(store.accentColor).toBe('#1d4e4f')

  await runInObject(Store, store.id, async () => {
    const profile = await StoreProfile.current()

    await expect(
      profile.update({ accentColor: 'red; background:url(x)' }),
    ).rejects.toThrow(RecordInvalid)

    await expect(profile.update({ currency: 'JPY' as 'USD' })).rejects.toThrow(
      RecordInvalid,
    )
  })
})
