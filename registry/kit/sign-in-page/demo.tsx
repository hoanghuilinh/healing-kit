"use client";

import { SignInPage, type SignInPageProps } from "@/components/ui/sign-in-page";
import { StillWater } from "@/components/ui/still-water";

// Stands in for your server. Codes that start with 2468 work, and so does the password "lowtide".
const after = <T,>(value: T) => new Promise<T>((done) => setTimeout(() => done(value), 800));

export default function SignInPageDemo(props: Partial<SignInPageProps>) {
  return (
    <SignInPage
      brand="Low Tide Walks"
      onSendCode={() => after(undefined)}
      onCode={(_, code) => after(code.startsWith("2468"))}
      onPassword={(_, password) => after(password === "lowtide")}
      footer={
        <>
          First time here?{" "}
          <a href="#join" className="font-medium text-foreground underline underline-offset-4">
            Come along on Saturday
          </a>
        </>
      }
      art={
        <StillWater className="flex items-end p-10 text-white">
          <p className="max-w-[18ch] text-3xl leading-tight font-semibold tracking-tight">High water today at 14:20. Walk before noon.</p>
        </StillWater>
      }
      {...props}
    />
  );
}
