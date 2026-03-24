import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly resend: Resend | null = null;
  private readonly fromAddress: string;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('RESEND_KEY');
    this.fromAddress = this.configService.get<string>('MAIL_FROM') ?? 'Bajos Placeres <onboarding@resend.dev>';

    if (!apiKey) {
      this.logger.warn('Mail service not configured — set RESEND_KEY in .env to enable email sending');
    } else {
      this.resend = new Resend(apiKey);
      this.logger.log('Resend mail service initialized');
    }
  }

  async sendWelcomeEmail(email: string, tempPassword: string): Promise<void> {
    if (!this.resend) {
      this.logger.warn(`Mail not configured — skipping welcome email to ${email}`);
      return;
    }

    const html = this.buildWelcomeTemplate(email, tempPassword);

    try {
      const { error } = await this.resend.emails.send({
        from: this.fromAddress,
        to: email,
        subject: 'Bienvenido a Bajos Placeres — Tus credenciales de acceso',
        html,
      });
      if (error) {
        this.logger.error(`Failed to send welcome email to ${email}: ${error.message}`);
      } else {
        this.logger.log(`Welcome email sent to ${email}`);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(`Failed to send welcome email to ${email}: ${message}`);
    }
  }

  private buildWelcomeTemplate(email: string, tempPassword: string): string {
    return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Bienvenido a Bajos Placeres</title>
</head>
<body style="margin:0;padding:0;background-color:#0d0d0d;font-family:'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#0d0d0d;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#141414;border-radius:12px;overflow:hidden;border:1px solid #2a2a2a;">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#1a1a1a 0%,#111111 100%);padding:36px 40px;text-align:center;border-bottom:2px solid #e8c36b;">
              <div style="display:inline-block;">
                <span style="font-size:13px;font-weight:700;letter-spacing:4px;color:#e8c36b;text-transform:uppercase;">Bajos Placeres</span>
              </div>
              <div style="margin-top:14px;">
                <span style="font-size:24px;font-weight:700;color:#f0f0f0;letter-spacing:0.5px;">Bienvenido a la plataforma</span>
              </div>
              <div style="margin-top:8px;">
                <span style="font-size:14px;color:#888888;">Tu cuenta ha sido creada exitosamente</span>
              </div>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:36px 40px;">
              <p style="margin:0 0 20px 0;font-size:15px;color:#cccccc;line-height:1.7;">
                Hola, tu compra ha sido procesada y ya tienes acceso a todos los picks y análisis diarios de <strong style="color:#e8c36b;">Bajos Placeres</strong>.
              </p>
              <p style="margin:0 0 28px 0;font-size:15px;color:#cccccc;line-height:1.7;">
                A continuación encontrarás tus credenciales de acceso temporales:
              </p>

              <!-- Credentials box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#1e1e1e;border-radius:8px;border:1px solid #2e2e2e;margin-bottom:28px;">
                <tr>
                  <td style="padding:24px 28px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding-bottom:16px;border-bottom:1px solid #2e2e2e;">
                          <div style="font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#666666;margin-bottom:6px;">Usuario</div>
                          <div style="font-size:16px;color:#f0f0f0;font-weight:500;">${email}</div>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding-top:16px;">
                          <div style="font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#666666;margin-bottom:6px;">Contraseña temporal</div>
                          <div style="display:inline-block;background-color:#111111;border:1px solid #e8c36b33;border-radius:6px;padding:10px 16px;">
                            <span style="font-size:18px;font-weight:700;color:#e8c36b;letter-spacing:2px;font-family:'Courier New',monospace;">${tempPassword}</span>
                          </div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- CTA button -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
                <tr>
                  <td align="center">
                    <a href="${this.configService.get<string>('FRONTEND_URL') ?? 'http://localhost:3001'}/login"
                       style="display:inline-block;background:linear-gradient(135deg,#e8c36b,#d5a739);color:#0d0d0d;font-size:14px;font-weight:700;letter-spacing:1px;text-decoration:none;padding:14px 40px;border-radius:8px;text-transform:uppercase;">
                      Iniciar sesión
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Warning -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#1a1500;border-radius:8px;border:1px solid #e8c36b33;">
                <tr>
                  <td style="padding:16px 20px;">
                    <p style="margin:0;font-size:13px;color:#bbbbbb;line-height:1.6;">
                      <strong style="color:#e8c36b;">⚠ Importante:</strong> Esta contraseña es temporal. Te recomendamos cambiarla desde tu perfil una vez que hayas ingresado a la plataforma.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#0f0f0f;padding:20px 40px;text-align:center;border-top:1px solid #1e1e1e;">
              <p style="margin:0;font-size:12px;color:#444444;line-height:1.6;">
                Este correo fue generado automáticamente, por favor no respondas a este mensaje.<br/>
                © 2026 Bajos Placeres. Todos los derechos reservados.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }
}
