const quarrel = await Store.create({
  name: 'Quarrel',
  slug: 'quarrel',
  tagline: 'Glazed ceramic tiles for floors, walls and courtyards.',
  currency: 'EUR',
  accentColor: '#1d4e4f',
})

const qFloor = await Category.create({
  storeId: quarrel.id,
  name: 'Floor tiles',
  slug: 'floor-tiles',
})

const qWall = await Category.create({
  storeId: quarrel.id,
  name: 'Wall tiles',
  slug: 'wall-tiles',
})

const qBorder = await Category.create({
  storeId: quarrel.id,
  name: 'Border strips',
  slug: 'border-strips',
})

const qCourtyard = await Category.create({
  storeId: quarrel.id,
  name: 'Courtyard',
  slug: 'courtyard',
})

const ochreLozenge = await Product.create({
  storeId: quarrel.id,
  categoryId: qFloor.id,
  name: 'Ochre Lozenge',
  slug: 'ochre-lozenge',
  description:
    'Hand-pressed terracotta body with satin ochre and slate diamond glazes. Sold per square metre box.',
  price: 4800,
  stock: 24,
  status: 'active',
  patternMotif: 'quarrel',
  patternColor1: '#f2eadf',
  patternColor2: '#b55d2c',
  patternColor3: '#384745',
  patternColor4: '#d9a441',
  patternScale: 68,
  patternRotation: 0,
})

const slateHerringbone = await Product.create({
  storeId: quarrel.id,
  categoryId: qFloor.id,
  name: 'Slate Herringbone',
  slug: 'slate-herringbone',
  description:
    'Dense stoneware strips laid in a tight interlocking weave for hallways and kitchens. Sold per box.',
  price: 5400,
  stock: 18,
  status: 'active',
  patternMotif: 'herringbone',
  patternColor1: '#e8eaec',
  patternColor2: '#33414a',
  patternColor3: '#7c8b95',
  patternColor4: '#4c5c66',
  patternScale: 56,
  patternRotation: 0,
})

await Product.create({
  storeId: quarrel.id,
  categoryId: qWall.id,
  name: 'Cobalt Fan',
  slug: 'cobalt-fan',
  description:
    'High-gloss overlapping ceramic scales in mineral cobalt and pale blue. Suitable for wet rooms.',
  price: 6200,
  stock: 15,
  status: 'active',
  patternMotif: 'scallop',
  patternColor1: '#f4f6f8',
  patternColor2: '#1e4477',
  patternColor3: '#89a9cc',
  patternColor4: '#d7e2ec',
  patternScale: 60,
  patternRotation: 0,
})

await Product.create({
  storeId: quarrel.id,
  categoryId: qCourtyard.id,
  name: 'Alhambra Star',
  slug: 'alhambra-star',
  description:
    'Frost-proof star and cross porcelain tiles glazed in deep pine and kiln rust for sheltered terraces.',
  price: 7800,
  stock: 12,
  status: 'active',
  patternMotif: 'star_cross',
  patternColor1: '#ede7dc',
  patternColor2: '#235347',
  patternColor3: '#c46d3b',
  patternColor4: '#1e2d2f',
  patternScale: 76,
  patternRotation: 0,
})

await Product.create({
  storeId: quarrel.id,
  categoryId: qFloor.id,
  name: 'Limestone Checker',
  slug: 'limestone-checker',
  description:
    'Matte unglazed quarry squares rotated on the diagonal for quiet entry floors.',
  price: 4200,
  stock: 32,
  status: 'active',
  patternMotif: 'checker',
  patternColor1: '#f0ece4',
  patternColor2: '#5a564f',
  patternColor3: '#c9c1b2',
  patternColor4: '#3b3833',
  patternScale: 64,
  patternRotation: 45,
})

