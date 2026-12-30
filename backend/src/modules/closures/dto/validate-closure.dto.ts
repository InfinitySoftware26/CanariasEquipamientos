import { IsIn, IsOptional, IsString, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ValidateClosureDto {
  @ApiProperty({ enum: ['validated', 'rejected'], example: 'validated' })
  @IsIn(['validated', 'rejected'])
  status!: 'validated' | 'rejected';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  observations?: string;

  @ApiPropertyOptional({ description: "Cuenta financiera receptora obligatoria al validar" })
  @IsOptional()
  @IsUUID()
  accountId?: string;
}
