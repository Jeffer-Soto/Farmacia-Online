import { InjectionToken } from '@angular/core';

export const API_URL = new InjectionToken<string>('API_URL', {
  providedIn: 'root',
  factory: () => 'http://localhost:3000/api/v1',
});

export interface Page<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages?: number;
}

export interface Product {
  idProducto: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  precio: string;
  requiereReceta: boolean;
  imagenUrl: string | null;
  categoria: { id: number; nombre: string };
  marca: { id: number; nombre: string } | null;
  disponible: boolean;
}

export interface CatalogLabel { idCategoria?: number; idMarca?: number; nombre: string; descripcion?: string | null; estado?: boolean }

export interface CartItem {
  idDetalleCarrito: number;
  idProducto: number;
  nombre: string;
  imagenUrl: string | null;
  precioUnitario: string;
  requiereReceta: boolean;
  cantidad: number;
  subtotal: string;
  disponible: boolean;
}

export interface CartView { idCarrito: number; items: CartItem[]; subtotal: string }

export interface Address {
  idDireccion: number;
  provincia: string;
  canton: string;
  distrito: string;
  direccionExacta: string;
  codigoPostal: string | null;
  referencia: string | null;
}

export interface OrderView {
  idPedido: number;
  fechaPedido: string;
  estado: string;
  subtotal: string;
  costoEnvio: string;
  total: string;
  observaciones: string | null;
  detalle: Array<{ idDetallePedido: number; idProducto: number; nombre: string; cantidad: number; precioUnitario: string; subtotal: string; requiereReceta: boolean; recetaAdjunta: boolean }>;
  pago: Array<{ metodo: string; estado: string; monto: string }>;
  entrega: { metodo: string; estado: string; direccion: Pick<Address, 'provincia' | 'canton' | 'distrito' | 'direccionExacta'> | null } | null;
}

export function money(value: string | number): string {
  return new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC', maximumFractionDigits: 2 }).format(Number(value));
}
