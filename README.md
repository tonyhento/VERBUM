# VERBUM

Aplicativo mobile (Android e iOS) de leitura bíblica, devocional diário e diário espiritual, em português brasileiro. Gratuito, sem anúncios, com uso completo sem cadastro.

> Estado atual: **Etapa 1 — fundação técnica.** As cinco abas existem com a identidade visual do protótipo; as funcionalidades chegam nas etapas seguintes ([docs/ROADMAP.md](docs/ROADMAP.md)).

## Estrutura

| Pasta | Conteúdo |
| --- | --- |
| `app/` | Aplicativo Expo (React Native + TypeScript) |
| `docs/` | Documentação permanente do produto e da engenharia |
| `prototype/` | Protótipo web original, somente para consulta |
| `CLAUDE.md` | Regras permanentes do projeto |

## Como rodar o app no celular (Expo Go)

Pré-requisitos: Node.js `22.13+` ou `24.3+` (confira com `node -v`) e o app **Expo Go** atualizado no celular (versão para SDK 58).

```
cd app
npm install
npm run start:go
```

Escaneie o QR code com o Expo Go (Android) ou com a câmera (iOS). Se a rede bloquear a conexão, use `npx expo start --go --tunnel`.

## Verificações

```
cd app
npm run verify       # typecheck + lint + testes
npm run doctor       # diagnóstico do Expo (precisa de internet)
npm run build:bible  # regenera o banco bíblico a partir do protótipo
```

## Abrir o protótipo web

```
npx serve prototype/dist
```

Detalhes em [prototype/README.md](prototype/README.md).
