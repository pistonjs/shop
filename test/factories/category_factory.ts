export const CategoryFactory = factory(Category, async ({ index, values }) => ({
  storeId: values.storeId ?? (await StoreFactory.create()).id,
  name: `Category ${index}`,
  slug: `category-${index}`,
}))
