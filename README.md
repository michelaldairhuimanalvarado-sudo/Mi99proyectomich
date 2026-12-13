# MICH LUXE

Tienda virtual de lujo construida con **Next.js 16 (App Router) + TypeScript**, con panel de administración completo, carrito, cuentas de cliente, pedidos e imágenes subibles desde el celular.

Estética: fondo negro elegante, detalles dorados, tipografía serif para títulos y diseño adaptable a Android, iPhone, tablets y computadoras.

---

## 1. Funcionalidades

### Tienda pública
- Portada con logo, banner principal, mensaje de bienvenida, buscador y ofertas.
- Categorías con imágenes y sección de productos destacados.
- Catálogo (`/tienda`) con búsqueda, filtro por categoría, ofertas y ordenamiento por precio/nombre.
- Tarjetas de producto pequeñas y elegantes con imagen, nombre, precio, precio anterior y botón de compra.
- Página de detalle (`/producto/[slug]`) con descripción, stock, cantidad y añadir al carrito.
- Carrito (`/carrito`) persistente en el navegador.
- Checkout (`/checkout`) con datos de envío y métodos de pago configurables.
- Registro, inicio de sesión, perfil del cliente (`/cuenta`) e historial de compras.

### Panel de administración (`/admin`)
- Acceso exclusivo para rol `admin`.
- **Resumen** con ventas, pedidos, productos, clientes y alertas de stock.
- **Productos**: crear, editar, eliminar, precios, precio de oferta, stock, destacado, activo/inactivo, categoría e imágenes.
- **Categorías**: crear, editar, reordenar y eliminar con imagen.
- **Pedidos**: filtrar por estado y actualizar estado (pendiente, pagado, enviado, entregado, cancelado).
- **Clientes y administradores**: ver clientes, crear más administradores, cambiar roles, editar datos y eliminar cuentas.
- **Ajustes**: logo (texto o imagen), banner, textos de bienvenida, colores, tipografía, moneda, envío, contacto, redes, métodos de pago y **modo mantenimiento**.

---

## 2. Ejecutar en local

```bash
npm install
npm run dev      # http://localhost:3000
```

Compilar y servir en producción:

```bash
npm run build
npm start
```

### Acceso de administrador inicial

| Correo | Contraseña |
| --- | --- |
| `admin@michluxe.com` | `MichLuxe2024!` |

> Cámbiala en **Panel → Clientes y administradores** en cuanto entres.

Sin Supabase configurado, la tienda usa un almacenamiento local en `data/store.json` con categorías, productos y el administrador de ejemplo ya cargados. Todo lo que edites se conserva entre reinicios del servidor.

---

## 3. Conectar Supabase (recomendado, datos permanentes)

1. En AppJet entra a **Settings → Supabase** y conecta tu proyecto (o crea uno en [supabase.com](https://supabase.com)).
2. Abre **Supabase → SQL Editor → New query**, pega el contenido de [`supabase/schema.sql`](supabase/schema.sql) y ejecútalo. Crea las tablas `ml_users`, `ml_categories`, `ml_products`, `ml_orders`, `ml_settings` y el bucket de imágenes `mich-luxe-media`.
3. Define estas variables de entorno (Settings → Environment variables):

| Variable | Uso |
| --- | --- |
| `SUPABASE_URL` | URL del proyecto (`https://xxxx.supabase.co`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave de servicio; la app la usa solo desde el servidor |
| `SUPABASE_ANON_KEY` | Opcional, alternativa de lectura |
| `AUTH_SECRET` | Cadena aleatoria larga para firmar las sesiones |

La aplicación detecta Supabase automáticamente (`lib/store.ts`) y migra la semilla inicial la primera vez. Las imágenes subidas se guardan en el bucket público `mich-luxe-media`.

> Las tablas tienen RLS activado sin políticas públicas: el acceso ocurre únicamente desde el servidor con la *service role key*.

---

## 4. Estructura del proyecto

```
app/
  (shop)/            tienda pública: portada, catálogo, producto, carrito, checkout, cuenta
  (auth)/            login y registro
  admin/             panel de administración (protegido por rol)
  api/               rutas de API (auth, pedidos, subida, administración)
  mantenimiento/     pantalla de modo mantenimiento
components/          UI de tienda, carrito y panel (admin/)
lib/                 tipos, ajustes por defecto, sesión, formato y capa de datos
  adapters/          supabase.ts (producción) y json.ts (almacenamiento local)
public/img/          ilustraciones SVG de banner, categorías y productos
supabase/schema.sql  esquema SQL de Supabase
Dockerfile           imagen de producción (Node 24 Alpine, usuario no root)
```

### Capa de datos

`lib/store.ts` elige el adaptador: Supabase si hay credenciales, JSON local si no. Ambos implementan la misma interfaz `DataStore` (`lib/types.ts`), por lo que la UI y las APIs no cambian.

---

## 5. Despliegue

El `Dockerfile` compila la app en modo *standalone*, la ejecuta con Node 24 Alpine en el puerto `3000` escuchando en `0.0.0.0` y corre como usuario sin privilegios. En AppJet basta con desplegar la rama; el puerto y las variables se gestionan desde Settings.
