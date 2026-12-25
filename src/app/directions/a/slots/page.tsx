import { SlotPicker } from "./SlotPicker";

export default function Page() {
  return (
    <div className="max-w-[40rem]">
      <h1 className="font-a-head text-[2.44rem] font-semibold leading-[1.15]">Book a slot</h1>
      <p className="mt-3 text-[1.25rem]">Four short steps. Nothing is saved or sent in this demo.</p>
      <SlotPicker />
    </div>
  );
}
