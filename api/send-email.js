/**
 * Vercel Serverless Function: /api/send-email
 * Dispara e-mails transacionais com remetente no-reply via Resend.
 * Env vars necessárias no Vercel:
 *  - RESEND_API_KEY
 *  - RESEND_FROM_EMAIL (ex: "Ilha Lua - KidsLearnCode <no-reply@seudominio.com.br>")
 */

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildEmailTemplate(type, payload = {}) {
  const baseWrapper = (title, bodyHtml) => `
    <div style="font-family: 'Nunito', Arial, sans-serif; background: #f8f8f0; padding: 28px 16px; color: #725d42;">
      <div style="max-width: 560px; margin: 0 auto; background: #fdfbf7; border: 2px solid #c4b89e; border-radius: 20px; overflow: hidden;">
        <div style="background: #19c8b9; padding: 20px 24px; text-align: center;">
          <h1 style="margin: 0; color: #ffffff; font-size: 20px; letter-spacing: 0.5px;">Ilha Lua • KidsLearnCode</h1>
        </div>
        <div style="padding: 24px;">
          <h2 style="margin: 0 0 12px 0; color: #794f27; font-size: 18px;">${title}</h2>
          ${bodyHtml}
          <hr style="border: none; border-top: 1px solid #e5dcc5; margin: 24px 0 14px 0;" />
          <p style="margin: 0; font-size: 12px; color: #8a7b66;">
            Este é um e-mail automático enviado por um endereço no-reply. Por favor, não responda esta mensagem.
          </p>
        </div>
      </div>
    </div>
  `;

  if (type === 'parent_invite') {
    const childName = escapeHtml(payload.childName || 'seu filho(a)');
    const childEmail = escapeHtml(payload.childEmail || '');
    const portalUrl = escapeHtml(payload.portalUrl || 'https://kids-learn-code.vercel.app/parent-portal.html');
    return {
      subject: `Autorização do Responsável (ECA) — Acesso de ${childName} à Ilha Lua`,
      html: baseWrapper(
        'Autorização Parental Necessária',
        `
          <p style="line-height: 1.6; margin: 0 0 12px 0;">
            Olá! <strong>${childName}</strong> (${childEmail}) criou uma conta na plataforma educativa <strong>KidsLearnCode (Ilha Lua)</strong> e informou seu e-mail como responsável legal.
          </p>
          <p style="line-height: 1.6; margin: 0 0 16px 0;">
            Conforme o ECA (Lei 8.069/90), para concluir a aprovação e acompanhar o progresso pedagógico e o limite diário de uso (30min, 1h, 2h, 4h ou ilimitado), acesse o Portal dos Pais abaixo para fazer seu cadastro, enviar um documento com foto e realizar a verificação facial:
          </p>
          <div style="text-align: center; margin: 22px 0;">
            <a href="${portalUrl}" style="display: inline-block; background: #19c8b9; color: #ffffff; text-decoration: none; font-weight: 800; padding: 12px 26px; border-radius: 50px; border-bottom: 4px solid #0f8e83;">
              Acessar Portal dos Pais
            </a>
          </div>
          <p style="font-size: 13px; color: #8a7b66; word-break: break-all;">
            Ou copie e cole o link no navegador:<br />${portalUrl}
          </p>
        `
      )
    };
  }

  if (type === 'payment_receipt') {
    const amountFormatted = escapeHtml(payload.amountFormatted || 'R$ 29,90');
    const childEmail = escapeHtml(payload.childEmail || '');
    const billingId = escapeHtml(payload.billingId || 'PIX');
    return {
      subject: 'Recibo de Pagamento — KidsLearnCode (Ilha Lua)',
      html: baseWrapper(
        'Pagamento Confirmado!',
        `
          <p style="line-height: 1.6; margin: 0 0 12px 0;">
            Recebemos a confirmação do seu pagamento via <strong>Pix (AbacatePay)</strong>.
          </p>
          <div style="background: #f7f3df; border: 1.5px solid #c4b89e; border-radius: 14px; padding: 14px; margin: 16px 0;">
            <p style="margin: 4px 0;"><strong>Conta liberada:</strong> ${childEmail}</p>
            <p style="margin: 4px 0;"><strong>Valor pago:</strong> ${amountFormatted}</p>
            <p style="margin: 4px 0;"><strong>Referência:</strong> ${billingId}</p>
          </div>
          <p style="line-height: 1.6; margin: 0;">
            O acesso completo à Ilha Lua já está ativo!
          </p>
        `
      )
    };
  }

  if (type === 'child_authorized') {
    const childName = escapeHtml(payload.childName || 'Aventureiro');
    const gameUrl = escapeHtml(payload.gameUrl || 'https://kids-learn-code.vercel.app');
    return {
      subject: 'Seu Passaporte da Ilha Lua foi Autorizado!',
      html: baseWrapper(
        `Tudo pronto, ${childName}!`,
        `
          <p style="line-height: 1.6; margin: 0 0 16px 0;">
            Sua conta na <strong>Ilha Lua (KidsLearnCode)</strong> foi autorizada e ativada! Agora você já pode entrar na ilha, explorar e completar os desafios de programação.
          </p>
          <div style="text-align: center; margin: 22px 0;">
            <a href="${gameUrl}" style="display: inline-block; background: #19c8b9; color: #ffffff; text-decoration: none; font-weight: 800; padding: 12px 26px; border-radius: 50px; border-bottom: 4px solid #0f8e83;">
              Entrar na Ilha Lua
            </a>
          </div>
        `
      )
    };
  }

  return null;
}

export async function sendResendEmail({ to, type, payload }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return {
      ok: false,
      skipped: true,
      error: 'RESEND_API_KEY não configurada nas variáveis de ambiente do Vercel.'
    };
  }

  const from = process.env.RESEND_FROM_EMAIL || 'KidsLearnCode <no-reply@kidslearncode.com.br>';
  const template = buildEmailTemplate(type, payload);
  if (!template) {
    return { ok: false, error: 'Tipo de e-mail inválido.' };
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: template.subject,
      html: template.html
    })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    return { ok: false, error: data?.message || 'Erro ao enviar e-mail via Resend.' };
  }

  return { ok: true, id: data?.id || null };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { to, type, payload } = req.body || {};
  if (!to || !String(to).includes('@') || !type) {
    res.status(400).json({ error: 'Parâmetros "to" e "type" são obrigatórios.' });
    return;
  }

  const allowedPublicTypes = ['parent_invite'];
  if (!allowedPublicTypes.includes(type)) {
    res.status(403).json({ error: 'Tipo de e-mail não permitido neste endpoint.' });
    return;
  }

  try {
    const result = await sendResendEmail({ to: String(to).trim().toLowerCase(), type, payload });
    if (!result.ok) {
      res.status(result.skipped ? 503 : 502).json({ success: false, error: result.error });
      return;
    }
    res.status(200).json({ success: true, id: result.id });
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || 'Erro interno ao enviar e-mail.' });
  }
}
