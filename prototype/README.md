# Protótipo web do VERBUM (referência)

Esta pasta guarda o protótipo web original, **somente para consulta**. Não edite estes arquivos: eles são a referência visual, funcional e de conteúdo para o app nativo em `app/`.

| Caminho | Conteúdo |
| --- | --- |
| `dist/` | App web (HTML, CSS, JS), Bíblia Livre (`bible.js`), devocionais, imagens WebP aprovadas |
| `supabase/` | SQL da sincronização web e guia de configuração |
| `BRIEFING-EXPO.md` | Briefing original da migração para Expo |
| `ERRATA-BIBLIA.md` | Correções aplicadas ao texto da Bíblia Livre |

## Como abrir o protótipo

O protótipo não tem build. Sirva a pasta `dist/` com qualquer servidor estático, a partir da raiz do repositório:

```
npx serve prototype/dist
```

Depois abra o endereço mostrado (normalmente `http://localhost:3000`). Abrir o `index.html` direto pelo explorador de arquivos também funciona na maioria dos navegadores.

O login com Google e a sincronização ficam inativos enquanto `dist/sync-config.js` estiver vazio. Não coloque chaves reais neste arquivo dentro do repositório.

## Integridade

Os arquivos foram movidos sem alteração de conteúdo no commit "chore: mover protótipo para prototype/". As somas SHA-256 estão em `CHECKSUMS.sha256`. Para conferir (no Git Bash, no Windows), a partir da raiz do repositório:

```
cd prototype && sha256sum -c CHECKSUMS.sha256
```
