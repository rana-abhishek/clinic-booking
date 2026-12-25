import { SlotPicker } from "./SlotPicker";

export default function Page() {
  return (
    <div className="max-w-6xl">
      <h1 className="font-b-head text-[2.6rem] font-extrabold leading-none md:text-[3.6rem]">Book a slot</h1>
      <SlotPicker />
    </div>
  );
}
