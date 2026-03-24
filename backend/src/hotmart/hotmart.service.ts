import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { UsersService } from '../users/users.service';
import { MailService } from '../mail/mail.service';

const PURCHASE_EVENTS = new Set([
  'PURCHASE_APPROVED',
  'PURCHASE_COMPLETE',
  'SUBSCRIPTION_PURCHASE_APPROVED',
]);

@Injectable()
export class HotmartService {
  private readonly logger = new Logger(HotmartService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
    private readonly mailService: MailService,
  ) {}

  /**
   * Verifies the X-Hotmart-Hottok header using constant-time comparison
   * to prevent timing attacks.
   */
  verifyToken(token: string): boolean {
    const expected = this.configService.get<string>('HOTMART_HOTTOK') ?? '';
    if (!expected) {
      this.logger.warn('HOTMART_HOTTOK is not configured — rejecting all webhook requests');
      return false;
    }
    try {
      const a = Buffer.from(token);
      const b = Buffer.from(expected);
      if (a.length !== b.length) return false;
      return crypto.timingSafeEqual(a, b);
    } catch {
      return false;
    }
  }

  /**
   * Processes a Hotmart webhook event. Creates a user account if this is
   * a purchase approval event and the buyer does not already have an account.
   */
  async handleWebhook(event: string, buyerEmail?: string): Promise<void> {
    if (!PURCHASE_EVENTS.has(event)) {
      this.logger.debug(`Hotmart: ignoring event "${event}"`);
      return;
    }

    if (!buyerEmail) {
      this.logger.warn(`Hotmart: event "${event}" received without buyer email — skipping`);
      return;
    }

    const existing = await this.usersService.findByEmail(buyerEmail);
    if (existing) {
      this.logger.log(`Hotmart: account already exists for ${buyerEmail} (event: ${event})`);
      return;
    }

    // Generate a secure 16-char temporary password
    const tempPassword = crypto.randomBytes(8).toString('hex');
    const hashedPassword = await bcrypt.hash(tempPassword, 10);

    const user = await this.usersService.create(buyerEmail, hashedPassword);

    this.logger.log(
      `Hotmart: account created — email: ${buyerEmail}, userId: ${user.id} (event: ${event})`,
    );

    // Fire-and-forget: do not block the webhook response waiting for SMTP
    this.mailService.sendWelcomeEmail(buyerEmail, tempPassword).catch((err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(`Unexpected error sending welcome email to ${buyerEmail}: ${message}`);
    });
  }
}
