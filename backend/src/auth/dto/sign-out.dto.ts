import { IsJWT } from 'class-validator';

export class SignOutDto {
  @IsJWT()
  refreshToken!: string;
}
