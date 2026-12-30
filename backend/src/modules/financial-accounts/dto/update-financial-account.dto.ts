import { ApiProperty } from "@nestjs/swagger";
import { IsBoolean } from "class-validator";

export class UpdateFinancialAccountDto {
  @ApiProperty()
  @IsBoolean()
  isActive!: boolean;
}