await Product.create({
  storeId: quarrel.id,
  categoryId: qCourtyard.id,
  name: 'Kiln Terrazzo',
  slug: 'kiln-terrazzo',
  description:
    'Crushed stoneware aggregate cast in pale cement and honed smooth. Hard wearing indoors and out.',
  price: 6600,
  stock: 10,
  status: 'active',
  patternMotif: 'terrazzo',
  patternColor1: '#eceae4',
  patternColor2: '#9e4733',
  patternColor3: '#2d4b52',
  patternColor4: '#d4a24c',
  patternScale: 88,
  patternRotation: 15,
})

await Product.create({
  storeId: quarrel.id,
  categoryId: qWall.id,
  name: 'Sage Quarter Arc',
  slug: 'sage-quarter-arc',
  description:
    'Modular square wall tiles printed with intersecting quarter circles in muted sage and charcoal.',
  price: 5800,
  stock: 20,
  status: 'active',
  patternMotif: 'bauhaus_arcs',
  patternColor1: '#f2f3ee',
  patternColor2: '#4b6b58',
  patternColor3: '#a6b9a8',
  patternColor4: '#28362e',
  patternScale: 72,
  patternRotation: 0,
})

await Product.create({
  storeId: quarrel.id,
  categoryId: qWall.id,
  name: 'Veridian Trellis',
  slug: 'veridian-trellis',
  description:
    'Crisp diagonal glaze lines over a chalk ground, firing to a clear satin finish.',
  price: 5200,
  stock: 14,
  status: 'active',
  patternMotif: 'lattice',
  patternColor1: '#f4f5f2',
  patternColor2: '#1f594c',
  patternColor3: '#7ea698',
  patternColor4: '#d4dfd9',
  patternScale: 60,
  patternRotation: 0,
})

await Product.create({
  storeId: quarrel.id,
  categoryId: qBorder.id,
  name: 'Oxblood Band',
  slug: 'oxblood-band',
  description:
    'Linear ceramic border tiles for framing hearth surrounds and wainscot dado lines.',
  price: 3400,
  stock: 40,
  status: 'active',
  patternMotif: 'stripe',
  patternColor1: '#f5f1ec',
  patternColor2: '#732424',
  patternColor3: '#c99b6d',
  patternColor4: '#3c1818',
  patternScale: 48,
  patternRotation: 90,
})

await Product.create({
  storeId: quarrel.id,
  categoryId: qWall.id,
  name: 'Chalk Diamond',
  slug: 'chalk-diamond',
  description:
    'Low-contrast pale diamond glaze for bright kitchens and north-facing stairwells.',
  price: 4400,
  stock: 28,
  status: 'active',
  patternMotif: 'quarrel',
  patternColor1: '#faf9f6',
  patternColor2: '#6e6a63',
  patternColor3: '#d4cfc7',
  patternColor4: '#b8b2a8',
  patternScale: 52,
  patternRotation: 0,
})

const harbourScale = await Product.create({
  storeId: quarrel.id,
  categoryId: qCourtyard.id,
  name: 'Harbour Scale',
  slug: 'harbour-scale',
  description:
    'Inverted coastal blue ceramic fans with a weather-resistant matte glaze. Limited batch.',
  price: 6400,
  stock: 2,
  status: 'active',
  patternMotif: 'scallop',
  patternColor1: '#eef2f3',
  patternColor2: '#274c5e',
  patternColor3: '#668ea1',
  patternColor4: '#c7d7de',
  patternScale: 64,
  patternRotation: 180,
})

await Product.create({
  storeId: quarrel.id,
  categoryId: null,
  name: 'Basalt Grid Sample',
  slug: 'basalt-grid-sample',
  description:
    'Upcoming dark basalt floor tile test run. Kept in draft until the kiln batch finishes.',
  price: 2800,
  stock: 5,
  status: 'draft',
  patternMotif: 'checker',
  patternColor1: '#d9dad8',
  patternColor2: '#2b2d2f',
  patternColor3: '#6b7073',
  patternColor4: '#1a1b1c',
  patternScale: 40,
  patternRotation: 0,
})

