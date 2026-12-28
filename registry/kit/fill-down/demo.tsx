"use client";

import { FillDown, type FillDownColumn, type FillDownProps } from "@/components/ui/fill-down";

const columns: FillDownColumn[] = [
  { key: "bed", label: "Bed", width: 88 },
  { key: "sow", label: "Sow on", type: "date", format: { weekday: "short", month: "short", day: "numeric" }, width: 128 },
  { key: "plant", label: "What", width: 150 },
  { key: "where", label: "Where", type: "choice", options: ["Outside", "Greenhouse", "Windowsill"], width: 132 },
  { key: "rows", label: "Rows", type: "number", width: 80 },
  { key: "each", label: "In a row", type: "number", width: 88 },
  { key: "seeds", label: "Seeds", type: "number", width: 88, from: ({ rows, each }) => (typeof rows === "number" && typeof each === "number" ? rows * each : null) },
  { key: "done", label: "Sown", type: "check", width: 80 },
];

const rows = [
  { bed: "Bed 1", sow: "2027-03-01", plant: "Broad beans", where: "Outside", rows: 3, each: 12, done: true },
  { bed: "Bed 2", sow: "2027-03-08", plant: "Carrots", where: "Outside", rows: 4, each: 60 },
  { bed: "Bed 3", plant: "Beetroot", where: "Outside", rows: 4, each: 25 },
  { bed: "Bed 4", plant: "Peas", where: "Outside", rows: 3, each: 30 },
  { bed: "Bed 5", plant: "Radishes", where: "Greenhouse", rows: "two", each: 40 },
  { bed: "Bed 6", plant: "Spinach", where: "Outside", rows: 5, each: 30 },
  { bed: "Bed 7", plant: "Lettuce", where: "Windowsill", rows: 2, each: 20 },
  { bed: "Bed 8", plant: "Leeks", where: "Greenhouse", rows: 3, each: 45 },
];
const saved = rows.map((row, i) => (i === 3 ? { ...row, rows: 2 } : i === 6 ? { ...row, where: "Greenhouse" } : row));

export default function FillDownDemo(props: Partial<FillDownProps>) {
  return (
    <div className="grid min-h-svh content-center bg-background p-4 sm:p-8">
      <div className="mx-auto w-full max-w-4xl">
        <h2 className="text-lg font-medium">What goes in the ground</h2>
        <p className="mt-1 text-muted-foreground">Take the two dates by their corner and pull. It knows which Monday comes next.</p>
        <FillDown columns={columns} defaultRows={rows} saved={saved} defaultPicked={[0, 1, 1, 1]} caption="Planting plan" className="mt-5" {...props} />
      </div>
    </div>
  );
}
