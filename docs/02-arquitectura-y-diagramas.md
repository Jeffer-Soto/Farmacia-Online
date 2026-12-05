# Farmatica: arquitectura y diagramas UML

## Fase 2 — Diseño lógico de la solución

**Curso:** Análisis y diseño de sistemas II, ULATINA  
**Versión:** 1.0 — derivada de la Fase 1 aprobada

Este documento describe la arquitectura objetivo y los flujos principales antes de implementar módulos. Los bloques representan responsabilidades lógicas; no obligan a desplegar cada módulo como un servicio separado. La solución será un monolito modular con una API NestJS y una aplicación Angular.

## 1. Diagrama de arquitectura

```mermaid
flowchart LR
    subgraph Clients[Clientes de la plataforma]
        Browser[ navegador web<br/>escritorio, tablet y móvil ]
        Staff[ navegador de gerente y dependiente ]
    end

    subgraph Frontend[Frontend Angular - TypeScript]
        Store[Store-Front<br/>catálogo, búsqueda, carrito y compra]
        Admin[Panel interno<br/>usuarios, catálogo, inventario, pedidos y reportes]
        Shared[Componentes y servicios compartidos<br/>sesión, formularios, skeletons y notificaciones]
        Http[HttpClient<br/>interceptor JWT y manejo de errores]
        Store --> Shared
        Admin --> Shared
        Shared --> Http
    end

    subgraph Backend[Backend NestJS - monolito modular]
        Api[API REST versionada<br/>DTOs, ValidationPipe y Swagger]
        Auth[Autenticación y autorización<br/>JWT, refresh, roles y permisos]
        Users[Usuarios, clientes y empleados]
        Catalog[Productos, categorías y catálogos]
        Inventory[Inventario, lotes y vencimientos]
        Orders[Carrito, pedidos y transiciones]
        Sales[Ventas presenciales]
        Payments[Pagos simulados]
        Delivery[Entregas y direcciones]
        Suppliers[Proveedores]
        Reports[Reportes]
        Audit[Auditoría e ingresos]
        Api --> Auth
        Api --> Users
        Api --> Catalog
        Api --> Inventory
        Api --> Orders
        Api --> Sales
        Api --> Payments
        Api --> Delivery
        Api --> Suppliers
        Api --> Reports
        Api --> Audit
        Orders --> Inventory
        Orders --> Payments
        Orders --> Delivery
        Sales --> Inventory
        Users --> Audit
        Catalog --> Audit
        Inventory --> Audit
        Orders --> Audit
    end

    subgraph Persistence[Persistencia]
        DB[(PostgreSQL)]
        ORM[TypeORM<br/>repositorios y transacciones]
        Migrations[Migraciones]
        ORM --> DB
        Migrations --> DB
    end

    Browser --> Store
    Staff --> Admin
    Http -->|HTTPS en despliegue| Api
    Users --> ORM
    Catalog --> ORM
    Inventory --> ORM
    Orders --> ORM
    Sales --> ORM
    Payments --> ORM
    Delivery --> ORM
    Suppliers --> ORM
    Reports --> ORM
    Audit --> ORM
```

### 1.1 Responsabilidades y límites

- **Angular:** presentación responsive, validaciones de experiencia de usuario, rutas lazy-loaded y guards para navegación. Los guards mejoran el flujo de interfaz, pero no sustituyen la autorización en el servidor.
- **API NestJS:** única frontera de confianza para validar entradas, autenticar, autorizar, aplicar reglas de negocio, controlar errores y documentar endpoints.
- **Módulos de dominio:** módulos NestJS separados por responsabilidad, desplegados inicialmente como una sola aplicación. Los módulos de pedidos y ventas coordinan cambios de inventario usando transacciones.
- **PostgreSQL:** fuente persistente de verdad. TypeORM accede a ella mediante repositorios, consultas parametrizadas y migraciones versionadas.
- **Seguridad transversal:** Helmet, CORS de orígenes permitidos, rate limiting en login, hash de contraseñas, DTOs estrictos, registro de auditoría y minimización de datos en respuestas y logs.
- **Integraciones:** pagos y coordinación de entrega se simulan dentro del sistema. No se conecta con servicios de terceros en esta versión.

### 1.2 Dependencias entre módulos

