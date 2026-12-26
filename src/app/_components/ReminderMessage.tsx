import { formatVisit } from "@/lib/format";
import { CHANNEL_LABEL, KIND_LABEL, splitMessage, type Channel, type ReminderKind } from "@/lib/reminders";

/** One simulated message: kind, channel, when it would go out, and its text. Shared by the patient preview and the admin log. */
export function ReminderMessage({ kind, channel, scheduledFor, body, level = "h3" }: {
  kind: string; channel: string; scheduledFor: Date; body: string; level?: "h3" | "p";
}) {
  const { subject, body: text } = splitMessage(channel, body);
  const Heading = level;
  return (
    <article className="a-msg">
      <Heading className="a-msg-title">{KIND_LABEL[kind as ReminderKind] ?? kind}</Heading>
      <p className="a-muted a-msg-meta">{CHANNEL_LABEL[channel as Channel] ?? channel} · would go out {formatVisit(scheduledFor)}</p>
      {subject && <p className="a-msg-subject"><span className="a-muted">Subject:</span> {subject}</p>}
      <p className="a-msg-body">{text}</p>
    </article>
  );
}
