/**
 * lib/daily.ts
 *
 * Creates a private Daily.co room for a consultation.
 * Rooms are named by appointment id and are set to expire
 * 4 hours after the scheduled time (buffer for late starts / overruns).
 */

const DAILY_API_KEY = process.env.DAILY_API_KEY!;
const DAILY_DOMAIN = process.env.DAILY_DOMAIN!; // "consultorio24"

interface CreateRoomOptions {
  appointmentId: string;
  scheduledAt: string; // ISO string
  expiryBufferHours?: number;
}

interface DailyRoom {
  id: string;
  name: string;
  url: string;
  created_at: string;
}

export async function createDailyRoom({
  appointmentId,
  scheduledAt,
  expiryBufferHours = 4,
}: CreateRoomOptions): Promise<string> {
  const scheduledDate = new Date(scheduledAt);
  // Room expires N hours after the scheduled time
  const expiresAt = new Date(scheduledDate.getTime() + expiryBufferHours * 60 * 60 * 1000);
  const exp = Math.floor(expiresAt.getTime() / 1000); // Unix timestamp

  // Room name: "c24-<appointmentId>" — must be URL-safe
  const roomName = `c24-${appointmentId}`;

  const res = await fetch("https://api.daily.co/v1/rooms", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${DAILY_API_KEY}`,
    },
    body: JSON.stringify({
      name: roomName,
      privacy: "private", // Requires a meeting token to enter
      properties: {
        exp,
        enable_screenshare: false,
        enable_recording: "cloud",
        max_participants: 2,
        // Auto-admit the first participant (specialist) as owner
        owner_only_broadcast: false,
        // Kick everyone after 90 minutes to prevent over-runs
        eject_after_elapsed: 90 * 60,
        // Waiting room — participant waits until specialist joins
        enable_prejoin_ui: true,
      },
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    // If room already exists (409 Conflict), just return the URL
    if (res.status === 409) {
      return `https://${DAILY_DOMAIN}.daily.co/${roomName}`;
    }
    throw new Error(`Daily.co room creation failed (${res.status}): ${body}`);
  }

  const room: DailyRoom = await res.json();
  return room.url;
}

/**
 * Delete a Daily.co room (called when appointment is canceled).
 * Silently ignores 404 (room already expired/deleted).
 */
export async function deleteDailyRoom(roomUrl: string): Promise<void> {
  // Extract room name from URL: https://consultorio24.daily.co/c24-<id>
  const roomName = roomUrl.split("/").pop();
  if (!roomName) return;

  await fetch(`https://api.daily.co/v1/rooms/${roomName}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${DAILY_API_KEY}`,
    },
  });
}
