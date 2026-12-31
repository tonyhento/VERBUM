# Site do VERBUM

Site estático (HTML, CSS e um script pequeno, sem dependências) do site oficial de apresentação e distribuição do VERBUM. Vai na raiz do endereço; o app web fica em `/app` (D-072). `npm run build:web`, na pasta `app/`, junta os dois em `publicar/`.

## Como ver

Abra `site/index.html` direto no navegador, ou sirva a pasta:

```
cd VERBUM/site
python3 -m http.server 8765 --bind 127.0.0.1
# abra http://127.0.0.1:8765/
```

## Como a página inicial funciona

A primeira parte é a "travessia do dia": a rolagem vertical move a página para o lado, da manhã à noite. O relógio avança e a luz da paisagem muda. Depois dela a página volta a descer: recursos, privacidade, baixar e sobre.

Em telas com menos de 720 px de largura, a página usa o bloco `.m` do `index.html`, com `celular.css` e `celular.js`: leque dos horários, cartão que cresce e recursos de lado. No computador, com menos de 460 px de altura, com "reduzir movimento" ligado ou sem JavaScript, os momentos ficam um abaixo do outro.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `index.html` | Página inicial |
| `privacidade.html` | **Rascunho** da política de privacidade, baseado no funcionamento atual do app; sem revisão jurídica |
| `styles.css` | Estilos; cores e tipografia de `docs/DESIGN_SYSTEM.md` |
| `script.js` | Travessia, passos do devocional e cor do grifo |
| `assets/telas/` | Capturas do app (versão web do código atual, dados de exemplo, nome "Ana"), com barra de status acrescentada |
| `assets/img/paisagem.webp` | Paisagem da travessia, da série própria (D-074) |
| `assets/fonts/` | Source Serif 4 (400, 400 itálico, 600), SIL OFL 1.1 |
| `*-anterior.*`, `assets/screens/`, `assets/img/lumi-diario.png` | Versão anterior do site, guardada como cópia. Abra `index-anterior.html`. Pode ser apagada quando não for mais útil |

## Antes de publicar

- Confirmar a licença e a origem da foto do vale (`ASSET_INVENTORY.md`).
- Preencher tudo o que está marcado como **A definir**, **A confirmar** ou **Demonstrativo**: responsável, encarregado, contatos, vigência, país do servidor, hospedagem, prazo de exclusão, base legal e regras para menores.
- Revisão jurídica da política de privacidade.
- Atualizar os textos quando a sincronização (6.6) e a exclusão de conta (6.7) existirem.
- Texto de crédito da Bíblia Livre (D-019).
- Definir hospedagem e domínio, e tirar o `noindex` das páginas.
