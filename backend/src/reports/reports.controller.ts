import { Controller, Get, Query } from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { DailySalesQueryDto } from './dto/daily-sales-query.dto';
import { InventoryReportQueryDto } from './dto/inventory-report-query.dto';
import { SalesReportQueryDto } from './dto/sales-report-query.dto';
import { ReportsService } from './reports.service';

@Controller('admin/reports')
@Roles('Administrador', 'Dependiente')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('sales/daily')
  salesForDay(@Query() query: DailySalesQueryDto) {
    return this.reports.salesByDay(query.fecha);
  }

  @Get('sales')
  salesByDateRange(@Query() query: SalesReportQueryDto) {
    return this.reports.salesByRange(query);
  }

  @Get('inventory')
  inventory(@Query() query: InventoryReportQueryDto) {
    return this.reports.inventory(query);
  }
}
