import type { PageParams, paths } from '@devlusoft/devix/routes'

// @ts-expect-error there is no page at /missing
export type MissingPage = typeof paths.missing

// @ts-expect-error there is no page at /products/new/missing
export type MissingNestedPage = typeof paths.products.new.missing

// @ts-expect-error /about has no parameters
export type PageWithoutParams = PageParams['/about']
