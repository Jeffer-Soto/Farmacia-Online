export function apiErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null && 'error' in error) {
    const body = error.error;
    if (typeof body === 'object' && body !== null && 'message' in body) {
      const message = body.message;
      if (typeof message === 'string') return message;
      if (Array.isArray(message)) return message.join('. ');
    }
  }
  return fallback;
}

export function cartAddErrorMessage(error: unknown, currentRole: string | null): string {
  const status = typeof error === 'object' && error !== null && 'status' in error
    ? Number((error as { status: unknown }).status)
    : 0;
  if (status === 401) {
    return currentRole === 'Cliente'
      ? 'Tu sesión de cliente venció. Cierra sesión e inicia sesión de nuevo.'
      : 'Inicia sesión con una cuenta Cliente para agregar productos al carrito.';
  }
  if (status === 403) {
    return currentRole
      ? `La sesión actual tiene el rol ${currentRole}. Cierra sesión e inicia con una cuenta Cliente para usar el carrito.`
      : 'Esta operación requiere iniciar sesión con una cuenta Cliente.';
  }
  return apiErrorMessage(error, 'No se pudo agregar el producto al carrito. Inténtalo de nuevo.');
}