| Módulo | Responsabilidad principal | Colaboraciones |
|---|---|---|
| Auth | Login, refresh, logout, hash de contraseña y contexto de usuario | Users, Audit |
| Users | Cuentas, perfiles, roles y permisos | Auth, Audit |
| Catalog | Productos, categorías, publicación y búsqueda | Inventory, Suppliers |
| Inventory | Existencias por lote, ajustes, mínimos y vencimientos | Catalog, Orders, Sales, Audit |
| Orders | Carrito, confirmación, detalle y estados | Users, Catalog, Inventory, Payments, Delivery, Audit |
| Sales | Registro de ventas presenciales | Users (cliente opcional), Catalog, Inventory, Audit |
| Payments | Registro del medio y resultado simulado | Orders, Sales |
| Delivery | Retiro/envío, dirección y estados de entrega | Orders, Users |
| Suppliers | Proveedores y relaciones con productos | Catalog |
| Reports | Consultas agregadas de ventas e inventario | Sales, Orders, Inventory |
| Audit | Bitácora de operaciones críticas e inicios de sesión | Todos los módulos que realizan eventos auditables |

## 2. Diagrama UML de casos de uso

```plantuml
@startuml
left to right direction
skinparam packageStyle rectangle
actor Cliente
actor "Dependiente" as Staff
actor Gerente
Gerente --|> Staff

rectangle "Farmatica: Punto de venta y tienda en línea" {
  usecase "Registrarse" as UC_Register
  usecase "Iniciar/cerrar sesión" as UC_Login
  usecase "Consultar y actualizar perfil" as UC_Profile
  usecase "Buscar y filtrar catálogo" as UC_Search
  usecase "Consultar detalle y disponibilidad" as UC_Product
  usecase "Gestionar carrito" as UC_Cart
  usecase "Confirmar pedido" as UC_Checkout
  usecase "Validar precio y existencias" as UC_Validate
  usecase "Seleccionar pago simulado" as UC_Payment
  usecase "Seleccionar retiro o envío" as UC_Delivery
  usecase "Consultar pedidos propios" as UC_MyOrders
  usecase "Solicitar cancelación" as UC_CancelRequest
  usecase "Consultar y preparar pedidos" as UC_ProcessOrders
  usecase "Cambiar estado de pedido/entrega" as UC_OrderState
  usecase "Registrar venta presencial" as UC_POS
  usecase "Registrar/consultar clientes" as UC_Customers
  usecase "Administrar productos y categorías" as UC_CatalogAdmin
  usecase "Administrar inventario, lotes y vencimientos" as UC_Inventory
  usecase "Administrar proveedores" as UC_Suppliers
  usecase "Consultar reportes" as UC_Reports
  usecase "Administrar usuarios y permisos" as UC_Access
  usecase "Consultar bitácora" as UC_Audit
}

Cliente --> UC_Register
Cliente --> UC_Login
Cliente --> UC_Profile
Cliente --> UC_Search
Cliente --> UC_Product
Cliente --> UC_Cart
Cliente --> UC_Checkout
Cliente --> UC_MyOrders
Cliente --> UC_CancelRequest
UC_Checkout .> UC_Validate : <<include>>
UC_Checkout .> UC_Payment : <<include>>
UC_Checkout .> UC_Delivery : <<include>>

Staff --> UC_Login
Staff --> UC_ProcessOrders
Staff --> UC_OrderState
Staff --> UC_POS
Staff --> UC_Customers
Staff --> UC_Inventory
Staff --> UC_Suppliers
Staff --> UC_CancelRequest

Gerente --> UC_CatalogAdmin
Gerente --> UC_Inventory
Gerente --> UC_Suppliers
Gerente --> UC_Reports
Gerente --> UC_Access
Gerente --> UC_Audit
Gerente --> UC_Customers
Gerente --> UC_ProcessOrders
@enduml
```

**Nota de permisos:** el gerente hereda las capacidades generales del dependiente y añade administración. El gerente puede delegar permisos de empleado dentro de las reglas del sistema; la modificación de su propio rol no está permitida mediante RF-35.

## 3. Diagrama UML de clases de dominio

