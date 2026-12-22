"use client";

import { CreditCardIcon } from "@healing-icons/react";

import { CheckoutPage, type CheckoutPageProps } from "@/components/ui/checkout-page";

export default function CheckoutPageDemo(props: Partial<CheckoutPageProps>) {
  return (
    <CheckoutPage
      brand="Kiln & Co"
      items={[
        { id: "vase", name: "Branch vase", text: "Bottle green, 24 cm", image: "/art/vase.webp", price: 68, count: 1 },
        { id: "cup", name: "Morning cup", text: "Speckled, 300 ml", image: "/art/cup.webp", price: 24, count: 2 },
      ]}
      delivery={[
        { id: "post", name: "By post", text: "Three to five days", price: 0 },
        { id: "bike", name: "Bike courier", text: "Tomorrow, in the city", price: 9.5 },
      ]}
      payment={
        <p className="flex items-center gap-3 rounded-xl border border-dashed p-4 leading-6 text-muted-foreground">
          <CreditCardIcon size={22} className="shrink-0" />
          The card fields of your payment provider go here.
        </p>
      }
      promise="Broken in the post? We make you another one."
      onPay={() => new Promise((ready) => setTimeout(ready, 1400))}
      {...props}
    />
  );
}
