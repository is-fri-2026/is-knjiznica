import { listCatalogLibraries } from '../services/my-libraries'

export default defineEventHandler(() => listCatalogLibraries(useDb()))
