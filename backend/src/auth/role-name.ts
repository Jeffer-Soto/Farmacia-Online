export const ROLE_NAMES = [
  'Administrador',
  'Dependiente',
  'Cliente',
  'Farmaceutico',
] as const;

export type RoleName = (typeof ROLE_NAMES)[number];
