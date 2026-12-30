import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FinancialAccountsController } from "./controllers/financial-accounts.controller";
import { FinancialAccount } from "./entities/financial-account.entity";
import { FinancialAccountsService } from "./services/financial-accounts.service";

@Module({
  imports: [TypeOrmModule.forFeature([FinancialAccount])],
  controllers: [FinancialAccountsController],
  providers: [FinancialAccountsService],
  exports: [FinancialAccountsService],
})
export class FinancialAccountsModule {}
