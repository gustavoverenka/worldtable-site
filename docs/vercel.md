# Publicar o WorldTable na Vercel

A Vercel serve o catálogo como frontend estático e a autenticação como uma
Vercel Function Node.js no mesmo domínio. O Neon guarda contas e sessões.
O Resend entrega os códigos e links de recuperação por e-mail.

## 1. Preparar o PostgreSQL

Crie um banco Neon dedicado ao WorldTable. No painel **Connect** do Neon, copie
duas URLs para a mesma branch e o mesmo banco.

- Use a URL com **Connection pooling** ativado em `DATABASE_URL` na Vercel.
- Use a URL **direta**, com pooling desativado, para rodar as migrações do Drizzle.

Abra um terminal PowerShell 7 no repositório, já com Node 24 instalado, e
aplique as migrações à URL direta. A variável vale só para este terminal.

```powershell
npm ci
$env:DATABASE_URL_UNPOOLED = Read-Host 'Cole a URL direta do PostgreSQL' -MaskInput
npm run db:migrate
Remove-Item Env:DATABASE_URL_UNPOOLED
```

Repita a migração antes de publicar versões com mudanças no banco. A Vercel
usa apenas a URL com pool em runtime. [Conexões com pool no Neon](https://neon.com/docs/connect/connection-pooling)

## 2. Configurar o e-mail

No Resend, adicione um domínio ou subdomínio que você controla, como
`mail.seudominio.com`. Copie os registros SPF e DKIM indicados pelo painel
para o DNS e aguarde o status **Verified**. Crie uma chave **Sending access**
para esse domínio e escolha um remetente como
`WorldTable <contas@mail.seudominio.com>`. O endereço público do site ainda
pode ser `*.vercel.app`. [Domínios no Resend](https://resend.com/docs/dashboard/domains/introduction)

Mantenha o rastreamento de cliques desativado no domínio de envio. Os links
de recuperação devem abrir diretamente o domínio público do WorldTable.

## 3. Importar e publicar

1. Na Vercel, clique em **Add New → Project** e importe
   [`gustavoverenka/worldtable-site`](https://github.com/gustavoverenka/worldtable-site).
2. Use a branch de produção `main`, o preset **Vite**, o diretório raiz do
   repositório e **Node.js 24.x**. O `vercel.json` já define o build, a pasta
   `dist`, o roteamento das páginas e a função.
3. Adicione as variáveis abaixo no ambiente **Production**. Banco, segredo e
   chave do Resend ficam no servidor, sem o prefixo `VITE_`.
4. Clique em **Deploy**. Se você salvou variáveis depois do primeiro deploy,
   faça **Redeploy**.

| Variável | Preencha com |
| --- | --- |
| `DATABASE_URL` | URL **com pool** do banco Neon |
| `BETTER_AUTH_SECRET` | Segredo aleatório, exclusivo do projeto |
| `RESEND_API_KEY` | Chave de envio do Resend |
| `EMAIL_FROM` | Remetente autorizado, como `WorldTable <contas@mail.seudominio.com>` |
| `APP_ORIGIN` | URL HTTPS estável do site, como `https://worldtable-site.vercel.app`. Opcional se `VERCEL_PROJECT_PRODUCTION_URL` estiver disponível e apontar para o domínio que você vai apresentar. |

Gere o segredo localmente e cole o resultado na Vercel:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Para esta configuração, a função já usa `EMAIL_MODE=resend`; variáveis SMTP
são opcionais para instalações que usam outro provedor. Use o domínio estável
listado em **Settings → Domains** durante a apresentação. O login e os links
de recuperação usam a origem configurada. [Variáveis de ambiente na Vercel](https://vercel.com/docs/environment-variables/managing-environment-variables)

## 4. Ensaiar a apresentação

1. Abra `https://SEU-DOMINIO/api/health`. O resultado esperado é
   `{"status":"ok"}`, que confirma a conexão com o PostgreSQL e as migrações.
2. Abra `/criar-conta` em janela anônima. Cadastre um e-mail que você controla,
   receba o código, confirme e entre.
3. Recarregue `/conta`, saia e solicite recuperação da senha. Abra o e-mail,
   redefina a senha e entre novamente.
4. Abra uma rota do catálogo por URL direta, como `/explorar/mod`, para validar
   que a navegação também funciona após recarregar a página.

Se a saúde retorna `503`, confira as variáveis de produção e o banco usado
na migração. Se o cadastro abre, mas o código não chega, confira os registros
de envio no Resend, o domínio do remetente e a caixa de spam. Um `200` na
saúde verifica o banco. O cadastro de teste verifica a entrega real.

Para repetir os testes localmente com o PostgreSQL do Compose migrado, rode
`npm run test:vercel`. Esse teste simula a resposta HTTPS do Resend. Rode
`npm run test:integration` com o Mailpit ativo para conferir o fluxo SMTP local.
