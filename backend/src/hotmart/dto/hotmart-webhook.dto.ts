import { Type } from 'class-transformer';
import { IsObject, IsOptional, IsString, ValidateNested } from 'class-validator';

class BuyerDto {
  @IsOptional() @IsString() email?: string;
  @IsOptional() @IsString() name?: string;
}

class PurchaseDto {
  @IsOptional() @IsString() transaction?: string;
  @IsOptional() @IsString() status?: string;
}

class SubscriptionDto {
  @IsOptional() @IsString() status?: string;
}

class HotmartDataDto {
  @IsOptional() @ValidateNested() @Type(() => BuyerDto) buyer?: BuyerDto;
  @IsOptional() @ValidateNested() @Type(() => PurchaseDto) purchase?: PurchaseDto;
  @IsOptional() @ValidateNested() @Type(() => SubscriptionDto) subscription?: SubscriptionDto;
}

export class HotmartWebhookDto {
  @IsString() event!: string;
  @IsOptional() @IsObject() @ValidateNested() @Type(() => HotmartDataDto) data?: HotmartDataDto;
}
