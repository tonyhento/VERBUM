# services/

Integrações com o sistema operacional e serviços externos, isoladas das telas.

Nenhum serviço externo (rede) está configurado. Serviços do sistema operacional e previstos:

| Serviço                                      | Etapa                        | Observação                       |
| -------------------------------------------- | ---------------------------- | -------------------------------- |
| `supabase.ts` (cliente com chave publicável) | Autenticação / sincronização | Nunca usar service role no app   |
| `auth/` (Apple, Google, e-mail com código)   | Autenticação                 | D-004, D-005                     |
| `sync/` (fila e envio por entidade)          | Sincronização                | D-007                            |
| `share.ts` / `clipboard.ts`                  | Bíblia (Etapa 2)             | Copiar e compartilhar versículos |
| `notifications.ts`                           | Etapa 7                      | Lembrete diário local            |
