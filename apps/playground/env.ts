import * as v from 'valibot'

export default {
  server: {
    DATABASE_URL: v.pipe(v.string(), v.url()),
  },
  client: {
    PUBLIC_APP_NAME: v.pipe(v.string(), v.nonEmpty()),
  },
}
