import { Routes } from '@angular/router';
import { adminSectionGuard, authenticatedGuard, roleGuard } from './core/auth.guards';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'catalog' },
  { path: 'catalog', loadComponent: () => import('./features/storefront/catalog.page').then((m) => m.CatalogPage) },
  { path: 'products/:id', loadComponent: () => import('./features/storefront/product.page').then((m) => m.ProductPage) },
  { path: 'login', loadComponent: () => import('./features/auth/login.page').then((m) => m.LoginPage) },
  { path: 'register', loadComponent: () => import('./features/auth/register.page').then((m) => m.RegisterPage) },
  { path: 'cart', canActivate: [authenticatedGuard], loadComponent: () => import('./features/storefront/cart.page').then((m) => m.CartPage) },
  { path: 'checkout', canActivate: [authenticatedGuard], loadComponent: () => import('./features/storefront/checkout.page').then((m) => m.CheckoutPage) },
  { path: 'orders/:id/confirmation', canActivate: [authenticatedGuard], loadComponent: () => import('./features/storefront/confirmation.page').then((m) => m.ConfirmationPage) },
  { path: 'account/orders', canActivate: [authenticatedGuard, roleGuard], data: { roles: ['Cliente'] }, loadComponent: () => import('./features/storefront/orders.page').then((m) => m.OrdersPage) },
  { path: 'account/addresses', canActivate: [authenticatedGuard, roleGuard], data: { roles: ['Cliente'] }, loadComponent: () => import('./features/storefront/addresses.page').then((m) => m.AddressesPage) },
  { path: 'account/profile', canActivate: [authenticatedGuard], loadComponent: () => import('./features/storefront/profile.page').then((m) => m.ProfilePage) },
  {
    path: 'admin', canActivate: [authenticatedGuard, roleGuard], canActivateChild: [adminSectionGuard], data: { roles: ['Administrador', 'Dependiente', 'Farmaceutico'] }, loadComponent: () => import('./features/admin/admin-layout.component').then((m) => m.AdminLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./features/admin/admin-home.page').then((m) => m.AdminHomePage) },
      { path: 'products', loadComponent: () => import('./features/admin/products.page').then((m) => m.AdminProductsPage) },
      { path: 'inventory', loadComponent: () => import('./features/admin/inventory.page').then((m) => m.AdminInventoryPage) },
      { path: 'orders', loadComponent: () => import('./features/admin/orders.page').then((m) => m.AdminOrdersPage) },
      { path: 'customers', data: { mode: 'customers' }, loadComponent: () => import('./features/admin/people.page').then((m) => m.AdminPeoplePage) },
      { path: 'users', data: { mode: 'users' }, loadComponent: () => import('./features/admin/people.page').then((m) => m.AdminPeoplePage) },
      { path: 'suppliers', loadComponent: () => import('./features/admin/suppliers.page').then((m) => m.AdminSuppliersPage) },
      { path: 'sales', loadComponent: () => import('./features/admin/sales.page').then((m) => m.AdminSalesPage) },
      { path: 'reports', loadComponent: () => import('./features/admin/reports.page').then((m) => m.AdminReportsPage) },
    ],
  },
  { path: 'pharmacy/prescriptions', canActivate: [authenticatedGuard, roleGuard], data: { roles: ['Farmaceutico'] }, loadComponent: () => import('./features/admin/prescriptions.page').then((m) => m.PrescriptionsPage) },
  { path: '**', redirectTo: 'catalog' },
];
