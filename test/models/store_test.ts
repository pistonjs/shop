import { expect, test } from 'vitest'

test('creates a valid store and enforces unique slugs', async () => {
  const store = await StoreFactory.create({
    name: 'Quarrel',
    slug: 'quarrel',
    currency: 'EUR',
    accentColor: '#1D4E4F',
  })

  expect(store.accentColor).toBe('#1d4e4f')
  expect(await Store.findBySlug('quarrel')).toMatchObject({ id: store.id })

  await expect(StoreFactory.create({ slug: 'quarrel' })).rejects.toMatchObject({
    name: 'RecordInvalid',
    errors: { slug: ['Already taken'] },
  })
})

test('rejects invalid accent colours and unsupported currencies', async () => {
  await expect(
    StoreFactory.create({ accentColor: 'red; background:url(x)' }),
  ).rejects.toThrow(RecordInvalid)

  await expect(
    StoreFactory.create({ currency: 'JPY' as 'USD' }),
  ).rejects.toThrow(RecordInvalid)
})
