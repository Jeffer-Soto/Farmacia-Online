import { RoleName } from './role-name';

export interface PublicUser {
  idUsuario: number;
  nombre: string;
  apellidos: string;
  correo: string;
  telefono: string | null;
  estado: boolean;
  fechaRegistro: Date;
  rol: RoleName;
}
