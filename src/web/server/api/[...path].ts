/** Unknown /api routes answer 404 Problem Details instead of the HTML error page. */
export default defineEventHandler(() => {
  throw notFound('No such API endpoint.')
})
