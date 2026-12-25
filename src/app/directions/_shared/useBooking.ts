"use client";
import { useState } from "react";
import { DAYS, DOCTORS, SERVICES, doctorById, type Day, type Doctor, type Service } from "./data";

export type BookingStep = 0 | 1 | 2 | 3; // 0 service and doctor, 1 day and time, 2 details, 3 confirmed

/** Headless booking state shared by the three directions. Presentation lives in each direction. */
export function useBooking() {
  const [step, setStep] = useState<BookingStep>(0);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [doctorId, setDoctorId] = useState<string | null>(null);
  const [dayId, setDayId] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const service: Service | undefined = SERVICES.find((s) => s.id === serviceId);
  const doctor: Doctor | undefined = doctorId ? doctorById(doctorId) : undefined;
  const day: Day | undefined = DAYS.find((d) => d.id === dayId);
  const doctorOptions = service ? service.doctorIds.map((id) => doctorById(id)!).filter(Boolean) : DOCTORS;
  return {
    step, setStep, service, doctor, day, slot, doctorOptions,
    chooseService: (id: string) => {
      setServiceId(id);
      const s = SERVICES.find((x) => x.id === id);
      setDoctorId(s && s.doctorIds.length === 1 ? s.doctorIds[0]! : null);
    },
    chooseDoctor: setDoctorId,
    chooseDay: (id: string) => { setDayId(id); setSlot(null); },
    chooseSlot: setSlot,
    canContinue: [Boolean(service && doctor), Boolean(day && slot), true, false][step]!,
    reset: () => { setStep(0); setServiceId(null); setDoctorId(null); setDayId(null); setSlot(null); },
  };
}
