export const CategoryFactory = factory(Category, ({ index }) => ({
  name: `Category ${index}`,
  slug: `category-${index}`,
}))
