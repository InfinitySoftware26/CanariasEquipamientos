import { IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class OpenCashboxDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}
