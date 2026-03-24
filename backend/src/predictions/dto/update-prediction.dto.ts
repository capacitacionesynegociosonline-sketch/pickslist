import { PredictionResult } from '@prisma/client';
import { IsEnum, IsNumber, IsOptional, IsString, IsUrl, Max, Min } from 'class-validator';

export class UpdatePredictionDto {
  @IsOptional()
  @IsString()
  sportType?: string;

  @IsOptional()
  @IsString()
  match?: string;

  @IsOptional()
  @IsString()
  betType?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(9999)
  odds?: number;

  @IsOptional()
  @IsNumber()
  @Min(0.5)
  @Max(100)
  stake?: number;

  @IsOptional()
  @IsUrl()
  betLink?: string;

  @IsOptional()
  @IsString()
  matchTime?: string;

  @IsOptional()
  @IsString()
  league?: string;

  @IsOptional()
  @IsString()
  analysis?: string;

  @IsOptional()
  @IsEnum(PredictionResult)
  result?: PredictionResult;
}
