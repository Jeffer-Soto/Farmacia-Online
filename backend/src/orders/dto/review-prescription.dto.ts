import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class ReviewPrescriptionDto {
  @IsIn(['aprobada', 'rechazada'])
  estado!: 'aprobada' | 'rechazada';

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  observaciones?: string;
}
