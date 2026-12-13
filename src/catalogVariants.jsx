export function VariantSelect({ variant }) {
  if (variant.options.length < 2) return null
  const title = variant.product.presentation?.brand ? 'Embalagem' : 'Tamanho'
  return <label className="catalog-variant"><span>{title}</span>
    <select aria-label={title + ' · ' + variant.label} value={variant.value} onChange={(event) => variant.choose(event.target.value)}>
      {variant.options.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
    </select>
  </label>
}

export function BeverageFilters({ products, brand, option, onBrand, onOption }) {
  const choices = products.map((product) => product.presentation)
  const brands = Array.from(new Set(choices.map((entry) => entry?.brand).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const packaging = Array.from(new Set(choices.filter((entry) => !brand || entry?.brand === brand).map((entry) => entry?.option).filter(Boolean)))
  if (!brands.length && !packaging.length) return null
  return <div className="catalog-beverage-filters">
    {brands.length > 0 && <label>Marca<select value={brand} onChange={(event) => onBrand(event.target.value)}>
      <option value="">Todas as marcas</option>{brands.map((value) => <option key={value}>{value}</option>)}
    </select></label>}
    {packaging.length > 0 && <label>Embalagem ou volume<select value={option} onChange={(event) => onOption(event.target.value)}>
      <option value="">Todas as embalagens</option>{packaging.map((value) => <option key={value}>{value}</option>)}
    </select></label>}
  </div>
}