const quarrelOrder1 = await Order.create({
  storeId: quarrel.id,
  cartId: (
    await Cart.create({ storeId: quarrel.id, token: crypto.randomUUID() })
  ).id,
  token: crypto.randomUUID(),
  orderNumber: 'QRL-1001',
  status: 'shipped',
  customerName: 'Hannah Lind',
  customerEmail: 'hannah@example.com',
  shippingAddress: '14 Canal Street\nBristol BS1 4AA',
  currency: quarrel.currency,
  totalPrice: 15000,
})

await OrderItem.create({
  orderId: quarrelOrder1.id,
  productId: ochreLozenge.id,
  productName: ochreLozenge.name,
  unitPrice: ochreLozenge.price,
  quantity: 2,
  lineTotal: ochreLozenge.price * 2,
})

await OrderItem.create({
  orderId: quarrelOrder1.id,
  productId: slateHerringbone.id,
  productName: slateHerringbone.name,
  unitPrice: slateHerringbone.price,
  quantity: 1,
  lineTotal: slateHerringbone.price,
})

const quarrelOrder2 = await Order.create({
  storeId: quarrel.id,
  cartId: (
    await Cart.create({ storeId: quarrel.id, token: crypto.randomUUID() })
  ).id,
  token: crypto.randomUUID(),
  orderNumber: 'QRL-1002',
  status: 'new',
  customerName: 'Tomasz Kowalski',
  customerEmail: 'tomasz@example.com',
  shippingAddress: '28 Elm Row\nEdinburgh EH7 4AA',
  currency: quarrel.currency,
  totalPrice: harbourScale.price,
})

await OrderItem.create({
  orderId: quarrelOrder2.id,
  productId: harbourScale.id,
  productName: harbourScale.name,
  unitPrice: harbourScale.price,
  quantity: 1,
  lineTotal: harbourScale.price,
})

const selvedge = await Store.create({
  name: 'Selvedge',
  slug: 'selvedge',
  tagline: 'Printed cotton cloth cut and sold by the metre.',
  currency: 'GBP',
  accentColor: '#9e3422',
})

const sShirting = await Category.create({
  storeId: selvedge.id,
  name: 'Shirting',
  slug: 'shirting',
})

const sHeavy = await Category.create({
  storeId: selvedge.id,
  name: 'Heavyweight',
  slug: 'heavyweight',
})

const sTable = await Category.create({
  storeId: selvedge.id,
  name: 'Table linen',
  slug: 'table-linen',
})

const indigoTicking = await Product.create({
  storeId: selvedge.id,
  categoryId: sShirting.id,
  name: 'Indigo Ticking',
  slug: 'indigo-ticking',
  description:
    'Crisp 145 gsm plain-weave cotton printed with narrow indigo stripes. 150 cm wide.',
  price: 1800,
  stock: 45,
  status: 'active',
  patternMotif: 'stripe',
  patternColor1: '#f5f3ee',
  patternColor2: '#1e3557',
  patternColor3: '#6f88ab',
  patternColor4: '#b8c4d4',
  patternScale: 44,
  patternRotation: 0,
})

const madderLattice = await Product.create({
  storeId: selvedge.id,
  categoryId: sTable.id,
  name: 'Madder Lattice',
  slug: 'madder-lattice',
  description:
    'Medium-weight cotton panama printed in warm madder red and ochre. Ideal for tablecloths and aprons.',
  price: 2400,
  stock: 30,
  status: 'active',
  patternMotif: 'lattice',
  patternColor1: '#f7f2eb',
  patternColor2: '#9e3422',
  patternColor3: '#d49a6a',
  patternColor4: '#452019',
  patternScale: 64,
  patternRotation: 0,
})

await Product.create({
  storeId: selvedge.id,
  categoryId: sHeavy.id,
  name: 'Loom Herringbone',
  slug: 'loom-herringbone',
  description:
    '290 gsm cotton canvas with a printed mossy herringbone repeat for jackets and work bags.',
  price: 2900,
  stock: 22,
  status: 'active',
  patternMotif: 'herringbone',
  patternColor1: '#ece9e1',
  patternColor2: '#3b4a3f',
  patternColor3: '#8d9b8f',
  patternColor4: '#5e6f62',
  patternScale: 50,
  patternRotation: 90,
})

