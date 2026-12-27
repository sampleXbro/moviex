import { loadCategory, noBuildRequests } from '../../../common/api/pages'
export { default } from '../../../common/components/CatalogPage'
export const getStaticPaths = noBuildRequests
export const getStaticProps = loadCategory('top-rated')
