import { Flame } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export function ClosedOrderDialog({ dialog, menuUrl }) {
  const navigate = useNavigate()
  return (
    <dialog className="closed-order-dialog" ref={dialog} aria-labelledby="closed-order-title" aria-describedby="closed-order-message closed-order-cart">
      <Flame size={28} aria-hidden="true" />
      <h2 id="closed-order-title">Estamos fechados no momento!</h2>
      <p id="closed-order-message">Nossa brasa está descansando. Ainda não estamos recebendo pedidos, mas você pode continuar explorando nosso cardápio.</p>
      <p id="closed-order-cart">Os itens da Minha Brasa serão mantidos.</p>
      <button className="button primary" type="button" onClick={() => {
        dialog.current.close()
        navigate(menuUrl)
      }}>Voltar ao cardápio</button>
    </dialog>
  )
}
