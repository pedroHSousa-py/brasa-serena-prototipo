import { useEffect, useState } from 'react'
import { Check, Minus } from 'lucide-react'

export function CartNotice({ feedback, placement }) {
  const [expired, setExpired] = useState(0)
  const sequence = feedback?.sequence
  useEffect(() => {
    if (!sequence) return
    const timer = setTimeout(() => setExpired(sequence), 3000)
    return () => clearTimeout(timer)
  }, [sequence])

  const visible = feedback && expired !== sequence
  const Icon = feedback?.type === 'add' ? Check : Minus
  return (
    <div className={`cart-toast cart-toast--${placement}`} role="status" aria-atomic="true">
      {visible && <div key={sequence} className="cart-toast-content"><Icon size={18} aria-hidden="true" />{feedback.message}</div>}
    </div>
  )
}