```plantuml
@startuml
hide methods
skinparam classAttributeIconSize 0

enum UserStatus { ACTIVE; INACTIVE; }
enum RoleName { MANAGER; CLERK; CUSTOMER; }
enum OrderStatus { PENDING; PAID; PREPARING; READY; IN_TRANSIT; DELIVERED; CANCELLED; }
enum PaymentMethod { CARD_SIMULATED; SINPE_SIMULATED; CASH_ON_DELIVERY; PAY_AT_BRANCH; }
enum PaymentStatus { PENDING; APPROVED; REJECTED; REFUNDED; }
enum DeliveryMethod { PICKUP; HOME_DELIVERY; }
enum DeliveryStatus { PENDING; PREPARING; READY_FOR_PICKUP; IN_TRANSIT; DELIVERED; CANCELLED; }
enum SaleChannel { ONLINE; POS; }

class User {
  id: UUID
  email: string
  passwordHash: string
  status: UserStatus
  createdAt: datetime
}
class CustomerProfile {
  userId: UUID
  fullName: string
  phone: string
}
class EmployeeProfile {
  userId: UUID
  fullName: string
  employeeCode: string
}
class Role {
  id: UUID
  name: RoleName
}
class Permission {
  id: UUID
  code: string
}
class Address {
  id: UUID
  customerId: UUID
  province: string
  canton: string
  district: string
  addressLine: string
}
class Category {
  id: UUID
  name: string
  isActive: boolean
}
class Product {
  id: UUID
  sku: string
  name: string
  description: string
  price: decimal
  minStock: int
  isPublished: boolean
}
class Supplier {
  id: UUID
  name: string
  email: string
  phone: string
  isActive: boolean
}
class ProductSupplier {
  productId: UUID
  supplierId: UUID
  supplierSku: string
}
class InventoryLot {
  id: UUID
  productId: UUID
  lotCode: string
  expiresOn: date
  quantityOnHand: int
}
class Cart {
  id: UUID
  customerId: UUID
  updatedAt: datetime
}
class CartItem {
  id: UUID
  cartId: UUID
  productId: UUID
  quantity: int
}
class CustomerOrder {
  id: UUID
  customerId: UUID
  status: OrderStatus
  subtotal: decimal
  deliveryFee: decimal
  total: decimal
  createdAt: datetime
  cancelledAt: datetime?
  cancelReason: string?
}
class OrderItem {
  id: UUID
  orderId: UUID
  productId: UUID
  productNameSnapshot: string
  unitPrice: decimal
  quantity: int
  lineTotal: decimal
}
class Payment {
  id: UUID
  orderId: UUID?
  saleId: UUID?
  method: PaymentMethod
  status: PaymentStatus
  amount: decimal
  recordedAt: datetime
}
class Delivery {
  id: UUID
  orderId: UUID
  method: DeliveryMethod
  status: DeliveryStatus
  addressId: UUID?
  updatedAt: datetime
}
class Sale {
  id: UUID
  channel: SaleChannel
  customerId: UUID?
  employeeId: UUID
  total: decimal
  createdAt: datetime
}
class SaleItem {
  id: UUID
  saleId: UUID
  productId: UUID
  productNameSnapshot: string
  unitPrice: decimal
  quantity: int
  lineTotal: decimal
}
class InventoryMovement {
  id: UUID
  lotId: UUID
  employeeId: UUID?
  orderId: UUID?
  saleId: UUID?
  quantityDelta: int
  reason: string
  createdAt: datetime
}
class LoginEvent {
  id: UUID
  userId: UUID
  occurredAt: datetime
  outcome: string
}
class AuditLog {
  id: UUID
  actorUserId: UUID?
  action: string
  entityType: string
  entityId: UUID?
  occurredAt: datetime
}

User "1" -- "0..1" CustomerProfile
User "1" -- "0..1" EmployeeProfile
User "*" -- "*" Role : assigned
Role "*" -- "*" Permission : grants
User "1" -- "0..*" Address : owns
Category "1" -- "0..*" Product : groups
Product "1" -- "0..*" InventoryLot : stocked as
Product "1" -- "0..*" ProductSupplier
Supplier "1" -- "0..*" ProductSupplier
User "1" -- "0..1" Cart : customer
Cart "1" *-- "0..*" CartItem
Product "1" -- "0..*" CartItem
User "1" -- "0..*" CustomerOrder : places
CustomerOrder "1" *-- "1..*" OrderItem
Product "1" -- "0..*" OrderItem
CustomerOrder "1" -- "0..*" Payment
CustomerOrder "1" -- "0..1" Delivery
Address "0..1" -- "0..*" Delivery
User "0..1" -- "0..*" Sale : customer
User "1" -- "0..*" Sale : employee
Sale "1" *-- "1..*" SaleItem
Product "1" -- "0..*" SaleItem
Sale "1" -- "0..*" Payment
InventoryLot "1" -- "0..*" InventoryMovement
CustomerOrder "0..1" -- "0..*" InventoryMovement
Sale "0..1" -- "0..*" InventoryMovement
User "1" -- "0..*" LoginEvent
User "0..1" -- "0..*" AuditLog : actor
@enduml
```

