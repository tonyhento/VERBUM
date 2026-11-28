# VERBUM — Fluxos de usuário

Fluxos marcados **(protótipo)** já existem no protótipo web e devem ser preservados. Os demais são propostas a validar.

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

## F2. Momento diário (proposta, evolui o protótipo)

```
Home ──► cartão "Devocional do dia" ──► [1 Palavra] ──► [2 Leitura] ──► [3 Reflexão] ──► [4 Oração] ──► Concluído
                                          versículo-     passagem        texto +          oração        check + háptica
                                          chave          completa        pergunta         sugerida      "Escrever no diário"
```

- O progresso de etapa é salvo; ao voltar, o botão mostra "Continuar" e abre na etapa onde parou.
- Em Reflexão e Oração: "Escrever no diário" cria um registro do tipo correspondente já vinculado à referência do dia.
- Concluído: o dia é marcado na Caminhada e no calendário semanal da Home.
- Rever: devocional concluído abre em modo leitura com "Rever".

## F3. Leitura da Bíblia (protótipo + ampliação)

```
Bíblia ──► busca ("Jo 3", "Jo 3:16", "graça") ──► resultados agrupados (livros · referências · versículos)
   └─► lista AT/NT ──► livro ──► grade de capítulos ──► leitor
Leitor: título · A− A+ · capítulo anterior/próximo · posição salva automaticamente
```

- "Continuar leitura" na Home abre o último capítulo na posição do último versículo visível.
- Leituras abertas a partir do plano anual não alteram "Continuar leitura" (regra do protótipo).

## F4. Ações em um versículo (protótipo + ampliação)

```
Toque no versículo ──► seleção (pode somar mais versículos)
  ──► bottom sheet: Grifar | Favoritar | Copiar | Compartilhar | Anotação | Adicionar ao diário
       ├─ Grifar/Remover grifo ──► versículo muda de cor (fecha sheet, háptica leve)
       ├─ Favoritar/Remover ──► aparece em Diário › Favoritos
       ├─ Copiar ──► "“texto” — Gênesis 41:5 (BLIVRE)" na área de transferência + toast
       ├─ Compartilhar ──► folha nativa com o mesmo texto
       ├─ Anotação ──► editor curto; ícone discreto ao lado do versículo no leitor
       └─ Adicionar ao diário ──► novo registro com referência + texto citado + campo de reflexão
                                  (rascunho próprio por versículo, como no protótipo)
```

Exemplo: em Gênesis 41:5 o usuário grifa o versículo e depois, independentemente, adiciona-o ao diário. O registro guarda `GEN.41.5`, o texto e a reflexão.

## F5. Diário (protótipo + ampliação)

```
Diário (vazio) ──► ovelha + "Seu diário está em branco" + FAB +
Diário ──► filtro [Tudo | Reflexões | Orações | Favoritos] · busca
   ├─ FAB + ──► escolher "Reflexão" ou "Oração" ──► editor (rascunho automático) ──► Salvar
   └─ registro ──► leitura ──► Editar | Excluir (confirmação, exclusão permanente após sincronizar)
```

## F6. Explorar e planos (protótipo)

```
Explorar ──► filtro [Tudo | Jornadas | Estudos | Planos]
   ├─ Jornada/Estudo ──► lista de leituras + progresso ──► leitura (passagem + orientação + pergunta) ──► Concluir ──► Próxima
   │     └─ ao concluir tudo: "Próximo passo" sugerido
   └─ Bíblia em um ano ──► dia pendente ──► capítulos do dia (marcar só no dia atual) ──► dia concluído
         permite rever dias anteriores e consultar o próximo dia
```

## F7. Caminhada (proposta, nova aba)

```
Caminhada
 ├─ Jornada atual (continuar)
 ├─ Planos em andamento (progresso)
 ├─ Calendário do mês (dias com devocional, leitura, registro)
 ├─ Resumo do período: devocionais concluídos · capítulos lidos · reflexões · orações · tempo
 └─ Histórico (lista cronológica)
```

Linguagem de incentivo sem culpa: "Você esteve com a Palavra em 4 dias deste mês" — nunca "Você perdeu sua sequência".

## F8. Conta e sincronização (protótipo + proposta)

```
Perfil ──► Conectar conta ──► login ──► "Você tem dados neste aparelho. Deseja levá-los para sua conta?"
             [Importar] ──► dados enviados e mesclados
             [Agora não] ──► dados de visitante permanecem locais (opção fica disponível no Perfil)
Perfil ──► Sair ──► volta ao modo visitante com os dados de visitante deste aparelho
Perfil ──► Excluir conta ──► explicação + confirmação digitada ──► exclusão no servidor ──► modo visitante
```

## F9. Perfil e configurações

Perfil (avatar no topo de qualquer aba) → Nome · Conta · Leitura (fonte, tamanho) · Aparência (sistema/claro/escuro) · Notificações (lembrete diário local) · Sincronização · Privacidade · Termos · Sobre · Fontes, licenças e créditos · Sair / Excluir conta.

## Estados obrigatórios em todos os fluxos

Carregando (skeleton discreto, nunca spinner em tela cheia para dados locais) · Vazio (com orientação) · Erro de rede (dados locais intactos, mensagem calma) · Offline (tudo funciona; sincronização pendente indicada só no Perfil).
