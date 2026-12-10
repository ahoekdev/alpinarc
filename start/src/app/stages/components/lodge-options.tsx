import type { LodgeResponse } from "@/lib/api/__generated__/alpinarcApiV1.schemas";

type LodgeOptionsProps = {
  lodges: LodgeResponse[] | undefined;
  isPending: boolean;
};

export function LodgeOptions({ lodges, isPending }: LodgeOptionsProps) {
  return (
    <>
      <option value="" disabled>
        {isPending ? "Loading lodges…" : "Choose a lodge"}
      </option>
      {lodges?.map((lodge) => (
        <option key={lodge.id} value={lodge.id}>
          {lodge.name}
        </option>
      ))}
    </>
  );
}
