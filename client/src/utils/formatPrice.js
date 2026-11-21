export function formatPrice(price) {
  return `Rs. ${Number(price || 0).toLocaleString('en-PK')}`
}
