import { IsBoolean } from 'class-validator';

export class UpdateJornadaAvailabilityDto {
  @IsBoolean()
  isAvailable!: boolean;
}
