import { IsNumber, Min, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CloseCashboxDto {
  @ApiProperty({ example: 85000, description: 'Debe coincidir con el saldo total calculado' })
  @IsNumber()
  @Min(0)
  closingBalance!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}
