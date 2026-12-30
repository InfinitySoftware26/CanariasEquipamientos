import {
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
} from "class-validator";

import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

import { RouteSheetItemResult } from "../../../common/enums/route-sheet-item-result.enum";
import { FailedVisitReason } from "../../../common/enums/failed-visit-reason.enum";
import { PaymentMethod } from "../../../common/enums/payment-method.enum";

export class UpdateRouteSheetItemDto {
  // ============================================================
  // RESULTADO
  // ============================================================

  @ApiProperty({
    enum: RouteSheetItemResult,
    example: RouteSheetItemResult.COMPLETED,
  })
  @IsEnum(RouteSheetItemResult)
  result!: RouteSheetItemResult;

  // ============================================================
  // DINERO COBRADO
  // ============================================================

  @ApiPropertyOptional({
    example: 35000,
    description:
      "Monto cobrado. Requerido para cobros de cuotas y para entregas con primera cuota al momento de entregar.",
  })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  collectedAmount?: number;

  @ApiPropertyOptional({
    enum: PaymentMethod,
    description: "Forma de pago de la cobranza; por defecto efectivo.",
  })
  @IsOptional()
  @IsEnum(PaymentMethod)
  method?: PaymentMethod;

  @ApiPropertyOptional({
    description:
      "Aplica el recargo del 21% a transferencias. Por defecto está habilitado.",
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  applyTransferSurcharge?: boolean;

  // ============================================================
  // ENTREGA DEL PRODUCTO
  // ============================================================

  @ApiPropertyOptional({
    example: true,
    description:
      "Indica si el producto fue efectivamente entregado al cliente. Se utiliza en items de tipo DELIVERY.",
  })
  @IsOptional()
  @IsBoolean()
  productDelivered?: boolean;

  // ============================================================
  // RECEPCIÓN DEL DINERO
  // ============================================================

  @ApiPropertyOptional({
    example: true,
    description:
      "Indica si el cobrador recibió efectivamente el dinero correspondiente a la entrega. Se utiliza en items DELIVERY.",
  })
  @IsOptional()
  @IsBoolean()
  paymentReceived?: boolean;

  // ============================================================
  // DOCUMENTACIÓN RECIBIDA EN LA ENTREGA (opcional)
  // ============================================================

  @ApiPropertyOptional({
    example: true,
    description:
      "Indica si se recibió la fotocopia del DNI. Se utiliza en items DELIVERY.",
  })
  @IsOptional()
  @IsBoolean()
  dniCopyReceived?: boolean;

  @ApiPropertyOptional({
    example: true,
    description:
      "Indica si se recibió el contrato firmado. Se utiliza en items DELIVERY.",
  })
  @IsOptional()
  @IsBoolean()
  contractReceived?: boolean;

  @ApiPropertyOptional({
    example: true,
    description:
      "Indica si se recibió el comprobante de servicio del domicilio. Se utiliza en items DELIVERY.",
  })
  @IsOptional()
  @IsBoolean()
  utilityBillReceived?: boolean;

  // ============================================================
  // OBSERVACIONES
  // ============================================================

  @ApiPropertyOptional({
    example: "Entrega realizada correctamente.",
    description: "Observaciones asociadas a la visita.",
  })
  @IsOptional()
  @IsString()
  notes?: string;

  // ============================================================
  // VISITA FALLIDA
  // ============================================================

  @ApiPropertyOptional({
    enum: FailedVisitReason,
    description:
      "Motivo específico cuando una visita de cobranza resulta fallida.",
  })
  @IsOptional()
  @IsEnum(FailedVisitReason)
  failedVisitReason?: FailedVisitReason;
}
