/** Serves the committed API contract (docs/api/openapi.yaml) for the /docs reference. */
export default defineEventHandler(async (event) => {
  const spec = await useStorage('assets:openapi').getItem<string>('openapi.yaml')
  if (!spec) throw createError({ statusCode: 404 })
  setResponseHeader(event, 'Content-Type', 'application/yaml; charset=utf-8')
  return spec
})
