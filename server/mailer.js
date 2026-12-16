/**
 * mailer.js
 * Sistema de envio de e-mails via SMTP próprio (100% gratuito)
 * Suporta Ativação de Conta, Validação de Menores (ECA) e Recuperação de Senha.
 */

import nodemailer from 'nodemailer';

export class Mailer {
  constructor(config = {}) {
    this.enabled = config.SMTP_ENABLED === 'true' || config.SMTP_ENABLED === true;
    this.from = config.SMTP_FROM || '"Ilha Lua - Takuna" <no-reply@kidslearncode.local>';
    this.publicUrl = config.PUBLIC_URL || 'http://localhost:8080';

    if (this.enabled && config.SMTP_HOST && config.SMTP_USER) {
      this.transporter = nodemailer.createTransport({
        host: config.SMTP_HOST,
        port: parseInt(config.SMTP_PORT || '587', 10),
        secure: config.SMTP_SECURE === 'true' || config.SMTP_PORT === '465',
        auth: {
          user: config.SMTP_USER,
          pass: config.SMTP_PASS
        },
        tls: {
          rejectUnauthorized: false
        }
      });
      console.log(`[Mailer] Servidor SMTP configurado via ${config.SMTP_HOST}:${config.SMTP_PORT}`);
    } else {
      this.transporter = null;
      console.log('[Mailer] Modo de envio direto simulado (SMTP desativado no .env). Links serão exibidos no console do servidor.');
    }
  }

  async sendConfirmationEmail({ email, token, nickname = 'Aventureiro', isMinor = false, parentEmail = null, publicUrl = null }) {
    const rootUrl = (publicUrl || this.publicUrl || 'http://localhost:8080').replace(/\/$/, '');
    const confirmationLink = isMinor 
      ? `${rootUrl}/parent-portal.html?action=verify&token=${encodeURIComponent(token)}`
      : `${rootUrl}/api/auth/confirm-email?token=${encodeURIComponent(token)}`;
    const targetEmail = isMinor && parentEmail ? parentEmail : email;

    const subject = isMinor
      ? `Autorizar acesso de ${nickname} — Takuna`
      : `Confirme seu e-mail — Takuna`;

    const html = `
      <div style="font-family: 'Nunito', Arial, sans-serif; background-color: #f8f8f0; padding: 28px 12px; color: #794f27;">
        <div style="max-width: 500px; margin: 0 auto; background: #fdfbf7; border: 3px solid #7a583e; border-radius: 22px; padding: 26px 24px; text-align: center;">
          <h2 style="color: #794f27; margin: 0 0 12px; font-size: 21px;">
            ${isMinor ? 'Autorizar acesso' : 'Confirme seu e-mail'}
          </h2>
          <p style="font-size: 15px; line-height: 1.5; color: #725d42; margin: 0 0 22px;">
            ${isMinor
              ? `<strong>${nickname}</strong> pediu cadastro no Takuna. Confirme abaixo para liberar o acesso.`
              : `Olá, <strong>${nickname}</strong>! Clique abaixo para ativar seu acesso à Ilha Lua.`
            }
          </p>
          <div style="margin: 0 0 18px;">
            <a href="${confirmationLink}" style="background-color: #19c8b9; color: #ffffff; text-decoration: none; padding: 13px 32px; font-size: 15px; font-weight: bold; border-radius: 50px; display: inline-block; box-shadow: 0 4px 0 #0f8e83;">
              ${isMinor ? 'Autorizar e Verificar' : 'Confirmar E-mail'}
            </a>
          </div>
          <p style="font-size: 12px; color: #8a7b66; margin: 0;">
            <a href="${confirmationLink}" style="color: #0f8e83; font-weight: 700;">Abrir link</a>
          </p>
        </div>
      </div>
    `;

    return this._dispatchEmail(targetEmail, subject, html, confirmationLink);
  }

  async sendPasswordResetEmail({ email, token, nickname = 'Aventureiro', publicUrl = null }) {
    const rootUrl = publicUrl || this.publicUrl || 'http://localhost:8080';
    const resetLink = `${rootUrl.replace(/\/$/, '')}/api/auth/reset-password?token=${encodeURIComponent(token)}`;
    const subject = `Redefinir senha — Takuna`;
    const text = `Olá, ${nickname}! Redefina sua senha (válido por 1 hora): ${resetLink}`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; background-color: #f8f8f0; font-family: 'Nunito', Arial, sans-serif;">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f8f8f0; padding: 28px 12px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 500px; background-color: #fdfbf7; border: 3px solid #7a583e; border-radius: 22px; padding: 26px 24px; text-align: center;">
                <tr>
                  <td style="padding-bottom: 12px;">
                    <h2 style="color: #794f27; margin: 0; font-size: 21px; font-weight: 800;">Redefinir senha</h2>
                  </td>
                </tr>
                <tr>
                  <td style="color: #725d42; font-size: 15px; line-height: 1.5; padding-bottom: 22px;">
                    Olá, <strong>${nickname}</strong>! Clique abaixo para criar uma nova senha.
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding: 0 0 18px 0;">
                    <table role="presentation" border="0" cellspacing="0" cellpadding="0">
                      <tr>
                        <td align="center" bgcolor="#ea580c" style="border-radius: 50px; box-shadow: 0 4px 0 #9a3412;">
                          <a href="${resetLink}" target="_blank" rel="noopener noreferrer" style="font-size: 15px; font-family: 'Nunito', Arial, sans-serif; font-weight: bold; color: #ffffff; text-decoration: none; padding: 13px 32px; border-radius: 50px; display: inline-block; border: 1px solid #ea580c;">
                            Redefinir Senha
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="color: #8a7b66; font-size: 12px; line-height: 1.45;">
                    Válido por 1 hora &bull; <a href="${resetLink}" target="_blank" rel="noopener noreferrer" style="color: #ea580c; font-weight: 700;">Abrir link</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    return this._dispatchEmail(email, subject, html, resetLink, text);
  }

  async _dispatchEmail(to, subject, html, directLink, text = null) {
    if (this.transporter && this.enabled) {
      try {
        const mailOptions = {
          from: this.from,
          to,
          subject,
          html
        };
        if (text) {
          mailOptions.text = text;
        }
        const info = await this.transporter.sendMail(mailOptions);
        console.log(`[Mailer] E-mail enviado com sucesso para ${to}: ${info.messageId}`);
        return { success: true, messageId: info.messageId };
      } catch (err) {
        console.error(`[Mailer] Erro ao disparar via SMTP para ${to}:`, err.message);
        return { success: false, error: err.message, link: directLink };
      }
    } else {
      console.log(`\n======================================================`);
      console.log(`[SIMULACAO DE E-MAIL - SMTP DESATIVADO]`);
      console.log(`Para: ${to}`);
      console.log(`Assunto: ${subject}`);
      console.log(`Link de Ação: ${directLink}`);
      console.log(`======================================================\n`);
      return { success: true, simulated: true, link: directLink };
    }
  }
}
