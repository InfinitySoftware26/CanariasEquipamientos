import { IsString, IsNotEmpty, IsOptional, IsEmail, ValidateIf } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, TransformFnParams } from 'class-transformer';

export class CreateSupplierDto {
  @ApiProperty({ example: 'Distribuidora del Sur S.A.' })
  @Transform(({ value }: TransformFnParams) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  taxId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional()
  @Transform(({ value }: TransformFnParams) => typeof value === 'string' ? value.trim() : value)
  @IsOptional()
  @ValidateIf((supplier: CreateSupplierDto) => supplier.email !== '')
  @IsEmail()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  address?: string;
}
