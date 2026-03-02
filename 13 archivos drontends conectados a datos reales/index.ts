import { supabaseAdmin } from "@/lib/db/supabase";

/**
 * lib/state-machine/index.ts
 *
 * Appointment lifecycle state machine.
 *
 * States:
 *   pending_payment → confirmed → completed
 *                  ↘           ↘ canceled
 *                    canceled     disputed
 *
 * Transitions are driven by external events (Stripe webhooks, Cal.com webhooks, cron jobs).
 */

type AppointmentStatus = "pending_payment" | "confirmed" | "canceled" | "completed" | "disputed";

type TransitionEvent =
  | "payment_confirmed"
  | "payment_failed"
  | "cal_canceled"
  | "patient_canceled"
  | "specialist_canceled"
  | "session_completed"
  | "dispute_opened"
  | "dispute_resolved";

interface Transition {
  from: AppointmentStatus | AppointmentStatus[];
  to: AppointmentStatus;
  sideEffect?: (appointmentId: string) => Promise<void>;
}

const TRANSITIONS: Record<TransitionEvent, Transition> = {
  payment_confirmed: {
    from: "pending_payment",
    to: "confirmed",
  },
  payment_failed: {
    from: "pending_payment",
    to: "canceled",
  },
  cal_canceled: {
    from: ["confirmed", "pending_payment"],
    to: "canceled",
  },
  patient_canceled: {
    from: "confirmed",
    to: "canceled",
  },
  specialist_canceled: {
    from: "confirmed",
    to: "canceled",
  },
  session_completed: {
    from: "confirmed",
    to: "completed",
  },
  dispute_opened: {
    from: ["confirmed", "completed"],
    to: "disputed",
  },
  dispute_resolved: {
    from: "disputed",
    to: "completed",
  },
};

/**
 * Advance the appointment state machine.
 *
 * @param appointmentId UUID of the appointment
 * @param event         The event that triggered the transition
 * @returns             The new status, or null if the transition was invalid/skipped
 */
export async function advanceAppointmentState(
  appointmentId: string,
  event: TransitionEvent
): Promise<AppointmentStatus | null> {
  const db = supabaseAdmin();

  const { data: appt, error } = await db
    .from("appointments")
    .select("id, status")
    .eq("id", appointmentId)
    .single();

  if (error || !appt) {
    console.error(`[state-machine] Appointment ${appointmentId} not found`);
    return null;
  }

  const currentStatus = appt.status as AppointmentStatus;
  const transition = TRANSITIONS[event];

  if (!transition) {
    console.warn(`[state-machine] Unknown event: ${event}`);
    return null;
  }

  const validFrom = Array.isArray(transition.from) ? transition.from : [transition.from];

  if (!validFrom.includes(currentStatus)) {
    console.warn(
      `[state-machine] Invalid transition: ${currentStatus} → ${event} → ${transition.to}. Skipping.`
    );
    return null;
  }

  const { error: updateError } = await db
    .from("appointments")
    .update({ status: transition.to })
    .eq("id", appointmentId)
    .eq("status", currentStatus); // Optimistic concurrency

  if (updateError) {
    console.error(`[state-machine] Update failed for ${appointmentId}:`, updateError);
    return null;
  }

  // Run side effect if defined
  if (transition.sideEffect) {
    try {
      await transition.sideEffect(appointmentId);
    } catch (err) {
      // Log but don't fail — state was already updated
      console.error(`[state-machine] Side effect error for ${event}:`, err);
    }
  }

  console.log(`[state-machine] ${appointmentId}: ${currentStatus} → ${transition.to} (${event})`);
  return transition.to;
}

/**
 * Mark appointments as "completed" if they are in "confirmed" status
 * and the scheduled time has passed by more than 90 minutes.
 * Called by the cron job.
 */
export async function markCompletedAppointments(): Promise<number> {
  const db = supabaseAdmin();

  const cutoff = new Date(Date.now() - 90 * 60 * 1000).toISOString();

  const { data: toComplete, error } = await db
    .from("appointments")
    .select("id")
    .eq("status", "confirmed")
    .lt("scheduled_at", cutoff);

  if (error || !toComplete) return 0;

  let count = 0;
  for (const appt of toComplete) {
    const result = await advanceAppointmentState(appt.id, "session_completed");
    if (result) count++;
  }

  return count;
}
