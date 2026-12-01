# Contas e e-mail

O site usa Better Auth com PostgreSQL. O Fastify serve o frontend e a API em
uma única origem. O catálogo e a busca continuam acessíveis sem conta.

Para hospedagem gerenciada, siga [Publicar na Vercel](vercel.md).

## Produção em servidor próprio

Use Node 24, PostgreSQL e um remetente autorizado pelo seu provedor SMTP.
Defina estas variáveis no ambiente do servidor:

| Variável | Valor |
| --- | --- |
| `NODE_ENV` | `production` |
| `APP_ORIGIN` | URL HTTPS pública, como `https://worldtable.exemplo.com` |
| `DATABASE_URL` | URL do PostgreSQL de produção |
| `BETTER_AUTH_SECRET` | Segredo aleatório e persistente de pelo menos 32 caracteres |
| `EMAIL_MODE` | `smtp` |
| `EMAIL_FROM` | Nome e endereço autorizados, como `WorldTable <conta@exemplo.com>` |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` | Dados fornecidos pelo provedor |
| `SMTP_PORT`, `SMTP_SECURE` | `465` e `true` para TLS implícito, ou `587` e `false` para STARTTLS |
| `API_HOST`, `API_PORT` | Interface e porta de escuta. Padrão `127.0.0.1:3001` |
| `TRUST_PROXY` | `true` apenas atrás de um único proxy confiável que sobrescreve os cabeçalhos encaminhados |

Rode `npm ci`, `npm run build`, `npm run db:migrate` e `npm start`. Na
implantação, aplique as migrações antes de iniciar o aplicativo. Termine o
HTTPS no proxy e encaminhe o site e `/api/*` para o mesmo Fastify. Mantenha a
porta interna fora de acesso público quando confiar no proxy. A configuração
fornecida usa uma instância do aplicativo, com limites de requisição por processo.

O repositório guarda o código. A autenticação precisa do processo Node e do banco
em execução, inclusive quando o frontend é servido por hospedagem estática.
Use uma instalação com PostgreSQL próprio. As credenciais ficam no ambiente do servidor.

## Fluxo

- O cadastro envia um código de seis dígitos com validade de cinco minutos. O reenvio substitui o código anterior e a verificação aceita até cinco tentativas por código.
- O login exige e-mail confirmado. A sessão usa cookie HttpOnly e, em produção, Secure.
- A recuperação envia um link pessoal de uso único que expira em 15 minutos. Redefinir a senha encerra as sessões anteriores.
- As telas de conta e suas dependências só são baixadas ao abrir essas rotas.

Na primeira validação em produção, use uma conta de teste e confirme a entrega do
código e do link de recuperação no endereço escolhido.
