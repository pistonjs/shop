export class Cart extends ApplicationModel.fields({
  store: belongsTo(() => Store).required(),
  token: string().required().unique().hidden(),
}) {
  items = hasMany(() => CartItem, { onDelete: 'delete' })
}
