import {
  Body,
  Controller,
  Get,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../../common/decorators";
import { PaymentMethod } from "../../../common/enums/payment-method.enum";
import { StaffRole } from "../../../common/enums/staff-role.enum";
import { JwtAuthGuard } from "../../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../../common/guards/roles.guard";
import { SocietyGuard } from "../../../common/guards/society.guard";
import { JwtPayload } from "../../auth/interfaces/jwt-payload.interface";
import { CreateFinancialAccountDto } from "../dto/create-financial-account.dto";
import { UpdateFinancialAccountDto } from "../dto/update-financial-account.dto";
import { FinancialAccountsService } from "../services/financial-accounts.service";

@ApiTags("financial-accounts")
@ApiBearerAuth("access-token")
@UseGuards(JwtAuthGuard, RolesGuard, SocietyGuard)
@Controller("financial-accounts")
export class FinancialAccountsController {
  constructor(private readonly accounts: FinancialAccountsService) {}

  @Get()
  @Roles(StaffRole.ADMIN, StaffRole.MANAGER, StaffRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Listar cuentas financieras con saldo calculado" })
  findAll(
    @CurrentUser() user: JwtPayload,
    @Query("activeOnly") activeOnly?: string,
    @Query("method", new ParseEnumPipe(PaymentMethod, { optional: true }))
    method?: PaymentMethod,
  ) {
    return this.accounts.findBySociety(
      user.societyId,
      activeOnly === "true",
      method,
    );
  }

  @Get("summary")
  @Roles(StaffRole.ADMIN, StaffRole.MANAGER, StaffRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Consultar saldos y total de caja calculados por backend" })
  getSummary(@CurrentUser() user: JwtPayload) {
    return this.accounts.getSummary(user.societyId);
  }

  @Post()
  @Roles(StaffRole.ADMIN, StaffRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Crear una cuenta financiera sin saldo inicial manual" })
  create(@Body() dto: CreateFinancialAccountDto, @CurrentUser() user: JwtPayload) {
    return this.accounts.create(dto, user.societyId);
  }

  @Patch(":id")
  @Roles(StaffRole.ADMIN, StaffRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Activar o desactivar una cuenta financiera" })
  update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateFinancialAccountDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.accounts.update(id, user.societyId, dto.isActive);
  }
}
