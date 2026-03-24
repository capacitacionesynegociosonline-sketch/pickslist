import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { HotmartWebhookDto } from './dto/hotmart-webhook.dto';
import { HotmartService } from './hotmart.service';

@Controller('webhooks')
export class HotmartController {
  constructor(private readonly hotmartService: HotmartService) {}

  /**
   * POST /webhooks/hotmart
   *
   * Receives Hotmart purchase events. Configure this URL in:
   * Hotmart Dashboard → Tools → Webhook
   *
   * Required env var: HOTMART_HOTTOK  (the "Hottok" token from Hotmart settings)
   */
  @Post('hotmart')
  @HttpCode(HttpStatus.OK)
  async receive(
    @Headers('x-hotmart-hottok') hottok: string,
    @Body() body: HotmartWebhookDto,
  ) {
    if (!this.hotmartService.verifyToken(hottok ?? '')) {
      throw new UnauthorizedException('Token de webhook inválido');
    }

    await this.hotmartService.handleWebhook(body.event, body.data?.buyer?.email);

    return { received: true };
  }
}