await Product.create({
  storeId: selvedge.id,
  categoryId: sTable.id,
  name: 'Saffron Arc',
  slug: 'saffron-arc',
  description:
    'Screen-printed cotton twill featuring bold saffron and ink quarter arcs across a natural ecru ground.',
  price: 2600,
  stock: 16,
  status: 'active',
  patternMotif: 'bauhaus_arcs',
  patternColor1: '#faf6ec',
  patternColor2: '#c2841a',
  patternColor3: '#263c4d',
  patternColor4: '#e5c27b',
  patternScale: 76,
  patternRotation: 0,
})

await Product.create({
  storeId: selvedge.id,
  categoryId: sShirting.id,
  name: 'Woad Check',
  slug: 'woad-check',
  description:
    'Soft brushed cotton poplin in balanced woad blue squares. Washes cleanly with minimal shrinkage.',
  price: 1950,
  stock: 38,
  status: 'active',
  patternMotif: 'checker',
  patternColor1: '#f0f3f7',
  patternColor2: '#2d4c73',
  patternColor3: '#9bb1cc',
  patternColor4: '#1d324d',
  patternScale: 48,
  patternRotation: 0,
})

await Product.create({
  storeId: selvedge.id,
  categoryId: sHeavy.id,
  name: 'Pebble Print',
  slug: 'pebble-print',
  description:
    'Heavy cotton drill covered in angular mineral shapes in clay, charcoal and sage.',
  price: 3200,
  stock: 12,
  status: 'active',
  patternMotif: 'terrazzo',
  patternColor1: '#f4f1ec',
  patternColor2: '#4a443f',
  patternColor3: '#a85c3a',
  patternColor4: '#748b75',
  patternScale: 80,
  patternRotation: 30,
})

await Product.create({
  storeId: selvedge.id,
  categoryId: sTable.id,
  name: 'Meadow Star',
  slug: 'meadow-star',
  description:
    'Slubbed cotton-linen blend printed with star and cross motifs in forest green and amber.',
  price: 2700,
  stock: 19,
  status: 'active',
  patternMotif: 'star_cross',
  patternColor1: '#f5f6f0',
  patternColor2: '#3a5a40',
  patternColor3: '#a3b18a',
  patternColor4: '#c97c38',
  patternScale: 72,
  patternRotation: 0,
})

await Product.create({
  storeId: selvedge.id,
  categoryId: sShirting.id,
  name: 'Unbleached Twill',
  slug: 'unbleached-twill',
  description:
    'Draft test print on unbleached cotton twill. Held off the storefront until colour fastness checks finish.',
  price: 2100,
  stock: 8,
  status: 'draft',
  patternMotif: 'quarrel',
  patternColor1: '#f2efe9',
  patternColor2: '#7d7465',
  patternColor3: '#bfb7a8',
  patternColor4: '#524b40',
  patternScale: 56,
  patternRotation: 45,
})

const selvedgeOrder1 = await Order.create({
  storeId: selvedge.id,
  cartId: (
    await Cart.create({ storeId: selvedge.id, token: crypto.randomUUID() })
  ).id,
  token: crypto.randomUUID(),
  orderNumber: 'SLV-1001',
  status: 'packed',
  customerName: 'Nadia Benali',
  customerEmail: 'nadia@example.com',
  shippingAddress: '9 Mill Lane\nLeeds LS1 2AA',
  currency: selvedge.currency,
  totalPrice: 7800,
})

await OrderItem.create({
  orderId: selvedgeOrder1.id,
  productId: indigoTicking.id,
  productName: indigoTicking.name,
  unitPrice: indigoTicking.price,
  quantity: 3,
  lineTotal: indigoTicking.price * 3,
})

await OrderItem.create({
  orderId: selvedgeOrder1.id,
  productId: madderLattice.id,
  productName: madderLattice.name,
  unitPrice: madderLattice.price,
  quantity: 1,
  lineTotal: madderLattice.price,
})
