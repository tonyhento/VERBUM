# Publicar o VERBUM no servidor

O site e o app prontos ficam na pasta `publicar/`, que vai para o GitHub junto com o código. O servidor pega de lá.

## 1. Liberar o login (antes de publicar)

1. **Google Cloud** → APIs e serviços → Credenciais → cliente **VERBUM Web (Supabase)** → **URIs de redirecionamento autorizados** → adicionar e salvar:
   `https://wketnhijteyiebbmjvby.supabase.co/auth/v1/callback`
2. **Supabase** → projeto `verbum-dev` → Authentication → URL Configuration → **Redirect URLs** → adicionar e salvar:
   `https://hentony.duckdns.org:3400/app/retorno.html`
3. Para outras pessoas entrarem: **Google Cloud** → Google Auth Platform → Público → **Publicar app**. Em modo de teste, só entram os usuários de teste.

## 2. Enviar para o GitHub (PowerShell, no seu PC)

```powershell
cd C:\Users\Toninho\VERBUM
git add -A
git commit -m "Site de apresentação e app instalável"
git push origin HEAD
```

## 3. Atualizar no servidor (quem cuida dele)

```bash
rm -rf /tmp/verbum
git clone --depth 1 https://github.com/tonyhento/VERBUM.git /tmp/verbum
sudo python3 /tmp/verbum/servidor/instalar.py
```

O instalador mexe só no bloco da porta 3400 do nginx: guarda uma cópia, põe o site em `/var/www/verbum-site`, testa e recarrega o nginx. Se algo falhar, volta como estava.

## 4. Conferir

- `https://hentony.duckdns.org:3400/` mostra o site.
- **Abrir o VERBUM** abre o app, e um registro do Diário continua lá depois de recarregar.
- **Entrar** → Continuar com Google volta para o Perfil com a sua conta.

Para desfazer: `sudo python3 /tmp/verbum/servidor/instalar.py desfazer`

## 5. Instalar no celular

- **Android:** abra o endereço no Chrome → **Instalar**.
- **iPhone:** abra no Safari → Compartilhar → **Adicionar à Tela de Início**.

## Gerar de novo depois de mudar o site ou o app

```powershell
cd C:\Users\Toninho\VERBUM\app
npm install
npm run build:web
```

Depois, repita os passos 2 e 3.
