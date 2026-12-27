import type { GetStaticProps, GetStaticPaths } from 'next'
import { catalog, pageNumber } from '../catalog'
import type { Category, Results } from '../types'

export const noBuildRequests: GetStaticPaths = async () => ({
  paths: [],
  fallback: 'blocking',
})

export function loadCategory(
  category: Category,
): GetStaticProps<{ data: Results; category: Category }> {
  return async ({ params }) => {
    const page = pageNumber(params?.page)
    if (!page) return { notFound: true }
    const data = await catalog(category, page)
    if (!data.movies.length) return { notFound: true, revalidate: 60 }
    return {
      props: { data, category },
      revalidate: data.source === 'collection' ? 60 : 3600,
    }
  }
}
