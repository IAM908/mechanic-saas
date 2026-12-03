<img width="1841" height="1032" alt="image" src="https://github.com/user-attachments/assets/b109af3c-dc64-4a59-a76c-4856b38b64fb" />

# Mechanic SaaS

> **Versión:** `v1.0.0-rc.1` (Release Candidate)  
> **Estado:** Funcional end-to-end para pruebas piloto y demostración. Las funcionalidades principales de backend, base de datos y paneles web están integradas; restan ajustes menores de endurecimiento previo a `v1.0.0`, aún no se encuentra en algún hosting.

![Vista previa de Mechanic SaaS - LandingPage Cliente](https://imgur.com/TwbLcGw.png)

## Descripción

**Mechanic SaaS** es una plataforma web multi-tenant para la gestión operativa y financiera de talleres automotrices. Centraliza recepción, asignación de mecánicos, seguimiento técnico por etapas, presupuestos versionados con doble validación y control de pagos, integrando además un portal independiente para los propietarios de vehículos.

El sistema adopta un **modelo híbrido de atención al cliente**:
- **Clientes con cuenta (Portal):** Reciben un código único (`MEC-XXXXXX`) para vincular sus vehículos en recepción, consultar diagnósticos en vivo y aprobar o rechazar presupuestos desde su portal.
- **Clientes sin cuenta (WhatsApp):** Permiten registrar ingresos con número móvil, enviar el desglose del presupuesto vía WhatsApp y registrar su autorización desde administración.


![Vista previa de Mechanic SaaS - Funcionalidades](https://imgur.com/MpwAyps.png)

## Funcionalidades principales

- **Arquitectura multi-tenant y RBAC:** Aislamiento de datos por taller (`business_id`) y control de permisos para cuatro roles (`owner`, `admin`, `mechanic`, `customer`), con validación de propiedad para acciones técnicas.
- **Portales diferenciados:** Landings, registro e inicio de sesión separados para talleres (`/`, `/register`, `/login`, `/admin-dashboard`) y clientes (`/clientes`, `/clientes/register-customer`, `/clientes/login`, `/usuario`).
- **Órdenes y máquina de estados técnica:** Control de transiciones válidas en sesiones de trabajo (`pending` → `assigned` → `in_progress` ⇄ `paused` / `waiting_parts` / `waiting_approval` → `review` → `completed` o `cancelled`).
- **Presupuestos versionados en dos filtros:** El mecánico asignado cotiza repuestos, mano de obra o servicios (`budget_revisions` + `work_order_items`); administración revisa y libera el envío, y el cliente decide desde su portal o vía WhatsApp con registro de auditoría (`budget_approvals`).
- **Pagos y balance transaccional:** Registro de abonos (`cash`, `transfer`, `card`) con transacciones SQL y bloqueo de filas (`FOR UPDATE`) para evitar cobros por encima del monto autorizado.
- **Dashboard operativo y notificaciones:** Métricas diferenciadas por rol, alertas prioritarias, feed de actividad reciente y panel de notificaciones.

## Stack tecnológico

- **Frontend:** React 19, Vite 8, Tailwind CSS v4, React Router v7, GSAP
- **Backend:** Node.js, Express 5
- **Base de datos:** PostgreSQL (`pg`)
- **Seguridad:** JWT (`jsonwebtoken`), `bcrypt`, RBAC por middleware

## Estructura de módulos (API)

| Prefijo | Responsabilidad |
| :--- | :--- |
| `/` | Autenticación (`POST /login`, `POST /register`, `POST /register-customer`) |
| `/dashboard` | Resumen de métricas, prioridades y actividad reciente por rol |
| `/workShop` | Información del taller activo |
| `/member` | Gestión de equipo interno (`admin`, `mechanic`) y desactivación |
| `/clients` | Directorio de clientes y vinculación por código único o WhatsApp |
| `/vehicles` | Registro y consulta de vehículos por cliente |
| `/workOrder` | Creación, listado y consulta de órdenes (incluye `/my-orders` para clientes) |
| `/workSessionOrder` | Seguimiento técnico, diagnóstico, reasignación y cierre de sesiones |
| `/budgets` | Revisiones de presupuesto, validación administrativa y respuestas de cliente |
| `/workOrderItems` | Ítems detallados por revisión de presupuesto |
| `/payments` | Registro de abonos y cálculo de saldo autorizado/pendiente |
| `/notifications` | Consulta y marcado de notificaciones leídas |
