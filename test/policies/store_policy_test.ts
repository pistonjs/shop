import { expect, test } from 'vitest'
import { createStore } from '../support/store_helper.js'

test('only the owner of a store manages it', async () => {
  const { id: objectId } = await createStore()
  const owner = await UserFactory.create()
  const staff = await UserFactory.create()
  const ownership = await MembershipFactory.create({
    objectId,
    userId: owner.id,
    role: 'owner',
  })
  const employment = await MembershipFactory.create({
    objectId,
    userId: staff.id,
    role: 'staff',
  })

  expect(new StorePolicy(owner).manage(ownership)).toBe(true)
  expect(new StorePolicy(staff).manage(employment)).toBe(false)
  expect(new StorePolicy(staff).manage(ownership)).toBe(false)
})
