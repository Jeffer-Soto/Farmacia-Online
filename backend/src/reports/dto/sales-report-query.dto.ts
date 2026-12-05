import { IsDateString } from 'class-validator';

export class SalesReportQueryDto {
  @IsDateString()
  desde!: string;

  @IsDateString()
  hasta!: string;
}