**Convenciones:** `CustomerOrder` evita colisión entre el concepto de pedido y palabras reservadas de SQL/ORM. Las relaciones `User–Role` y `Role–Permission` son muchos-a-muchos. `OrderItem` y `SaleItem` guardan datos de precio/nombre como snapshot para preservar el historial. Los pagos guardan solo medio, monto y resultado simulado, nunca credenciales o números de tarjeta.

## 4. Diagrama UML de secuencia — confirmar pedido

```plantuml
@startuml
actor Cliente
boundary "Store-Front Angular" as UI
control "OrdersController" as Controller
control "OrdersService" as Service
database "PostgreSQL" as DB
participant "InventoryService" as Inventory
participant "PaymentService (simulado)" as Payment
participant "DeliveryService" as Delivery
participant "AuditService" as Audit

Cliente -> UI : Confirmar carrito, pago y entrega
UI -> Controller : POST /orders/checkout + access token
Controller -> Controller : Validar DTO y autorización
Controller -> Service : checkout(customerId, request)
Service -> DB : BEGIN
Service -> DB : Leer carrito, precios y productos publicados
Service -> Inventory : Validar y reservar existencias
Inventory -> DB : Bloquear lotes disponibles (orden FEFO)
DB --> Inventory : Lotes y cantidades
Inventory --> Service : Reserva válida / faltante

alt Existencias insuficientes o producto no vendible
  Service -> DB : ROLLBACK
  Service --> Controller : Conflicto con detalle no sensible
  Controller --> UI : 409 disponibilidad cambió
  UI --> Cliente : Actualizar carrito
else Disponibilidad confirmada
  Service -> DB : Crear pedido y snapshots de líneas
  Service -> Payment : Registrar medio y resultado simulado
  alt Pago inmediato aprobado
    Payment --> Service : APPROVED
    Service -> DB : Pedido PAID y pago aprobado
  else Contra entrega / pago en sucursal
    Payment --> Service : PENDING
    Service -> DB : Pedido PENDING y pago pendiente
  else Pago simulado rechazado
    Payment --> Service : REJECTED
    Service -> DB : ROLLBACK
    Service --> Controller : Pago rechazado
    Controller --> UI : 422 pago no confirmado
  end
  opt [Pago aprobado o pendiente aceptable]
    Service -> Delivery : Crear retiro o entrega a domicilio
    Delivery -> DB : Registrar método, dirección/estado inicial
    Service -> Audit : Registrar creación de pedido
    Audit -> DB : Insertar evento de auditoría
    Service -> DB : Guardar movimientos de inventario y vaciar carrito
    Service -> DB : COMMIT
    Service --> Controller : Pedido confirmado
    Controller --> UI : 201 + número/estado del pedido
    UI --> Cliente : Mostrar confirmación
  end
end
@enduml
```

**Regla transaccional propuesta:** validar, reservar/descontar existencias, crear pedido/pago/entrega, escribir movimientos y vaciar el carrito como una sola unidad atómica. Una falla revierte todos los cambios. Para el desarrollo se elegirá una estrategia concreta de bloqueo y asignación por lote en la Fase 3/4.

## 5. Diagrama de actividades — compra en línea

```plantuml
@startuml
start
:Cliente explora y filtra el catálogo;
:Agrega, modifica o quita artículos del carrito;
if (¿Carrito con artículos?) then (sí)
  :Revisar subtotal, precio vigente y disponibilidad;
  if (¿Requiere autenticación?) then (sí)
    :Iniciar sesión o registrarse;
  else (no)
  endif
  :Elegir método de pago simulado;
  :Elegir retiro o envío;
  if (¿Envío a domicilio?) then (sí)
    :Seleccionar o registrar dirección;
  else (retiro)
    :Seleccionar sucursal disponible;
  endif
  :Enviar confirmación del pedido;
  :Servidor valida datos y disponibilidad en transacción;
  if (¿Hay stock y el pago simulado permite continuar?) then (sí)
    :Guardar pedido, detalle, pago y entrega;
    :Actualizar inventario y vaciar carrito;
    :Mostrar número y estado del pedido;
  else (no)
    :Revertir la transacción;
    :Mostrar error y permitir corregir carrito o pago;
  endif
else (no)
  :Mostrar carrito vacío;
endif
stop
@enduml
```

