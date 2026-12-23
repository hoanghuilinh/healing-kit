"use client";

import { ByHeart, type ByHeartProps } from "@/components/ui/by-heart";

const PHRASES = [
  { id: "sua-da", front: "Cho mình một cà phê sữa đá", back: "One iced milk coffee, please", note: "Sữa is milk, đá is ice." },
  { id: "it-duong", front: "Ít đường thôi nhé", back: "Just a little sugar" },
  { id: "mang-di", front: "Mang đi ạ", back: "To go, please", note: "The ạ at the end is what makes it polite." },
  { id: "trung", front: "Cà phê trứng", back: "Egg coffee", note: "Whipped yolk on top. It was invented in Hanoi." },
  { id: "ngoai", front: "Ngồi ngoài được không?", back: "Can we sit outside?" },
  { id: "nuoc", front: "Cho mình xin cốc nước", back: "Could I have a glass of water?" },
  { id: "wifi", front: "Mật khẩu wifi là gì?", back: "What is the wifi password?", note: "Mật khẩu is password. The rest you know." },
  { id: "tien", front: "Của mình hết bao nhiêu?", back: "How much is mine?" },
  { id: "ngon", front: "Ngon quá!", back: "So good!" },
];

export default function ByHeartDemo(props: Partial<ByHeartProps>) {
  return (
    <div className="grid min-h-svh grid-cols-[minmax(0,1fr)] content-center bg-[#cddad2] py-8 dark:bg-[#18211e]">
      <div className="px-8 text-center">
        <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">Coffee in Hanoi</h2>
        <p className="mt-1.5 text-foreground/75">Nine things to say at the counter.</p>
      </div>
      <ByHeart aria-label="Coffee in Hanoi" cards={PHRASES} lang="vi" {...props} />
    </div>
  );
}
