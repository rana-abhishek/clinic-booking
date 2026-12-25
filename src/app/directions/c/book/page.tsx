import type { Metadata } from "next";
import { BookingFlow } from "../_components/BookingFlow";

export const metadata: Metadata = { title: { absolute: "Book an appointment · Tulsi Court Clinic" }, description: "Choose a service, pick a time and book your visit at Tulsi Court Clinic. Pay at the clinic." };

export default function BookPage() {
  return <BookingFlow />;
}
