const source = import.meta.env.BASE_URL + 'logo.svg'

export function BrandLogo({ alt = '', size = 96 }) {
  return <img className="brand-logo" src={source} width={size} height={size} alt={alt} />
}
