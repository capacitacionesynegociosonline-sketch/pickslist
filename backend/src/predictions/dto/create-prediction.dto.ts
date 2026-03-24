import { PredictionResult } from '@prisma/client';
import {
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  Min,
} from 'class-validator';

export class CreatePredictionDto {
  @IsString()
  sportType!: string;

  @IsString()
  match!: string;

  @IsString()
  betType!: string;

  @IsNumber()
  @Min(1)
  @Max(9999)
  odds!: number;

  @IsOptional()
  @IsNumber()
  @Min(0.5)
  @Max(100)
  stake?: number;

  @IsOptional()
  @IsString()
  matchTime?: string;

  @IsOptional()
  @IsString()
  league?: string;

  @IsOptional()
  @IsString()
  analysis?: string;

  @IsDateString()
  date!: string;

  @IsUrl()
  betLink!: string;

  @IsEnum(PredictionResult)
  result: PredictionResult = PredictionResult.PENDING;
}
