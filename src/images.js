import { useEffect, useState } from 'react'
import { invokeOperation, nativeOperations, productPhotoUrl } from './services/api'

const uploadToken = (file) => /^upload-([\da-f-]{36})\.webp$/.exec(file ?? '')?.[1]

export function imageUrl(file) {
  const token = uploadToken(file)
  return token ? productPhotoUrl(token) : import.meta.env.BASE_URL + 'images/' + encodeURIComponent(file)
}

export function useImageUrl(file) {
  const token = nativeOperations ? uploadToken(file) : undefined
  const [photo, setPhoto] = useState(null)
  useEffect(() => {
    if (!token) return
    let active = true
    let url
    invokeOperation('operations_product_photo', { token }).then((bytes) => {
      if (!active) return
      url = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }))
      setPhoto({ token, url })
    }).catch(() => {})
    return () => { active = false; if (url) URL.revokeObjectURL(url) }
  }, [token])
  return token ? (photo?.token === token ? photo.url : undefined) : file ? imageUrl(file) : undefined
}

export function productImage(product) {
  return product.photo ?? (!product.presentation && !product.photoOverride && !product.photo_override && !product.catalog_hidden
    ? photos[product.code ?? product.id] : undefined)
}

export const photos = {
  hero: 'hero.webp',
  carne: 'carne.webp',
  frango: 'catalogo-frango.webp',
  porco: 'porco.webp',
  linguica: 'catalogo-linguica.webp',
  baiao: 'baiao.webp',
  batata: 'batata.webp',
  dupla: 'dupla-na-brasa.webp',
  mesa: 'pra-dividir.webp',
  'heineken-330': 'heineken-330.webp',
  'coca-350': 'catalogo-coca-lata.webp',
  about: 'brasas.webp',
}
