import { useState } from 'react'

export const drinkCategories = new Set(['cervejas', 'refrigerantes', 'destilados', 'agua'])

export function groupProducts(products) {
  const groups = new Map()
  for (const product of products) {
    const presentation = product.presentation
    const key = presentation?.group || product.code || product.id
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(product)
  }
  return groups
}

export function useVariant(variants) {
  const [selected, setSelected] = useState('')
  const code = (product) => product.code ?? product.id
  const product = variants.find((row) => code(row) === selected) || variants[0]
  return {
    product,
    value: code(product),
    choose: setSelected,
    label: product.presentation?.label || product.name,
    options: variants.map((row) => [code(row), row.presentation?.option ?? row.name]),
  }
}

export function matchesBeverage(product, brand, option) {
  return (!brand || product.presentation?.brand === brand) && (!option || product.presentation?.option === option)
}
