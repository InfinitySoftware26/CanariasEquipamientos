import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../../common/decorators";
import { StaffRole } from "../../../common/enums/staff-role.enum";
import { JwtPayload } from "../../auth/interfaces/jwt-payload.interface";
import { CreatePurchaseOrderDto } from "../dto/create-purchase-order.dto";
import { CreateStockMovementDto } from "../dto/create-stock-movement.dto";
import { StockService } from "../services/stock.service";

@ApiTags("Stock")
@ApiBearerAuth()
@Controller("stock")
export class StockController {
  constructor(private readonly stockService: StockService) {}

  @Get("balances")
  @Roles(
    StaffRole.SUPER_ADMIN,
    StaffRole.MANAGER,
    StaffRole.ADMIN,
    StaffRole.SELLER,
  )
  @ApiOperation({ summary: "Consultar existencias de la sociedad activa" })
  findBalances(@CurrentUser() user: JwtPayload) {
    return this.stockService.findBalances(user.societyId);
  }

  @Get("movements")
  @Roles(StaffRole.SUPER_ADMIN, StaffRole.MANAGER, StaffRole.ADMIN)
  @ApiOperation({ summary: "Consultar movimientos de inventario" })
  findMovements(@CurrentUser() user: JwtPayload) {
    return this.stockService.findMovements(user.societyId);
  }

  @Get("requirements")
  @Roles(StaffRole.SUPER_ADMIN, StaffRole.MANAGER, StaffRole.ADMIN)
  @ApiOperation({ summary: "Consultar necesidades de abastecimiento pendientes" })
  findRequirements(@CurrentUser() user: JwtPayload) {
    return this.stockService.findRequirements(user.societyId);
  }

  @Get("purchase-orders")
  @Roles(StaffRole.SUPER_ADMIN, StaffRole.MANAGER, StaffRole.ADMIN)
  @ApiOperation({ summary: "Consultar pedidos de compra" })
  findPurchaseOrders(@CurrentUser() user: JwtPayload) {
    return this.stockService.findPurchaseOrders(user.societyId);
  }

  @Post("purchase-orders")
  @Roles(StaffRole.SUPER_ADMIN, StaffRole.MANAGER, StaffRole.ADMIN)
  @ApiOperation({ summary: "Crear pedido de compra desde necesidades" })
  createPurchaseOrder(
    @Body() dto: CreatePurchaseOrderDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.stockService.createPurchaseOrder(
      dto,
      user.societyId,
      user.sub,
    );
  }

  @Post("purchase-orders/:id/receive")
  @Roles(StaffRole.SUPER_ADMIN, StaffRole.MANAGER, StaffRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Registrar recepción física de un pedido" })
  receivePurchaseOrder(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.stockService.receivePurchaseOrder(
      id,
      user.societyId,
      user.sub,
    );
  }

  @Post("purchase-orders/:id/cancel")
  @Roles(StaffRole.SUPER_ADMIN, StaffRole.MANAGER, StaffRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Cancelar un pedido aún no recibido" })
  cancelPurchaseOrder(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.stockService.cancelPurchaseOrder(id, user.societyId);
  }

  @Post("movements")
  @Roles(StaffRole.SUPER_ADMIN, StaffRole.MANAGER, StaffRole.ADMIN)
  @ApiOperation({ summary: "Registrar un ajuste de inventario trazable" })
  createManualMovement(
    @Body() dto: CreateStockMovementDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.stockService.createManualMovement(
      dto,
      user.societyId,
      user.sub,
    );
  }

  @Post("recovered-products")
  @Roles(StaffRole.SUPER_ADMIN, StaffRole.MANAGER, StaffRole.ADMIN)
  @ApiOperation({ summary: "Autorizar reingreso de producto recuperado" })
  receiveRecoveredProduct(
    @Body() dto: CreateStockMovementDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.stockService.createManualMovement(
      dto,
      user.societyId,
      user.sub,
      true,
    );
  }
}
