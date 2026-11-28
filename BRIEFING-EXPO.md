# VERBUM · Migração para Expo

Use o protótipo web em `dist/` como referência visual e funcional. Migre para React Native com Expo e TypeScript. Mantenha a interface em português e o tema claro. Preserve cores, espaçamento, tipografia editorial e o símbolo V.

## O que já existe

- Boas-vindas e entrada como visitante, com nome de até 30 caracteres. A implementação web do login Google e da sincronização está preparada. Consulte `supabase/CONFIGURACAO.md` para habilitar o provedor.
- Home com devocional, Palavra do dia e atalho para retomar a leitura.
- Bíblia Livre com 66 livros, 1.189 capítulos, busca por referência, seleção de capítulos, tamanho do texto e marcadores. Exiba as palavras marcadas por colchetes na fonte como texto normal, omitindo os colchetes. Aplique a mesma regra aos versículos na tela inicial, no devocional e nas jornadas.
- Devocionais em ciclo de 30 dias, com referências bíblicas, conclusão diária e acesso ao Diário. Preserve a data local editorial de Cuiabá. Na Home, a capa do devocional alterna entre o vale original e três capas editoriais na virada do dia em Cuiabá.
- Explorar com jornadas e estudos, próximos passos após a conclusão e acesso às leituras concluídas. A jornada Conhecendo Jesus traz sete leituras em Marcos. O estudo Como ler a Bíblia tem três leituras sobre contexto, interpretação e aplicação.
- Bíblia em um ano na Home e no Explorar. Mantenha a ordem dos 66 livros e a distribuição dos 1.189 capítulos em 365 dias. Abra no primeiro dia pendente. Permita rever dias anteriores e consultar o próximo dia, com marcação disponível apenas no dia atual. Salve o progresso por capítulo e avance apenas após marcar todos os capítulos do dia como lidos. O calendário não altera o progresso. O plano anual tem progresso próprio e mantém o atalho Continuar leitura na última passagem da leitura livre.
- No leitor, tocar em um versículo abre opções para grifar, remover o grifo ou adicionar ao Diário. Grave o grifo por referência. A nova reflexão começa com o texto e a referência, com rascunho próprio por versículo.
- Diário com criar, editar e excluir reflexões. Perfil com edição do nome e a seção Fontes e créditos, que reúne a atribuição, a licença e as referências da Bíblia e do devocional.
- O código web usa localStorage em `verbum-v1`. O app nativo precisa de armazenamento local próprio. Os dados já guardados no navegador ficam naquele navegador até que se implemente uma exportação ou migração explícita.

## Etapas

1. Crie o projeto Expo. Reutilize os textos de `dist/bible.js` e `dist/devotionals.js`, a identidade e os recursos WebP. Use componentes nativos e respeite a área segura, teclado e rolagem. Mantenha o modo visitante funcional com persistência local.
2. Teste as telas no Expo Go. Rode `npx expo start --go` e escaneie o QR code no celular. Se a rede local impedir a conexão, teste `npx expo start --go --tunnel`. O endereço `exp://` é gerado pelo servidor de desenvolvimento.
3. Implemente o login Google com Supabase Auth e uma development build do Expo. Configure o esquema de retorno e as URLs autorizadas. Mantenha o segredo do Google fora do código, no provedor de autenticação. Deixe o app utilizável como visitante durante a configuração.
4. Sincronize o progresso por conta com regras de acesso por usuário no banco. Preserve o Diário local e ofereça importação explícita ao conectar uma conta. Trate falhas de rede sem sobrescrever dados ou perder rascunhos.
5. Teste no Android e em outro aparelho. Com a mesma conta, verifique a última leitura, os favoritos, o progresso e as reflexões. Use também uma segunda conta para verificar o isolamento. Teste o retorno após fechar o app e o acesso sem conta.

## Referências oficiais

- [Rodar no celular com Expo Go](https://docs.expo.dev/get-started/start-developing/)
- [Autenticação e development builds](https://docs.expo.dev/guides/authentication/)
- [Login Google no Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
