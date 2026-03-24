import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { MailModule } from '../mail/mail.module';
import { HotmartController } from './hotmart.controller';
import { HotmartService } from './hotmart.service';

@Module({
  imports: [UsersModule, MailModule],
  controllers: [HotmartController],
  providers: [HotmartService],
})
export class HotmartModule {}
