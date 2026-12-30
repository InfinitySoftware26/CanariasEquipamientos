import { ApiProperty } from "@nestjs/swagger";
import { IsEnum, IsNotEmpty, IsString, MaxLength } from "class-validator";
import { FinancialAccountType } from "../enums/financial-account-type.enum";

export class CreateFinancialAccountDto {
  @ApiProperty({ example: "Banco Galicia" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiProperty({ enum: FinancialAccountType })
  @IsEnum(FinancialAccountType)
  type!: FinancialAccountType;
}
