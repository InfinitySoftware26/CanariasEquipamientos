import {
  Controller, Get, Post, Body, Param, Res,
  UseGuards, ParseUUIDPipe, ForbiddenException,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ReceiptsService } from '../services/receipts.service';
import { CreateReceiptDto } from '../dto/create-receipt.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { SocietyGuard } from '../../../common/guards/society.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { StaffRole } from '../../../common/enums/staff-role.enum';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';

@ApiTags('receipts')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard, SocietyGuard)
@Controller('receipts')
export class ReceiptsController {
  constructor(private readonly receiptsService: ReceiptsService) {}

  @Get()
  @Roles(StaffRole.ADMIN, StaffRole.MANAGER, StaffRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Listar recibos de la sociedad' })
  findAll(@CurrentUser() user: JwtPayload) {
    return this.receiptsService.findBySociety(user.societyId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de recibo' })
  async findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: JwtPayload) {
    const receipt = await this.receiptsService.findById(id, user.societyId);
    if (
      receipt.supplierPaymentId &&
      ![StaffRole.ADMIN, StaffRole.MANAGER, StaffRole.SUPER_ADMIN].includes(user.role)
    ) {
      throw new ForbiddenException('No tenés permiso para consultar recibos de proveedores');
    }
    return receipt;
  }

  @Get(':id/pdf')
  @ApiOperation({ summary: 'Descargar recibo en PDF' })
  async downloadPdf(@Param('id', ParseUUIDPipe) id: string, @Res() res: Response, @CurrentUser() user: JwtPayload) {
    const receipt = await this.findOne(id, user);
    const pdf = await this.receiptsService.generatePdf(id, user.societyId);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="recibo-${receipt.receiptNumber}.pdf"`,
    });
    res.send(pdf);
  }

  @Post()
  @Roles(StaffRole.ADMIN, StaffRole.MANAGER, StaffRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Emitir recibo (numeración automática) para un pago de cliente o proveedor' })
  create(@Body() dto: CreateReceiptDto, @CurrentUser() user: JwtPayload) {
    return this.receiptsService.create(dto, user);
  }
}
