import { Wallet } from "lucide-react";
import {
  formatIndicativeGbp,
  indicativeVehicleValue,
} from "@/lib/valuation/indicative-value";
import type { VehicleRecord } from "@/types/vehicle";

export function IndicativeValueButton({
  vehicle,
  variant = "card",
  className = "",
}: {
  vehicle: VehicleRecord;
  variant?: "card" | "report";
  className?: string;
}) {
  const value = indicativeVehicleValue({
    make: vehicle.summary.make,
    model: `${vehicle.summary.model} ${vehicle.summary.modelTitle ?? ""}`,
    year: vehicle.summary.year,
    mileage: vehicle.summary.latestMileage,
    fuelType: vehicle.summary.fuelType,
    vehicleCategory: vehicle.summary.vehicleCategory,
  });

  const radius = variant === "report" ? "rounded-[10px]" : "rounded-[12px]";

  return (
    <div
      data-indicative-value=""
      className={`relative flex min-h-[58px] items-center gap-2.5 overflow-hidden border border-[#c5e3d1] bg-[#f3faf6] px-3 py-2 ${radius} ${className}`.trim()}
    >
      <span
        className="absolute left-2.5 top-0 h-[2px] w-4 rounded-b-full bg-[#1b7a43]"
        aria-hidden
      />
      <Wallet className="h-[18px] w-[18px] shrink-0 text-[#1b7a43]" strokeWidth={2} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase leading-tight tracking-[0.08em] text-[#3e6b50]">
          Indicative value
        </p>
        {value ? (
          <p className="mt-0.5 text-[22px] font-extrabold leading-none tracking-tight text-[#143026]">
            {formatIndicativeGbp(value.amountGbp)}
          </p>
        ) : (
          <p className="mt-0.5 text-[14px] font-bold leading-tight text-[#3e6b50]">Not available</p>
        )}
      </div>
      {value ? (
        <p className="shrink-0 text-[13px] font-semibold leading-none text-[#3e6b50]">{value.tolerance}</p>
      ) : null}
    </div>
  );
}
