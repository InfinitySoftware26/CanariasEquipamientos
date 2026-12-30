import { ApiProperty } from "@nestjs/swagger";
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
  IsUUID,
  Min,
} from "class-validator";
import { StockMovementType } from "../enums/stock-movement-type.enum";

export class CreateStockMovementDto {
  @ApiProperty()
  @IsUUID()
  productId!: string;

  @ApiProperty({ enum: [StockMovementType.INCOME, StockMovementType.EXPENSE] })
  @IsIn([StockMovementType.INCOME, StockMovementType.EXPENSE])
  type!: StockMovementType.INCOME | StockMovementType.EXPENSE;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  quantity!: number;

  @ApiProperty({ example: "Ajuste de inventario autorizado" })
  @IsString()
  @IsNotEmpty()
  notes!: string;
}
