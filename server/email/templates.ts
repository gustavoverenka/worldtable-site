export type EmailContent = { subject: string; text: string; html: string }
export type EmailKind = 'verification' | 'password-reset'

function escape(value: string) {
  return value.replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!,
  )
}

export function renderEmail(kind: EmailKind, value: string): EmailContent {
  const verification = kind === 'verification'
  if (verification && !/^\d{6}$/.test(value)) throw new Error('Código de email inválido.')
  if (!verification && !['https:', 'http:'].includes(new URL(value).protocol))
    throw new Error('Link de email inválido.')
  const copy = {
    verification: {
      subject: 'Seu código de confirmação do WorldTable',
      label: 'CONFIRMAÇÃO DE EMAIL',
      title: 'Seu próximo mundo<br>começa aqui.',
      intro:
        'Falta só confirmar seu email para ativar sua conta. Use o código abaixo no WorldTable.',
      hint: 'Válido por 5 minutos · Uso único',
      action: '',
      note: 'Se você solicitar outro código, apenas o mais recente será válido.',
    },
    'password-reset': {
      subject: 'Redefinir sua senha no WorldTable',
      label: 'RECUPERAÇÃO DE ACESSO',
      title: 'Redefina sua senha.',
      intro:
        'Recebemos uma solicitação para redefinir sua senha. Use o botão abaixo para escolher uma nova.',
      hint: 'Válido por 15 minutos · Uso único',
      action: 'Criar nova senha',
      note: 'Sua senha atual continua funcionando até você concluir esta alteração.',
    },
  }[kind]
  const safeValue = escape(value)
  const action = verification
    ? `<div style="background:#080b14;border:1px solid #2b354f;border-radius:16px;padding:24px 12px;text-align:center;font-family:'Courier New',monospace;font-size:40px;font-weight:700;letter-spacing:8px;color:#f4f6fb">${safeValue}</div>`
    : `<table role="presentation" cellspacing="0" cellpadding="0"><tr><td bgcolor="#4a74ff" style="border-radius:12px;text-align:center"><a href="${safeValue}" style="display:inline-block;padding:16px 24px;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none">${copy.action}</a></td></tr></table>`
  const fallback =
    !verification
      ? `<p style="font-size:12px;line-height:1.7;color:#a4aec4;margin-top:24px">Se o botão não abrir, copie este link:<br><a href="${safeValue}" style="color:#9eb7ff;word-break:break-all">${safeValue}</a></p>`
      : ''
  const titleText = copy.title.replace('<br>', ' ')
  const text = `${copy.subject}\n\n${titleText}\n\n${copy.intro}\n\n${value}\n\n${copy.hint}\n\n${copy.note}\n\nSe você não solicitou esta ação, ignore este email.\n\nWorldTable`
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>${escape(copy.subject)}</title></head>
<body style="margin:0;padding:0;background:#03050a;color:#f4f6fb;font-family:Arial,Helvetica,sans-serif">
<div style="display:none;font-size:1px;line-height:1px;max-height:0;overflow:hidden;opacity:0">${escape(verification ? 'Confirme seu email para começar sua próxima aventura. Código válido por 5 minutos.' : copy.intro)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#03050a"><tr><td align="center" style="padding:40px 16px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px"><tr><td style="padding:0 8px 28px"><span style="font-size:25px;font-weight:bold;letter-spacing:-1px;color:#f4f6fb">WorldTable<span style="color:#7be7ff">.</span></span><br><span style="font-size:9px;letter-spacing:4px;color:#8a96af"></span></td></tr>
<tr><td bgcolor="#111522" style="background:linear-gradient(145deg,#172440 0%,#111522 45%,#0c101b 100%);border:1px solid #2c3446;border-radius:24px;padding:36px 28px">
<p style="margin:0 0 24px;font-size:10px;letter-spacing:3px;color:#9eb7ff">${copy.label}</p>
<h1 style="margin:0 0 20px;font-family:'Courier New',monospace;font-weight:400;font-size:34px;line-height:1.1;letter-spacing:-1.5px;color:#f4f6fb">${copy.title}</h1>
<p style="font-size:15px;line-height:1.8;color:#b9c1d2;margin:0 0 28px">${copy.intro}</p>
${action}<p style="font-size:11px;line-height:1.6;text-align:${verification ? 'center' : 'left'};color:#95a1ba;margin:16px 0 28px">${copy.hint}</p>
<div style="border-top:1px solid #2c3446;padding-top:22px"><p style="font-size:12px;line-height:1.8;color:#b9c1d2;margin:0">${copy.note}</p><p style="font-size:12px;line-height:1.8;color:#8995ad;margin:12px 0 0">Se você não solicitou esta ação, ignore este email.</p></div>${fallback}
</td></tr><tr><td style="padding:26px 8px;font-size:11px;line-height:1.8;color:#73809a">Seu espaço para descobrir. Sua próxima aventura para criar.<br><span style="color:#525e73">WorldTable · Mensagem automática</span></td></tr></table>
</td></tr></table></body></html>`
  return { subject: copy.subject, text, html }
}
