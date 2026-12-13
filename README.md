# Brasa Serena — protótipo demonstrativo

Protótipo do site de pedidos de uma espetaria. Ele roda **só no navegador** e não tem servidor nem banco de dados.

> **Atenção:** os produtos, preços, mesas, pedidos e taxas que aparecem aqui são **dados fictícios de demonstração**. Nenhum pedido é enviado ou cobrado. As fotos são ilustrativas. A lista de créditos está em [IMAGE_CREDITS.md](IMAGE_CREDITS.md).

## Ver online

**https://pedrohsousa-py.github.io/brasa-serena-prototipo/**

A branch `gh-pages` guarda a versão publicada, gerada com `npm run build:pages`.

## O que dá para testar

- Navegar pelo cardápio e montar o carrinho.
- Fazer o checkout, nas versões retirada e entrega.
- Ver o fluxo de pedido na mesa (`/mesa/...`).
- Ver o histórico em "Meus pedidos".
- Alternar entre tema claro e escuro.

## Como rodar

É preciso ter o Node.js 20 ou mais recente.

```bash
npm install
npm run dev          # demonstração padrão
npm run dev:entrega  # demonstração com entrega e taxa fictícia
```

Depois abra o endereço que aparecer no terminal, por exemplo `http://localhost:5173`.

## Verificações

```bash
npm run lint
npm run build
npx playwright install   # só na primeira vez
npm test
```

## O que não está aqui

O sistema de gestão, a central de pedidos da cozinha, o servidor e o banco de dados **não fazem parte deste repositório**. Brasa Serena é um nome fictício.
