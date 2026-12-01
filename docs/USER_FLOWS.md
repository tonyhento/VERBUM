# VERBUM — Fluxos de usuário

Fluxos marcados **(protótipo)** já existem no protótipo web e devem ser preservados. Os demais são propostas a validar.


## F0. Navegação principal (D-058)

```
Abas: Início · Bíblia · Perfil
Perfil ──► Diário · Caminhada · Explorar (telas próprias, com voltar)
       ──► Guardados: Favoritos · Grifos · Anotações (também na aba Bíblia)
       ──► Conta (entrar / sair) · Configurações
Início ──► "Sua jornada" ──► Explorar
```

## F1. Primeira abertura (protótipo + proposta)

```
Boas-vindas ("Um momento com Deus")
 ├─ Continuar com Google ──► [Google] ──► Home (nome vem da conta, editável)
 ├─ Criar conta / Entrar ──► (D-004) ──► Home
 └─ Usar sem conta ──► "Como podemos chamar você?" ──► Configuração opcional ──► Home
                                                         (lembrete, tamanho da fonte — "Pular")
```

- Máximo de 3 telas até a Home. Toda etapa opcional tem "Pular".
- Sem Supabase configurado, Google e conta própria aparecem desativados com a mensagem "Disponível em breve. Você já pode usar o VERBUM sem conta." (nunca simular sucesso).
- Reaberturas posteriores vão direto para a Home.

## F2. Momento diário — ✅ implementado (Etapa 3)

```
Home ──► saudação e linha do estado do dia (sem data nem calendário, D-042)
     ──► cartão do devocional de hoje: Começar / Continuar meu momento / Rever devocional
     ──► /devocional/[data] (sem barra de abas; X para sair; progresso "Etapa · n de 4")
          [1 Palavra]     capa · título · versículo central do SQLite · introdução (quando houver)
          [2 Leitura]     trecho do SQLite (provisório, D-039) · mesmas ações do leitor · Abrir capítulo completo
          [3 Reflexão]    texto do devocional · pergunta (quando houver) · registro opcional no Diário
          [4 Oração]      convite à oração pessoal (D-020) · oração opcional no Diário · Concluir meu momento
     ──► Encerramento: "Seu momento de hoje está guardado" · Voltar ao início · Rever devocional
```

- Cada mudança de etapa é gravada; sair e voltar (ou reiniciar o app) retoma na mesma etapa. A Home mostra "Continuar meu momento" e a próxima etapa.
- Concluir grava a data uma única vez. Rever um dia concluído abre na Palavra e não desfaz nem duplica nada.
- Reflexão e oração vão ao Diário como registros ligados ao devocional, à data e ao versículo central; salvar de novo atualiza o mesmo registro.
- Depois de "Abrir capítulo completo", voltar retorna à etapa Leitura.

## F3. Leitura da Bíblia — ✅ implementado (Etapa 2)

```
Bíblia ──► campo de busca ──► Buscar (referência · livros · versículos)
   ├─► Continuar leitura (capítulo e versículo da última leitura)
   ├─► Suas marcações: Favoritos · Grifos · Anotações (contagens reais)
   └─► Antigo/Novo Testamento ──► livro ──► grade de capítulos (atual · lidos · visitados) ──► leitor
Leitor (tela cheia): voltar · "João 3 ▾" (livro → capítulo → versículo) · Aparência · Buscar
   texto integral · capítulo anterior/próximo (atravessa livros) · Marcar capítulo como lido
   posição salva automaticamente (último versículo visível)
```

- Busca: "Jo 3:16" abre o versículo; "Salmos 23" abre o capítulo; "Jó" mostra o livro e os versículos com a palavra; "graça" e "graca" dão o mesmo resultado; aspas buscam frase exata. Passagem inexistente explica o que existe.
- Abrir um capítulo registra a visita; só "Marcar capítulo como lido" conta como concluído.
- "Continuar leitura" na aba Bíblia abre o último capítulo no último versículo visível. (Na Home, Etapa 3.)
- Leituras abertas a partir do plano anual não alteram "Continuar leitura" (regra do protótipo; Etapa 5).

## F4. Ações em um versículo — ✅ implementado (Etapa 2)

```
Toque no versículo ──► seleção; tocar em outro estende até ele (trecho contínuo, D-030)
  ──► painel ancorado (o texto continua visível e tocável):
       ├─ 5 cores de grifo ──► aplica na hora; a seleção fica aberta para trocar a cor
       ├─ Remover grifo ──► só o grifo sai (favorito, anotação e Diário ficam)
       ├─ Favoritar / Remover dos favoritos ──► aparece em Bíblia › Favoritos
       ├─ Copiar ──► "“texto” — João 3:16–17 (BLIVRE)" + aviso "Trecho copiado"
       ├─ Compartilhar ──► folha nativa com o mesmo texto
       ├─ Anotar / Editar anotação ──► editor (excluir pede confirmação); ícone discreto no leitor
       └─ Adicionar ao Diário ──► citação + reflexão opcional ──► aba Diário ──► registro (abrir na Bíblia)
```

Exemplo: em Gênesis 41:5 o usuário grifa o versículo e depois, independentemente, adiciona-o ao Diário. O registro guarda livro, capítulo, versículo, edição (`BLIVRE-2018`), o texto citado, a reflexão, a data e a identidade. Remover o grifo depois não altera o registro.

