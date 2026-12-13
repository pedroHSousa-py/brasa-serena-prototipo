export function formatBrazilianPhone(value) {
  const digits = value.replace(/\D/g, '')
  if (!/^[\d ()+.-]+$/.test(value) || ![10, 11].includes(digits.length)) return value
  return '(' + digits.slice(0, 2) + ') ' + digits.slice(2, -4) + '-' + digits.slice(-4)
}

export function formatDecimalMoney(value) {
  const match = value.trim().match(/^(\d{1,12})(?:[,.](\d{1,2}))?$/)
  return match ? match[1] + ',' + (match[2] ?? '').padEnd(2, '0') : value
}
