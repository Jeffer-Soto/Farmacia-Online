import { IsDateString, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class UploadPrescriptionDto {
  @IsString()
  @MaxLength(500)
  @Matches(/^\/private\/prescriptions\/[a-zA-Z0-9._/-]+$/)
  archivoUrl!: string;

  @IsOptional()
  @IsDateString()
  fechaEmision?: string;

  @IsOptional()
  @IsDateString()
  fechaVencimiento?: string;
}
