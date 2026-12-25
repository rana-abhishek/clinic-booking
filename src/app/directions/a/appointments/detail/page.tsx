import type { Metadata } from "next";
import { AppointmentDetail } from "../../_components/AppointmentDetail";

export const metadata: Metadata = {
  title: { absolute: "Appointment details · Tulsi Court Clinic" },
  description: "Appointment details, reschedule or cancel at Tulsi Court Clinic.",
};

export default function DetailPage() {
  return (
    <div className="a-wrap a-page">
      <AppointmentDetail />
    </div>
  );
}
