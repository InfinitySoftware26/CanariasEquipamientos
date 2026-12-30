import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsNumber, IsPositive, IsString, IsUUID } from "class-validator";

export class CreateCashTransferDto {
  @ApiProperty()
  @IsUUID()
  cashboxId!: string;

  @ApiProperty({ description: "Cuenta de origen" })
  @IsUUID()
  sourceAccountId!: string;

  @ApiProperty({ description: "Cuenta de destino" })
  @IsUUID()
  destinationAccountId!: string;

  @ApiProperty({ example: 5000 })
  @IsNumber()
  @IsPositive()
  amount!: number;

  @ApiProperty({ example: "Transferencia entre cuentas propias" })
  @IsString()
  @IsNotEmpty()
  concept!: string;

  @ApiProperty({ description: "Clave UUID estable para evitar transferencias duplicadas" })
  @IsUUID()
  idempotencyKey!: string;
}
