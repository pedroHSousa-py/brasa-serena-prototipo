export function orderProgress(mode) {
  return [
    ['RECEIVED', 'Pedido recebido'],
    ['CONFIRMED', 'Pedido confirmado'],
    ['GRILL', 'Na brasa'],
    ['READY', { PICKUP: 'Pronto para retirada', DINE_IN: 'Servido na mesa', DELIVERY: 'Pronto para entrega' }[mode]],
    ...(mode === 'DELIVERY' ? [['OUT_FOR_DELIVERY', 'Saiu para entrega']] : []),
    ['DONE', 'Finalizado'],
  ]
}

