# CLAUDE.md — Instruções permanentes do VERBUM

Este arquivo orienta qualquer sessão de desenvolvimento do VERBUM. Leia-o antes de qualquer alteração e consulte a documentação em `docs/` para detalhes.

## O que é o VERBUM

Aplicativo mobile (Android e iOS) de leitura bíblica, devocional diário e diário espiritual, em português brasileiro, gratuito, sem anúncios, com abordagem cristã protestante interdenominacional e cânon de 66 livros.

Visão completa: [docs/PRODUCT_BRIEF.md](docs/PRODUCT_BRIEF.md).

## Princípios inegociáveis

1. A Bíblia é sempre gratuita e acessível sem cadastro. Nenhuma tela essencial pode exigir conta.
2. O modo visitante funciona integralmente com dados locais, sem depender do Supabase.
3. Sem anúncios, sem assinaturas, sem rede social, sem IA conversacional na versão 1.0.
4. Texto bíblico, comentários e interpretações são visual e estruturalmente distintos.
5. O texto das Escrituras nunca é alterado por motivo doutrinário. Correções tipográficas seguem o processo em [docs/CONTENT_AND_LICENSING.md](docs/CONTENT_AND_LICENSING.md).
6. Só se usam traduções e conteúdos com licença verificada e atribuição correta.
7. Dados espirituais privados (diário, orações, anotações, grifos) pertencem ao usuário, ficam isolados por conta (RLS) e nunca são compartilhados publicamente.
8. Nenhuma credencial secreta (service role, client secret do Google) no app cliente. Apenas a chave publicável do Supabase.
9. Constância sem culpa: nada de rankings, sequências punitivas ou mensagens manipulativas de retenção.
10. Nenhuma funcionalidade fora do escopo aprovado sem aprovação explícita. Escopo excluído: [docs/PRODUCT_REQUIREMENTS.md](docs/PRODUCT_REQUIREMENTS.md#escopo-excluído).

## Stack (proposta, ver DECISIONS.md)

React Native + Expo (SDK estável atual) · TypeScript estrito · Expo Router · expo-sqlite (Bíblia somente leitura + banco do usuário) · Zustand para estado de UI · Supabase (Auth, PostgreSQL, RLS) como backend opcional.

Detalhes: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) e [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md).

## Estrutura do repositório

```
VERBUM/
├─ CLAUDE.md                 ← este arquivo
├─ docs/                     ← documentação permanente
├─ prototype/                ← protótipo web original (somente referência; não editar)
│  ├─ dist/                  ← HTML/CSS/JS, dados e imagens aprovadas
│  ├─ supabase/              ← SQL e guia da sincronização web
│  ├─ BRIEFING-EXPO.md
│  └─ ERRATA-BIBLIA.md
└─ app/ (a criar)            ← projeto Expo
```

> Até a Etapa 1 do roadmap, o protótipo continua na raiz (`dist/`, `supabase/`). A mudança para `prototype/` faz parte da Etapa 1.

## Regras de desenvolvimento

- **Trabalhe em etapas** conforme [docs/ROADMAP.md](docs/ROADMAP.md). Não implemente etapas futuras por antecipação.
- **Antes de alterar arquivos importantes:** entenda o contexto, mapeie dependências, avalie impactos e preserve o que já funciona.
- **Nunca declare uma funcionalidade concluída sem evidência** (teste automatizado ou roteiro manual executado). Atualize [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md) com o status real: `Implementado`, `Parcial`, `Simulado`, `Pendente`, `Bloqueado`.
- **Não simule integrações.** Login Google e sincronização só aparecem como disponíveis quando configurados de verdade; caso contrário, a UI informa que não estão disponíveis.
- **Registre decisões** em [docs/DECISIONS.md](docs/DECISIONS.md) com status `Aprovada`, `Proposta` ou `Rejeitada`.
- **Dependências:** instale só o necessário, via `npx expo install` quando houver versão compatível com o SDK. Justifique cada nova dependência em DECISIONS.md.
- **Design:** siga [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md). Use os tokens centralizados; não use cores ou tamanhos soltos nos componentes. Não redesenhe telas aprovadas do protótipo sem aprovação.
- **Acessibilidade:** alvos de toque ≥ 44 pt, rótulos de acessibilidade em todo controle, suporte a tamanho de fonte do sistema, contraste AA.
- **Textos de interface** em português brasileiro, tom acolhedor, frases curtas, sem jargão.
- **Datas:** a data editorial (devocional do dia, palavra do dia) segue o fuso definido em DECISIONS.md (D-012).

## Regras de negócio essenciais

- Referência bíblica canônica: `LIVRO.CAPÍTULO.VERSÍCULO` com códigos USFM (ex.: `GEN.41.5`). Todo grifo, favorito, anotação ou registro do diário guarda a referência canônica.
- Colchetes editoriais da Bíblia Livre ficam no dado e são ocultados na exibição (o conteúdo interno aparece como texto normal).
- Adicionar um versículo ao diário preserva referência + texto do versículo + espaço para reflexão. Grifar e adicionar ao diário são independentes.
- Plano "Bíblia em um ano": 1.189 capítulos em 365 dias, na ordem canônica; o dia só avança quando todos os capítulos do dia forem marcados; marcação apenas no dia atual.
- Ao conectar uma conta, os dados de visitante só são enviados mediante importação explícita do usuário. Falhas de rede nunca apagam dados locais nem rascunhos.
- Créditos e licenças ficam em Perfil → Fontes, licenças e créditos, nunca nas telas principais.

## Comandos (a preencher na Etapa 1)

```
npm run start      # npx expo start
npm run lint
npm run typecheck
npm test
```

## Documentação

| Documento | Conteúdo |
| --- | --- |
| [PRODUCT_BRIEF](docs/PRODUCT_BRIEF.md) | Visão, público, princípios |
| [PRODUCT_REQUIREMENTS](docs/PRODUCT_REQUIREMENTS.md) | Requisitos por área, escopo excluído |
| [DESIGN_SYSTEM](docs/DESIGN_SYSTEM.md) | Tokens, tipografia, componentes, imagens |
| [ARCHITECTURE](docs/ARCHITECTURE.md) | Stack, módulos, camadas, sincronização |
| [DATABASE_SCHEMA](docs/DATABASE_SCHEMA.md) | SQLite local e PostgreSQL/RLS |
| [USER_FLOWS](docs/USER_FLOWS.md) | Fluxos de usuário |
| [ROADMAP](docs/ROADMAP.md) | Etapas de implementação |
| [DECISIONS](docs/DECISIONS.md) | Registro de decisões |
| [IMPLEMENTATION_STATUS](docs/IMPLEMENTATION_STATUS.md) | O que existe, de fato |
| [TESTING](docs/TESTING.md) | Estratégia e roteiros de teste |
| [CONTENT_AND_LICENSING](docs/CONTENT_AND_LICENSING.md) | Bíblia, devocionais, imagens, licenças |