## 6. Diagrama de estados — pedido

```plantuml
@startuml
[*] --> Pendiente : pedido aceptado / pago pendiente
[*] --> Pagado : pedido aceptado / pago simulado aprobado

Pendiente --> Pagado : pago confirmado antes de preparación
Pendiente --> EnPreparacion : aceptar contra entrega o pago en sucursal
Pagado --> EnPreparacion : iniciar preparación
EnPreparacion --> Listo : pedido para retiro preparado
EnPreparacion --> EnCamino : pedido enviado a domicilio
Listo --> Entregado : cliente retira / empleado confirma
EnCamino --> Entregado : empleado confirma entrega

Pendiente --> Cancelado : cliente o empleado cancela con motivo
Pagado --> Cancelado : empleado cancela y registra reversión simulada
EnPreparacion --> Cancelado : empleado cancela con motivo y ajusta inventario
Listo --> Cancelado : empleado cancela antes de entrega y ajusta inventario

Entregado --> [*]
Cancelado --> [*]
note right of EnCamino
  Una vez despachado, la cancelación
  no es una transición automática.
  Requiere una política de devolución
  fuera del flujo de cancelación.
end note
note bottom of Cancelado
  Estado terminal. Se conserva el pedido,
  el motivo, actor y fecha; una reversión
  de pago es solo un registro simulado.
end note
@enduml
```

Los estados de entrega son un subflujo asociado al pedido: `Pendiente → Preparando → Listo para retiro` o `Pendiente → Preparando → En camino → Entregado`, con `Cancelado` cuando corresponde. El estado del pedido se mantiene como el estado comercial principal.

## 7. Decisiones que orientan las fases siguientes

1. **Despliegue inicial:** monolito modular para reducir complejidad operativa; los límites de módulos permiten separar servicios solo si el alcance futuro lo requiere.
2. **Inventario:** lotes con vencimiento y movimientos inmutables como historial; se reservará o descontará stock en el checkout dentro de una transacción para prevenir sobreventa.
3. **Pago simulado:** mantener separado el estado del pedido y el resultado del pago. Contra entrega y pago en sucursal crean un pago pendiente.
4. **Pedidos y ventas POS:** comparten productos e inventario; la venta presencial es un registro independiente con cliente opcional y empleado responsable.
5. **Auditoría:** eventos administrativos y movimientos de existencias se registran sin guardar secretos o datos completos de pago.
6. **Datos sensibles:** la autorización efectiva siempre se aplica en la API. Los guards Angular son solo controles de navegación.

## 8. Trazabilidad de la Fase 2

| Artefacto | Requerimientos principalmente representados |
|---|---|
| Arquitectura lógica | RF-01 a RF-35; RNF-01 a RNF-12 |
| Casos de uso | RF-01 a RF-11, RF-12 a RF-15A, RF-16 a RF-35 |
| Clases de dominio | Usuarios/roles, catálogo, lotes, carritos, pedidos, pagos, entregas, ventas, auditoría y proveedores |
| Secuencia de checkout | RF-17 a RF-24, RF-26A, RF-26B, RNF-02, RNF-05, RNF-06 |
| Actividad de compra | RF-16 a RF-20, RF-26A y RF-26B |
| Estados de pedido | RF-21, RF-22 y RF-24 |

## 9. Temas para validar antes de la Fase 3

- La política final de cancelación después de que un pedido esté listo para retiro y el procedimiento de reversión simulada.
- Si se permite navegar como invitado y exigir autenticación solamente al confirmar la compra.
- Si habrá una o varias sucursales en el alcance académico; los diagramas actuales tratan la sucursal como elección conceptual de retiro, sin modelar inventario por sucursal.
- Qué productos requieren receta y qué controles debe aplicar Farmatica antes de su venta.
- Cómo se configura el umbral de «próximo vencimiento», el costo de envío y los impuestos.

Los diagramas se entregan como código PlantUML/Mermaid para que puedan revisarse, versionarse y exportarse posteriormente. La Fase 3 desarrollará el modelo E-R, el modelo lógico, el diccionario y el script SQL después de que revises esta propuesta.
