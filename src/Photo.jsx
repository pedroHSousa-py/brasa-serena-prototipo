import { useState } from 'react'
import { useImageUrl } from './images'

const emptyImage = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

export function Photo(props) {
  return <PhotoPreview key={props.file} {...props} />
}

export function ProductThumbnail({ file }) {
  const url = useImageUrl(file)
  return url ? <img src={url} alt="" loading="lazy" /> : null
}

function PhotoPreview({ file, alt, className, eager = false, media, children }) {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const url = useImageUrl(file)
  const img = url && !failed && <img
    className={loaded ? 'photo-image loaded' : 'photo-image'}
    src={media ? emptyImage : url}
    alt={alt}
    loading={eager ? 'eager' : 'lazy'}
    fetchPriority={eager ? 'high' : undefined}
    decoding="async"
    onLoad={() => setLoaded(true)}
    onError={() => setFailed(true)}
  />

  return <div className={className}>
    {!loaded && children}
    {img && (media ? <picture><source media={media} srcSet={url} />{img}</picture> : img)}
  </div>
}
