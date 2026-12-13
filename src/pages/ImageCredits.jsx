const licenses = {
  pexels: ['Licença Pexels', 'https://www.pexels.com/license/'],
  by: ['CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0/'],
  'by-sa': ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
  cc0: ['CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'],
  pd: ['Domínio público', 'https://creativecommons.org/publicdomain/mark/1.0/'],
}

const credits = [
  ['Espetinhos na grelha (abertura)',null,'https://www.pexels.com/photo/30215494/','pexels'],
  ['Espetinho de carne',null,'https://www.pexels.com/photo/37080228/','pexels'],
  ['Espetinho de porco',null,'https://www.pexels.com/photo/barbeque-on-sticks-5840328/','pexels'],
  ['Espetinhos de frango','Sergej','https://www.pexels.com/photo/delicious-grilled-chicken-skewers-close-up-37667707/','pexels'],
  ['Espetinhos de linguiça','Thang Nguyen','https://www.pexels.com/photo/delicious-grilled-sausages-on-skewers-36681455/','pexels'],
  ['Coração de galinha','Duluthkid','https://commons.wikimedia.org/wiki/File:Cora%C3%A7%C3%A3ozinhos.jpeg','by-sa'],
  ['Espetinho de carneiro','Karl Solano','https://www.pexels.com/photo/close-up-photo-of-grilled-skewered-meat-9510363/','pexels'],
  ['Picanha grelhada','Darubrub','https://commons.wikimedia.org/wiki/File:GrilledPicanha.jpg','by-sa'],
  ['Baião de dois','Zé Carlos Barretta','https://commons.wikimedia.org/wiki/File:Bai%C3%A3o_de_dois.jpg','by'],
  ['Batata frita',null,'https://www.pexels.com/photo/french-fries-with-salt-on-ceramic-bowl-9502107/','pexels'],
  ['Gambas al ajillo (camarão alho e óleo)','Banej','https://commons.wikimedia.org/wiki/File:Gambas_Al_Ajillo_(Spanish_Garlic_Shrimp).jpg','by-sa','Redimensionada e reenquadrada.'],
  ['Heineken Flasche 0.33','Pansebert','https://commons.wikimedia.org/wiki/File:Heineken_Flasche_0.33.jpg','cc0','Redimensionada, convertida para WebP e enquadrada no cartão.'],
  ['Stella Artois Long Neck','Kimjon12','https://commons.wikimedia.org/wiki/File:Stella_Artois_bottle.jpg','by-sa'],
  ['Taça de vinho','Public Domain Images','https://commons.wikimedia.org/wiki/File:Glass_with_red_wine.jpg','pd'],
  ['Red Bull','Riccardo Vespa','https://www.pexels.com/photo/energy-drink-in-ice-cubes-19402875/','pexels'],
  ['Coca-Cola em lata','Alumnum','https://commons.wikimedia.org/wiki/File:Coca-Cola_lata.jpg','pd','Recortada e convertida para WebP.'],
  ['Refrigerante de caju São Geraldo — garrafa de 1 litro', 'Thuaia', 'https://commons.wikimedia.org/wiki/File:Refrigerante_de_caju_S%C3%A3o_Geraldo.jpg', 'by-sa', 'Redimensionada e convertida para WebP. O site exibe a embalagem isolada com recorte visual.'],
  ['Espetinhos na grelha (Sobre nós)',null,'https://www.pexels.com/photo/36890235/','pexels'],
]

export function ImageCredits() {
  return (
    <section className="wrap simple-page image-credits">
      <h1>Créditos das imagens</h1>
      <p>As fotografias ilustrativas são referências visuais do cardápio e do site.</p>
      <ul>
        {credits.map(([title, author, source, license, change]) => (
          <li key={source}>
            <h2><a href={source}>{title}</a></h2>
            <p>{author && <>{author} · </>}<a href={licenses[license][1]}>{licenses[license][0]}</a></p>
            <p>{change ?? 'Redimensionada e convertida para WebP, com enquadramento para o site.'}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

