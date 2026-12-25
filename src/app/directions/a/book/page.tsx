import type { Metadata } from "next";
import { BookingWizard } from "../_components/BookingWizard";

export const metadata: Metadata = {
  title: { absolute: "Book an appointment · Tulsi Court Clinic" },
  description: "Choose a service, doctor and time at Tulsi Court Clinic in Pune. Pay at the clinic.",
};

export default function BookPage() {
  return (
    <div className="a-wrap a-page">
      <BookingWizard />
    </div>
  );
}
