"use client";

import * as React from "react";

import { CodeInput, type CodeInputProps } from "@/components/ui/code-input";

export default function CodeInputDemo(props: Partial<CodeInputProps>) {
  const [status, setStatus] = React.useState<"idle" | "checking" | "error" | "success">("idle");
  const [code, setCode] = React.useState("246");
  const message = {
    idle: "Any code that starts with 2468 works here.",
    checking: "Checking the code",
    error: "That code did not match. Check the message and try again.",
    success: "You are signed in.",
  }[status];

  return (
    <div className="flex min-h-svh items-center justify-center p-5">
      <div className="w-full max-w-md">
        <h2 className="text-2xl font-semibold tracking-tight">Check your phone</h2>
        <p className="mt-2 text-muted-foreground">We sent a code to the number ending in 204.</p>
        <CodeInput
          className="mt-7"
          status={status}
          value={code}
          onValueChange={(next) => {
            setCode(next);
            if (status === "error") setStatus("idle");
          }}
          onComplete={(next) => {
            setStatus("checking");
            setTimeout(() => setStatus(next.startsWith("2468") ? "success" : "error"), 1100);
          }}
          {...props}
        />
        <p className="mt-4 text-sm text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}
