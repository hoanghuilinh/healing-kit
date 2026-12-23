"use client";

import { KeepTheReceipt, type KeepTheReceiptProps } from "@/components/ui/keep-the-receipt";

export default function KeepTheReceiptDemo(props: Partial<KeepTheReceiptProps>) {
  return (
    <div className="grid min-h-svh place-items-center content-center bg-background p-4 text-foreground">
      <KeepTheReceipt
        aria-label="Your receipt"
        shop="Corner Table"
        details={["14 Mill Lane", "December 23, 9:14 AM"]}
        items={[
          { name: "Flat white", count: 2, price: 4.5 },
          { name: "Cardamom bun", price: 4.25 },
          { name: "Rye loaf", price: 7.5 },
          { name: "Plum jam", price: 6 },
        ]}
        extras={[
          { label: "Tax 8.5%", amount: 2.27 },
          { label: "Tip", amount: 3 },
        ]}
        number="CT-20418"
        footer="Bring this back by Sunday, and the next coffee is on us."
        {...props}
      />
    </div>
  );
}
