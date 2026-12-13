export const modalities = {
  PICKUP: { label: 'Retirada no estabelecimento', enabled: true },
  DINE_IN: { label: 'Consumo em mesa', enabled: true },
  DELIVERY: { label: 'Entrega em domicílio', enabled: import.meta.env.DEV && import.meta.env.MODE === 'checkout-test' },
}

export const payments = {
  PIX: { label: 'Pix', enabled: true },
  CASH: { label: 'Dinheiro', enabled: true },
  CARD_IN_PERSON: { label: 'Cartão presencial', enabled: true },
}

// Valor em centavos para demonstrar a configuração em ambiente de teste.
export const deliveryFeeCents = 500

export const tables = [
  { token: 'demo-01', label: 'Mesa 01' },
  { token: 'demo-02', label: 'Mesa 02' },
]

export function findTable(token) {
  return tables.find((table) => table.token === token)
}

