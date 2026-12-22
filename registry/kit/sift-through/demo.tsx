"use client";

import * as React from "react";

import { passes, SiftThrough, type SiftField, type SiftFilter, type SiftThroughProps } from "@/components/ui/sift-through";

const fields: SiftField[] = [
  { id: "kind", label: "Kind", options: ["Cabin", "Houseboat", "Tent", "Tower"] },
  { id: "price", label: "Price", type: "number", unit: "€{}" },
  { id: "near", label: "Near", options: ["The sea", "A forest", "A bakery", "Nothing at all"] },
  { id: "beds", label: "Beds", type: "number" },
];
const places = [
  { name: "The salt keeper's cabin", kind: "Cabin", price: 84, near: ["The sea"], beds: 2, art: "tide" },
  { name: "Low bridge", kind: "Houseboat", price: 120, near: ["The sea", "A bakery"], beds: 4, art: "stones" },
  { name: "Ninth ridge", kind: "Tent", price: 32, near: ["Nothing at all"], beds: 2, art: "ridges" },
  { name: "Water tower no. 4", kind: "Tower", price: 145, near: ["A bakery"], beds: 3, art: "arches" },
  { name: "Pine end", kind: "Cabin", price: 96, near: ["A forest"], beds: 5, art: "meadow" },
  { name: "The far camp", kind: "Tent", price: 45, near: ["Nothing at all"], beds: 4, art: "dunes" },
];

export default function SiftThroughDemo(props: Partial<SiftThroughProps>) {
  const [filters, setFilters] = React.useState<SiftFilter[]>([{ field: "price", yes: false, values: [100] }]);
  const left = places.filter((place) => passes(place, filters));
  return (
    <div className="mx-auto min-h-svh max-w-2xl p-5 pt-14">
      <h2 className="mb-5 text-2xl font-semibold tracking-tight">Places to sleep</h2>
      <SiftThrough fields={fields} rows={places} value={filters} onValueChange={setFilters} {...props} />
      <p role="status" className="mt-5 text-sm text-muted-foreground">{left.length === 1 ? "1 place" : `${left.length || "No"} places`}</p>
      <ul className="mt-1">
        {left.map((place) => (
          <li key={place.name} className="flex items-center gap-4 border-b py-3">
            <img src={`/art/${place.art}.webp`} alt="" className="size-14 rounded-xl object-cover" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{place.name}</span>
              <span className="block truncate text-sm text-muted-foreground">{place.kind}, {place.beds} beds, near {place.near.join(" and ").toLowerCase()}</span>
            </span>
            <span className="font-medium">€{place.price}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
