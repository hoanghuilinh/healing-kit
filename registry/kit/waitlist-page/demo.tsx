"use client";

import { WaitlistPage, type WaitlistPageProps } from "@/components/ui/waitlist-page";

// Stands in for your server.
const join = () => new Promise<{ place: number; link: string }>((done) => setTimeout(() => done({ place: 318, link: "https://longway.example/with/you-318" }), 700));

export default function WaitlistPageDemo(props: Partial<WaitlistPageProps>) {
  return (
    <WaitlistPage
      brand="Longway"
      title="The slow way home is almost ready"
      text="Longway finds the prettier train. It adds twenty minutes on purpose and tells you which side to sit on."
      promise="Opens in spring"
      onJoin={join}
      {...props}
    />
  );
}
