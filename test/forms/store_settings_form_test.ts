import { expect, test } from 'vitest'

test('validates and normalizes store settings form input', () => {
  const valid = StoreSettingsForm['~schema'].parse({
    name: '  Quarrel Studio  ',
    slug: '  Quarrel-Studio  ',
    tagline: '  Glazed ceramic tiles.  ',
    currency: 'EUR',
    accentColor: '#1D4E4F',
  })

  const form = new StoreSettingsForm(valid)
  expect(form).toMatchObject({
    name: 'Quarrel Studio',
    slug: 'quarrel-studio',
    tagline: 'Glazed ceramic tiles.',
    currency: 'EUR',
    accentColor: '#1d4e4f',
  })

  expect(
    StoreSettingsForm['~schema'].safeParse({ ...valid, slug: 'bad slug!' })
      .success,
  ).toBe(false)
  expect(
    StoreSettingsForm['~schema'].safeParse({ ...valid, accentColor: 'red' })
      .success,
  ).toBe(false)
})
