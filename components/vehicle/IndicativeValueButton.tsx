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
  variant?: "card" | "report" | "action";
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
  if (!value) return null;

  if (variant === "action") {
    return (
      <div
        data-indicative-value=""
        className={`hidden min-h-11 items-center gap-2 whitespace-nowrap rounded-[9px] border border-[#c5e3d1] bg-[#f3faf6] px-3.5 text-[14px] font-semibold leading-none md:inline-flex ${className}`.trim()}
      >
        <Wallet className="h-4 w-4 shrink-0 text-[#1b7a43]" strokeWidth={2} aria-hidden />
        <span className="uppercase tracking-[0.06em] text-[#3e6b50]">Indicative value</span>
        <span className="font-extrabold tracking-tight text-[#143026]">
          {formatIndicativeGbp(value.amountGbp)}
        </span>
      </div>
    );
  }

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
        <p className="mt-0.5 text-[22px] font-extrabold leading-none tracking-tight text-[#143026]">
          {formatIndicativeGbp(value.amountGbp)}
        </p>
      </div>
    </div>
  );
}
