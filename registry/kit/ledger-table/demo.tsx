import { LedgerTable, type LedgerColumn, type LedgerRow, type LedgerTableProps } from "@/components/ui/ledger-table";

const columns: LedgerColumn[] = [
  { key: "job", label: "Job" },
  { key: "client", label: "Client" },
  { key: "due", label: "Due", type: "date" },
  { key: "hours", label: "Hours", type: "number", total: "sum", bar: true },
  { key: "price", label: "Price", type: "number", total: "sum", format: { style: "currency", currency: "EUR", maximumFractionDigits: 0 } },
];

const rows: LedgerRow[] = [
  { id: "a", job: "Oak shelves", client: "Studio Orla", due: "2026-05-29", hours: 34, price: 2380 },
  { id: "b", job: "Café counter", client: "Phin & Co", due: "2026-06-12", hours: 61, price: 5140 },
  { id: "c", job: "Chair repair", client: "Hạnh Vũ", due: "2026-05-21", hours: 5, price: 260 },
  { id: "d", job: "Library steps", client: "City Library", due: "2026-07-03", hours: 22, price: 1690 },
  { id: "e", job: "Bed frame", client: "Ines Duarte", due: "2026-06-05", hours: 28, price: 1950 },
  { id: "f", job: "Shop sign", client: "Rosa Blooms", due: "2026-05-26", hours: 9, price: 540 },
  { id: "g", job: "Window seat", client: "Bảo Nguyễn", due: "2026-06-19", hours: 41, price: 3020 },
];

export default function LedgerTableDemo(props: Partial<LedgerTableProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-5 md:p-10">
      <div className="w-full max-w-3xl">
        <h2 className="mb-1 text-2xl font-semibold tracking-tight">Workshop jobs</h2>
        <p className="mb-5 text-muted-foreground">Pick a few to add them up.</p>
        <LedgerTable caption="Workshop jobs" columns={columns} rows={rows} defaultSort={{ key: "due", down: false }} {...props} />
      </div>
    </div>
  );
}
