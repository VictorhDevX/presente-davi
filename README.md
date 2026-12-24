# Presente de Natal

Site em 3D, em um único arquivo, com um trator falante em uma fazenda nevada.

## Abrir

Baixe `Feliz Natal Davi.html` e abra com dois cliques. Não precisa de internet.

## Alterar e gerar de novo

Precisa do [Node.js](https://nodejs.org).

```
npm install
npm run build
```

| Arquivo | O que tem |
|---|---|
| `src/tractor.js` | Modelo 3D do trator |
| `src/farm.js` | Fazenda, céu, neve e luzes |
| `src/santa.js` | Papai Noel, trenó e renas |
| `src/audio.js` | Vozes, música e efeitos |
| `src/main.js` | Câmera, animações e conversa |
| `src/pagina.html` | Página, botões e estilos |
| `src/falas.json` | Texto dos balões |
| `src/voz/` | Falas gravadas (mudar o texto não muda o áudio) |

## Uso

Projeto pessoal, feito como presente. O trator foi modelado a partir de um personagem existente, por isso o repositório deve ficar privado.

Bibliotecas: [three.js](https://threejs.org), [esbuild](https://esbuild.github.io) e a fonte Grandstander.
