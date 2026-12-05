import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CancelOrderDto {
  @IsString()
  @MinLength(3)
  @MaxLength(250)
  @Matches(/\S/)
  motivo!: string;
}
