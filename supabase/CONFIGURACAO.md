# Login com Google e sincronização

A conta Google identifica a pessoa. O Supabase guarda, por usuário, o progresso dos planos e dos devocionais, a última leitura livre, os grifos, as passagens salvas e o Diário. As políticas de acesso da tabela permitem a cada usuário acessar somente a própria linha. A alteração fica no navegador enquanto aguarda sincronização.

## Configuração

1. No SQL Editor do projeto Supabase, execute `supabase/sync.sql`.
2. No Google Cloud, crie um cliente OAuth do tipo **Aplicativo da Web**. Em **URIs de redirecionamento autorizados**, use a URL de callback mostrada no provedor Google do Supabase, normalmente `https://<projeto>.supabase.co/auth/v1/callback`. Configure a tela de consentimento e os usuários de teste, quando aplicável.
3. Em **Authentication → Providers → Google** no Supabase, habilite o provedor e preencha o Client ID e o Client Secret do Google. O segredo fica no Supabase.
4. Em **Authentication → URL Configuration**, configure o endereço do protótipo como Site URL e inclua a URL exata de retorno (com a barra final para a página inicial) em **Redirect URLs**. Use o endereço pelo qual os usuários abrem o VERBUM.
5. Em `dist/sync-config.js`, preencha `url` com a URL do projeto Supabase e `publishableKey` com a chave pública `sb_publishable_…`. Publique a configuração com o protótipo. A chave de serviço e o segredo do Google ficam fora do frontend.
6. Entre com a mesma conta em dois navegadores. Crie uma nota e um grifo no primeiro e confirme a sincronização no segundo. Depois, entre com outra conta para conferir o isolamento. Para dados feitos como visitante, use **Perfil → Importar dados de visitante**.

## Referências oficiais

- [Login com Google no Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
- [URLs de redirecionamento](https://supabase.com/docs/guides/auth/redirect-urls)
- [Segurança do Data API](https://supabase.com/docs/guides/database/secure-data)
