import { TrashIcon } from "@healing-icons/react";

import { HoldToConfirm, type HoldToConfirmProps } from "@/components/ui/hold-to-confirm";

export default function HoldToConfirmDemo(props: Partial<HoldToConfirmProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-3xl border bg-card p-6 text-card-foreground shadow-sm">
        <h2 className="text-lg font-semibold">Delete “Autumn catalog”?</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          48 pages and 212 photos will be removed for all 6 editors. This cannot be undone.
        </p>
        <HoldToConfirm className="mt-6 w-full" icon={<TrashIcon />} {...props} />
      </div>
    </div>
  );
}
