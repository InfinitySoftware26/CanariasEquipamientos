import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../../common/decorators";
import { StaffRole } from "../../../common/enums/staff-role.enum";
import { JwtAuthGuard } from "../../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../../common/guards/roles.guard";
import { SocietyGuard } from "../../../common/guards/society.guard";
import { JwtPayload } from "../../auth/interfaces/jwt-payload.interface";
import { OverdueInstallmentAlertsService } from "../services/overdue-installment-alerts.service";
import { OverdueAlertStatus } from "../enums/overdue-alert-status.enum";

@ApiTags("overdue-installment-alerts")
@ApiBearerAuth("access-token")
@UseGuards(JwtAuthGuard, RolesGuard, SocietyGuard)
@Controller("overdue-alerts")
export class OverdueInstallmentAlertsController {
  constructor(private readonly alerts: OverdueInstallmentAlertsService) {}

  @Get()
  @Roles(StaffRole.ADMIN, StaffRole.MANAGER, StaffRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Listar alertas de dos cuotas consecutivas impagas" })
  findAll(
    @CurrentUser() user: JwtPayload,
    @Query("status") status?: OverdueAlertStatus,
  ) {
    return this.alerts.findBySociety(user.societyId, status);
  }

  @Patch(":id/attend")
  @Roles(StaffRole.ADMIN, StaffRole.MANAGER, StaffRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Marcar un alerta de mora como atendida" })
  attend(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.alerts.attend(id, user);
  }
}
