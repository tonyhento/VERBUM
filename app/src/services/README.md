# services/

Integrações com o sistema operacional e serviços externos, isoladas das telas.

Nenhum serviço externo (rede) está configurado. Serviços do sistema operacional em uso e previstos:

| Serviço                                      | Etapa                        | Observação                       |
| -------------------------------------------- | ---------------------------- | -------------------------------- |
| `supabase.ts` (cliente com chave publicável) | Autenticação / sincronização | Nunca usar service role no app   |
| `auth/` (Apple, Google, e-mail com código)   | Autenticação                 | D-004, D-005                     |
| `sync/` (fila e envio por entidade)          | Sincronização                | D-007                            |
| `share.ts` ✅                                 | Bíblia (Etapa 2)             | `copyText` (expo-clipboard) e `shareText` (`Share` nativo) |
| `feedback.ts` ✅                              | Bíblia (Etapa 2)             | Háptica discreta (expo-haptics); falhas são ignoradas |
| `notifications.ts`                           | Etapa 7                      | Lembrete diário local            |
