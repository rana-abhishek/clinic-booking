import type { Metadata } from "next";
import { StatesDemo } from "../_components/StatesDemo";

export const metadata: Metadata = { title: { absolute: "Loading and error states · Tulsi Court Clinic" } };

export default function StatesPage() {
  return (
    <div className="wrap page">
      <div className="page-head"><h1>Loading and error states</h1></div>
      <StatesDemo />
    </div>
  );
}
