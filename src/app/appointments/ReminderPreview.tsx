import type { OwnReminder } from "@/server/booking-service";
import { ReminderMessage } from "../_components/ReminderMessage";

export function ReminderPreview({ reminders }: { reminders: OwnReminder[] }) {
  return (
    <section aria-labelledby="reminders-h" className="a-reminders" data-slot="reminder-preview">
      <h2 id="reminders-h">Messages for this appointment</h2>
      <p className="a-notice" role="note">Demo: no messages are sent. This is what the patient would receive.</p>
      {reminders.length === 0 ? (
        <p className="a-muted">No messages are logged for this appointment.</p>
      ) : (
        reminders.map((r) => <ReminderMessage key={`${r.kind}-${r.channel}`} {...r} />)
      )}
    </section>
  );
}
