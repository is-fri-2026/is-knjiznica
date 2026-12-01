export const ISBN_PATTERN = /^([0-9]{9}[0-9X]|[0-9]{13})$/

export const normalizeIsbn = (isbn: string) => isbn.replace(/[\s-]/g, '').toUpperCase()