Rascunho por versículo (protótipo) e o Diário completo ficam para a Etapa 4.

## F5. Diário — ✅ implementado (Etapa 5)

```
Diário ──► registros agrupados por período (sem categorias, filtros nem busca — D-061)
   │        lista por período (Hoje, Ontem, datas), mais recente primeiro; vazio = ovelha + convite sem cobrança
   ├─ + ──► editor: título (opcional) · texto · passagens (opcional) ──► Salvar registro
   │        rascunho gravado sozinho; ao sair com texto não salvo: manter rascunho ou descartar (confirmação)
   └─ registro ──► texto, passagens citadas (edição bíblica), data, origem
          ├─ Abrir … na Bíblia ──► leitor no versículo
          ├─ Voltar ao devocional / à etapa (quando a origem existe)
          ├─ Editar (texto e título; a citação bíblica não muda)
          └─ Excluir (confirmação; grifos, favoritos e anotações continuam)
```

- Registros nascem só por ação explícita (Bíblia, devocional, Explorar ou o próprio Diário); salvar de novo pelo mesmo devocional ou etapa atualiza o mesmo registro.

## F6. Explorar, jornadas, estudos e planos — ✅ implementado (Etapa 4)

```
Explorar ──► Seus salvos · Jornadas | Estudos | Planos | Devocionais · destaque "Comece por aqui" (D-059)
  Cada categoria ──► lista completa (Devocionais com busca)
  Jornada/estudo ──► detalhe (capa, passagens, etapas, progresso) ──► Começar / Continuar / Retomar / Rever
        ├─ Pausar (mantém tudo) · Encerrar (confirmação; mantém etapas e Diário) · Destacar no Início
        └─ Etapa ──► passagem do SQLite (ações do leitor) · Abrir na Bíblia · Explicação · Para refletir
                     (resposta opcional no Diário) · Concluir etapa ──► próxima etapa
  Plano ──► progresso · Continuar no dia N ──► Dia: capítulos · Ler (leitor) · marcar ✓ (explícito)
  Devocionais ──► catálogo (busca) ──► mesmo fluxo de 4 etapas; concluir não marca o devocional diário
Início ──► "Sua jornada": jornada principal (etapa atual, progresso, Continuar) ou convite para Explorar
```

- Várias participações ativas; uma jornada principal (D-044). Sem prazos, atrasos nem espera de 24 horas.
- Abrir uma etapa ou um capítulo nunca conclui nada.

## F7. Caminhada — ✅ implementado (Etapa 5)

```
Caminhada
 ├─ Sua jornada (mesma jornada principal do Início) ou convite para Explorar
 ├─ Esta semana (segunda a domingo): só os indicadores com valor; sem atividade = frase neutra
 ├─ Calendário do mês: hoje destacado, ponto nos dias com atividade ──► dia ──► atividades do dia
 ├─ Leitura da Bíblia: capítulos únicos marcados (total, AT, NT) ──► progresso por livro
 ├─ Seus conteúdos: em andamento · pausados · concluídos ──► abre no ponto certo
 ├─ Jornadas · Estudos bíblicos · Planos de leitura (atalhos para Explorar)
 └─ Histórico (tipo + nome do conteúdo, sem texto pessoal) ──► histórico completo, paginado
```

Sem sequência de dias, tempo dedicado, pontuação, vermelho ou mensagens de culpa (D-051).

## F8. Conta e sincronização (6.2 implementada; 6.3–6.7 a seguir)

Implementado na 6.2:

```
Perfil (visitante) ──► Entrar ou criar conta (opcional)
   └─ Entrar: "Um momento com Deus" · benefícios · Google (6.3: seleção de conta do Android; no Expo Go "Na versão instalada") · E-mail (6.4) · Continuar sem conta
Perfil (conta) ──► e-mail e tipo de conta ──► Sair da conta ──► confirmação ──► visitante
   (os registros da conta ficam no aparelho, isolados; voltam ao entrar de novo)
Perfil (sessão encerrada pelo servidor) ──► explicação sem alarme ──► Entrar novamente | Usar como visitante
Sem internet: a conta continua ativa no aparelho; nada é apagado.
```

Proposta para as próximas partes:

```
Perfil ──► Conectar conta ──► login ──► "Você tem dados neste aparelho. Deseja levá-los para sua conta?"
             [Importar] ──► dados enviados e mesclados
             [Agora não] ──► dados de visitante permanecem locais (opção fica disponível no Perfil)
Perfil ──► Sair ──► volta ao modo visitante com os dados de visitante deste aparelho
Perfil ──► Excluir conta ──► explicação + confirmação digitada ──► exclusão no servidor ──► modo visitante
```

## F9. Perfil e configurações

Perfil (aba, D-058) → Diário · Caminhada · Explorar · Guardados · Nome · Conta · Leitura (fonte, tamanho) · Aparência (sistema/claro/escuro) · Notificações (lembrete diário local) · Sincronização · Privacidade · Termos · Sobre · Fontes, licenças e créditos · Sair / Excluir conta.

## Estados obrigatórios em todos os fluxos

Carregando (skeleton discreto, nunca spinner em tela cheia para dados locais) · Vazio (com orientação) · Erro de rede (dados locais intactos, mensagem calma) · Offline (tudo funciona; sincronização pendente indicada só no Perfil).
