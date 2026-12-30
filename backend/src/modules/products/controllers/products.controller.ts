import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { ProductsService } from "../services/products.service";
import { CreateProductDto } from "../dto/create-product.dto";
import { UpdateProductDto } from "../dto/update-product.dto";
import { BulkIncreasePricesDto } from "../dto/bulk-increase-prices.dto";
import {
  ProductSalesQueryDto,
  TopSellingProductsQueryDto,
} from "../dto/product-sales-query.dto";
import { JwtAuthGuard } from "../../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../../common/guards/roles.guard";
import { SocietyGuard } from "../../../common/guards/society.guard";
import { Roles } from "../../../common/decorators/roles.decorator";
import { CurrentUser } from "../../../common/decorators/current-user.decorator";
import { StaffRole } from "../../../common/enums/staff-role.enum";
import { JwtPayload } from "../../auth/interfaces/jwt-payload.interface";

@ApiTags("products")
@ApiBearerAuth("access-token")
@UseGuards(JwtAuthGuard, RolesGuard, SocietyGuard)
@Controller("products")
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @Roles(
    StaffRole.ADMIN,
    StaffRole.MANAGER,
    StaffRole.SUPER_ADMIN,
    StaffRole.SELLER,
  )
  @ApiOperation({ summary: "Listar productos activos de la sociedad" })
  findAll(@CurrentUser() user: JwtPayload) {
    return this.productsService.findAll(user.societyId);
  }

  @Patch("prices/bulk-increase")
  @Roles(StaffRole.ADMIN, StaffRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Aumentar precios de productos de la sociedad" })
  bulkIncreasePrices(
    @Body() dto: BulkIncreasePricesDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.productsService.bulkIncreasePrices(
      dto,
      user.societyId,
      user.sub,
    );
  }

  @Get("statistics/top-selling")
  @Roles(
    StaffRole.ADMIN,
    StaffRole.MANAGER,
    StaffRole.SUPER_ADMIN,
    StaffRole.SELLER,
  )
  @ApiOperation({ summary: "Listar productos más vendidos de la sociedad" })
  findTopSellingProducts(
    @CurrentUser() user: JwtPayload,
    @Query() query: TopSellingProductsQueryDto,
  ) {
    return this.productsService.findTopSellingProducts(user.societyId, query);
  }

  @Get(":id/sales-history")
  @Roles(
    StaffRole.ADMIN,
    StaffRole.MANAGER,
    StaffRole.SUPER_ADMIN,
    StaffRole.SELLER,
  )
  @ApiOperation({ summary: "Consultar historial de ventas del producto" })
  findSalesHistory(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
    @Query() query: ProductSalesQueryDto,
  ) {
    return this.productsService.findSalesHistory(id, user.societyId, query);
  }

  @Get(":id/statistics")
  @Roles(
    StaffRole.ADMIN,
    StaffRole.MANAGER,
    StaffRole.SUPER_ADMIN,
    StaffRole.SELLER,
  )
  @ApiOperation({ summary: "Consultar estadísticas de venta del producto" })
  findProductStatistics(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
    @Query() query: ProductSalesQueryDto,
  ) {
    return this.productsService.findProductStatistics(
      id,
      user.societyId,
      query,
    );
  }

  @Get(":id/price-history")
  @Roles(
    StaffRole.ADMIN,
    StaffRole.MANAGER,
    StaffRole.SUPER_ADMIN,
  )
  @ApiOperation({ summary: "Consultar historial de precios del producto" })
  findPriceHistory(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.productsService.findPriceHistory(id, user.societyId);
  }

  @Get(":id")
  @Roles(
    StaffRole.ADMIN,
    StaffRole.MANAGER,
    StaffRole.SUPER_ADMIN,
    StaffRole.SELLER,
  )
  @ApiOperation({ summary: "Obtener producto por ID" })
  findOne(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.productsService.findById(id, user.societyId);
  }

  @Post()
  @Roles(StaffRole.ADMIN, StaffRole.MANAGER, StaffRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Crear nuevo producto" })
  create(@Body() dto: CreateProductDto, @CurrentUser() user: JwtPayload) {
    return this.productsService.create(dto, user.societyId);
  }

  @Patch(":id")
  @Roles(StaffRole.ADMIN, StaffRole.MANAGER, StaffRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Actualizar producto" })
  update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.productsService.update(id, dto, user.societyId, user.sub);
  }

  @Delete(":id")
  @Roles(StaffRole.ADMIN, StaffRole.MANAGER, StaffRole.SUPER_ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Desactivar producto (soft delete)" })
  deactivate(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.productsService.deactivate(id, user.societyId);
  }
}
