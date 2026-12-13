export const maxQuantity = 99

export const categories = [
  { id: 'espetinhos', label: 'Espetinhos' },
  { id: 'acompanhamentos', label: 'Acompanhamentos' },
  { id: 'combos', label: 'Combos' },
  { id: 'cervejas', label: 'Cervejas' },
  { id: 'refrigerantes', label: 'Refrigerantes' },
  { id: 'agua', label: 'Água' },
]

function drink(id, category, label, volumeMl, price, description) {
  return { id, category, name: `${label} ${volumeMl} ml`, label, volumeMl, description, price, beverage: true, alcoholic: category === 'cervejas' }
}

export const products = [
  { id: 'carne', category: 'espetinhos', name: 'Espetinho de carne', description: 'Cubos de carne bovina na brasa.', price: 12 },
  { id: 'frango', category: 'espetinhos', name: 'Espetinho de frango', description: 'Pedaços de frango temperado e grelhado.', price: 10 },
  { id: 'porco', category: 'espetinhos', name: 'Espetinho de porco', description: 'Cubos de carne suína na brasa.', price: 10 },
  { id: 'linguica', category: 'espetinhos', name: 'Espetinho de linguiça', description: 'Linguiça grelhada no espeto.', price: 9 },
  { id: 'baiao', category: 'acompanhamentos', name: 'Baião de dois', description: 'Porção individual de arroz com feijão.', price: 8 },
  { id: 'batata', category: 'acompanhamentos', name: 'Batata frita', description: 'Porção de 300 g de batatas fritas.', price: 18 },
  { id: 'dupla', category: 'combos', name: 'Dupla na Brasa', description: 'Um espetinho de carne, um de frango e uma porção de baião de dois.', price: 28 },
  { id: 'mesa', category: 'combos', name: 'Pra Dividir', description: 'Dois espetinhos de carne, dois de frango, dois de linguiça e uma porção de batata frita.', price: 72 },
  drink('heineken-330', 'cervejas', 'Heineken Long Neck', 330, 10, 'Cerveja em garrafa long neck.'),
  drink('heineken-600', 'cervejas', 'Heineken Garrafa', 600, 16, 'Cerveja em garrafa.'),
  drink('skol-600', 'cervejas', 'Skol Garrafa', 600, 12, 'Cerveja em garrafa.'),
  drink('coca-350', 'refrigerantes', 'Coca-Cola lata', 350, 5, 'Refrigerante sabor cola em lata.'),
  drink('fanta-uva-350', 'refrigerantes', 'Fanta Uva lata', 350, 5, 'Refrigerante sabor uva em lata.'),
  drink('fanta-laranja-350', 'refrigerantes', 'Fanta Laranja lata', 350, 5, 'Refrigerante sabor laranja em lata.'),
  drink('agua-500', 'agua', 'Água mineral sem gás', 500, 3, 'Água mineral em garrafa.'),
]

export function containsAlcohol(items) {
  return products.some(({ id, alcoholic }) => alcoholic && items[id] > 0)
}

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const formatPrice = (price) => currency.format(price)

