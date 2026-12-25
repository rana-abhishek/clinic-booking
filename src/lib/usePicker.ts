"use client";

import { useState } from "react";
import { doctors, services, type Doctor, type DoctorId, type Service } from "@/data/clinic";
import { dayState, slotsFor, type Slot } from "@/lib/slots";

export type Picker = ReturnType<typeof usePicker>;

export function usePicker() {
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [doctorId, setDoctorId] = useState<DoctorId | null>(null);
  const [dayId, setDayId] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const service: Service | undefined = services.find((s) => s.id === serviceId);
  const doctor: Doctor | undefined = doctors.find((d) => d.id === doctorId);
  const offering = service ? doctors.filter((d) => service.doctorIds.includes(d.id)) : [];
  const slots: Slot[] = doctorId && dayId ? slotsFor(doctorId, dayId) : [];

  return {
    service,
    doctor,
    offering,
    slots,
    dayId,
    time,
    confirmed,
    dayStateFor: (id: string) => (doctorId ? dayState(doctorId, id) : "open"),
    pickService(id: string) {
      const s = services.find((x) => x.id === id);
      setServiceId(id);
      setDayId(null);
      setTime(null);
      setConfirmed(false);
      setDoctorId(s && s.doctorIds.length === 1 ? (s.doctorIds[0] ?? null) : null);
    },
    pickDoctor(id: DoctorId) {
      setDoctorId(id);
      setDayId(null);
      setTime(null);
      setConfirmed(false);
    },
    pickDay(id: string) {
      setDayId(id);
      setTime(null);
      setConfirmed(false);
    },
    pickTime(t: string) {
      setTime(t);
      setConfirmed(false);
    },
    confirm: () => setConfirmed(true),
    ready: Boolean(service && doctor && dayId && time),
  };
}
