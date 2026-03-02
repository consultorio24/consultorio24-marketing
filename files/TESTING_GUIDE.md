# Guía de pruebas end-to-end — Consultorio24

## 1. Instalar dependencias

```bash
npm install stripe @supabase/supabase-js
# Para emails:
npm install resend
```

Agrega al `.env.local`:
```
RESEND_API_KEY=re_...                              # Crea cuenta en resend.com (plan free = 100 emails/día)
EMAIL_FROM=Consultorio24 <hola@consultorio24.com>
CRON_SECRET=un_string_largo_y_aleatorio
```

---

## 2. Correr el SQL en Supabase

1. Entra a **Supabase Dashboard → SQL Editor → New query**
2. Pega y ejecuta el contenido de `supabase/schema.sql`
3. Verifica en **Table Editor** que existan las tablas `specialists` y `appointments`
4. El especialista de prueba `dra-prueba` debería aparecer en `specialists`

---

## 3. Levantar el servidor local

```bash
npm run dev
# App disponible en http://localhost:3000
```

---

## 4. Configurar webhooks locales

### Stripe CLI (webhooks de Stripe → localhost)

```bash
# Instalar Stripe CLI
brew install stripe/stripe-cli/stripe
# o: https://stripe.com/docs/stripe-cli

# Login
stripe login

# Redirigir eventos al servidor local
stripe listen --forward-to localhost:3000/api/webhooks/stripe
# Copia el webhook secret que imprime: whsec_xxx
# Actualiza STRIPE_WEBHOOK_SECRET en .env.local con ese valor
```

### ngrok o localtunnel (Cal.com webhook → localhost)

```bash
# Opción A: ngrok
brew install ngrok
ngrok http 3000
# Copia la URL pública: https://xxxxx.ngrok-free.app

# Opción B: localtunnel
npx localtunnel --port 3000
```

Registra el webhook en Cal.com:
- **Cal.com Dashboard → Settings → Developer → Webhooks → New webhook**
- URL: `https://TU_URL_PUBLICA/api/webhooks/cal`
- Secret: el valor de `CAL_WEBHOOK_SECRET` en tu `.env.local` (`cal_webhook_c24_2026`)
- Eventos: `BOOKING_CREATED`, `BOOKING_CANCELLED`, `BOOKING_RESCHEDULED`

---

## 5. Flujo completo de prueba

### 5.1 Registrar un especialista

1. Ve a `http://localhost:3000/onboarding`
2. Llena los 4 pasos con datos reales:
   - **cal_username**: debe ser un usuario real en Cal.com con horarios configurados
   - En el paso 4 (Stripe), completa el onboarding con cuenta de prueba
3. Verifica en Supabase que se creó el registro en `specialists`
4. **Aprueba manualmente** el especialista en Supabase:
   ```sql
   UPDATE specialists SET is_public = TRUE, is_approved = TRUE
   WHERE email = 'tu@email.com';
   ```

### 5.2 Ver el directorio

- Ve a `http://localhost:3000/directorio`
- El especialista debe aparecer con sus datos reales
- Prueba los filtros de especialidad, idioma y precio

### 5.3 Reservar una consulta

1. Ve a `http://localhost:3000/[username_del_especialista]`
2. Debes ver horarios reales desde Cal.com (si el `cal_username` es válido)
3. Haz clic en un horario → llena nombre y email → clic en "Pagar"
4. En el checkout de Stripe usa tarjeta de prueba:
   ```
   Número: 4242 4242 4242 4242
   Fecha:  cualquier fecha futura
   CVC:    cualquier 3 dígitos
   ```
5. Completa el pago → deberías ser redirigido a `/mis-citas?success=1&email=xxx`

### 5.4 Verificar el webhook de Stripe

En la terminal con `stripe listen` deberías ver:
```
--> payment_intent.created
--> checkout.session.completed   [200 OK]
```

En Supabase verifica que el appointment tiene:
- `status = 'confirmed'`
- `daily_room_url` con la URL de la sala Daily.co
- `stripe_payment_intent_id` lleno

### 5.5 Verificar emails

En los logs del servidor deberías ver el email enviado (o en tu bandeja de Resend si tienes API key).

### 5.6 Ver citas como paciente

1. Ve a `http://localhost:3000/mis-citas`
2. Ingresa el email con el que hiciste la reserva
3. Verifica el código OTP que llega al correo
4. Deberías ver la cita confirmada

### 5.7 Ver dashboard como especialista

1. Ve a `http://localhost:3000/dashboard`
2. Ingresa el email del especialista
3. Deberías ver la cita en "Próximas" con el link a la sala Daily.co

### 5.8 Cancelar una cita

**Con reembolso** (más de 6 horas antes):
- En `/mis-citas` → "Cancelar cita" → aparece mensaje de reembolso completo
- En Stripe Dashboard verifica el refund en la sección Payments

**Sin reembolso** (menos de 6 horas antes):
- Modifica `scheduled_at` en Supabase para que sea en 2 horas:
  ```sql
  UPDATE appointments SET scheduled_at = NOW() + INTERVAL '2 hours'
  WHERE id = 'uuid_de_la_cita';
  ```
- Intenta cancelar → deberías ver advertencia de que no hay reembolso

### 5.9 Reembolso manual desde dashboard del especialista

1. En `/dashboard` → botón "Reembolsar" en cualquier cita confirmada
2. Confirma en el diálogo
3. Verifica en Stripe Dashboard que aparece el refund

---

## 6. Checklist antes de deploy a producción

- [ ] SQL ejecutado en Supabase de producción
- [ ] Variables de entorno configuradas en Vercel (Settings → Environment Variables)
- [ ] Webhook de Stripe registrado en https://dashboard.stripe.com/webhooks
  - URL: `https://app.consultorio24.com/api/webhooks/stripe`
  - Eventos: `checkout.session.completed`, `payment_intent.payment_failed`, `charge.dispute.created`, `account.updated`
- [ ] Webhook de Cal.com registrado con URL de producción
- [ ] `STRIPE_WEBHOOK_SECRET` actualizado con el secret del webhook de producción (no el de stripe listen)
- [ ] Dominio de email verificado en Resend para evitar spam
- [ ] `vercel.json` con cron subido al repositorio
- [ ] `CRON_SECRET` configurado en Vercel
- [ ] RLS activo en Supabase (ya está en el SQL)
- [ ] Probar un pago real con tarjeta de crédito real en staging

---

## 7. Comandos útiles

```bash
# Ver logs de Vercel en tiempo real (después de deploy)
vercel logs --follow

# Probar el cron manualmente en local
curl -H "Authorization: Bearer TU_CRON_SECRET" http://localhost:3000/api/cron

# Listar webhooks activos de Stripe
stripe webhooks list

# Trigger manual de un evento Stripe para pruebas
stripe trigger checkout.session.completed
```
