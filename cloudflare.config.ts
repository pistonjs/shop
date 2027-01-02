import { bindings, defineWorker } from '@pistonjs/cli/config'

export default {
  worker: defineWorker({
    name: 'piston-shop',
    env: {
      SECRET_KEY: bindings.secret(),
      SIGN_IN_LIMIT: bindings.rateLimit({
        namespace: '1319593609',
        simple: { limit: 10, period: 60 },
      }),
      SHOPPING_LIMIT: bindings.rateLimit({
        namespace: '1319593610',
        simple: { limit: 30, period: 60 },
      }),
    },
  }),
}
