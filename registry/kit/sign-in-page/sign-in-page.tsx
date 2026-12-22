"use client";

import * as React from "react";
import { ArrowLeftIcon, EyeIcon, EyeSlashIcon } from "@healing-icons/react";

import { cn } from "@/lib/utils";
import { CodeInput } from "@/components/ui/code-input";

export interface SignInPageProps extends Omit<React.ComponentProps<"main">, "children" | "title"> {
  /** Your logo or name. */
  brand: React.ReactNode;
  title?: string;
  text?: string;
  /** Sends a code to this address. Throw an Error with words for people when it cannot. */
  onSendCode: (email: string) => Promise<void>;
  /** Checks the code. Return false when it is wrong. */
  onCode: (email: string, code: string) => Promise<boolean>;
  /** Checks a password. Leave it out to sign in with codes only. */
  onPassword?: (email: string, password: string) => Promise<boolean>;
  /** Runs once they are in, after the code field had a moment to say so. */
  onDone?: () => void;
  /** Number of characters in the code. */
  digits?: number;
  /** Other ways in, such as a button for each account you support. */
  others?: React.ReactNode;
  /** Small text at the bottom: help, terms. */
  footer?: React.ReactNode;
  /** Fills the other half on wide screens. */
  art?: React.ReactNode;
}

/** A page to sign in. Address first, then a code or a password, and it always says what happens next. */
export function SignInPage({ brand, title = "Welcome back", text = "Your address is enough. We send a code, so there is nothing to remember.", onSendCode, onCode, onPassword, onDone, digits = 6, others, footer, art, className, ...props }: SignInPageProps) {
  const id = React.useId();
  const [step, setStep] = React.useState<"address" | "code" | "password">("address");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [shown, setShown] = React.useState(false);
  const [code, setCode] = React.useState("");
  const [state, setState] = React.useState<"idle" | "busy" | "wrong" | "done">("idle");
  const [problem, setProblem] = React.useState("");
  const [again, setAgain] = React.useState(0);
  const field = React.useRef<HTMLInputElement>(null);
  const busy = state === "busy";

  // Each step starts in its own field.
  const was = React.useRef(step);
  React.useEffect(() => {
    if (was.current !== step) field.current?.focus();
    was.current = step;
  }, [step]);

  React.useEffect(() => {
    if (!again) return;
    const clock = setTimeout(() => setAgain(again - 1), 1000);
    return () => clearTimeout(clock);
  }, [again]);

  const wrong = (words: string) => {
    setState("wrong");
    setProblem(words);
  };
  const clear = () => {
    setState("idle");
    setProblem("");
  };
  const go = (next: typeof step) => {
    clear();
    setCode("");
    setPassword("");
    setStep(next);
  };
  const fine = () => {
    if (/^\S+@\S+\.\S{2,}$/.test(email.trim())) return true;
    wrong(email.trim() ? "That address looks unfinished. Check the part after @." : "Type your email address first.");
    field.current?.focus();
    return false;
  };
  const words = (error: unknown) => (error instanceof Error && error.message ? error.message : "That did not go through. Try once more.");

  const send = async () => {
    if (busy || !fine()) return;
    setState("busy");
    setProblem("");
    try {
      await onSendCode(email.trim());
      setAgain(30);
      go("code");
    } catch (error) {
      wrong(words(error));
    }
  };
  const check = async (ok: () => Promise<boolean>, not: string) => {
    setState("busy");
    setProblem("");
    try {
      if (!(await ok())) return wrong(not);
      setState("done");
      setTimeout(() => onDone?.(), 700);
    } catch (error) {
      wrong(words(error));
    }
  };

  const ring = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
  const input = cn("h-12 w-full rounded-xl border border-input bg-background px-4 text-base aria-invalid:border-destructive", ring);
  const main = cn("h-12 w-full rounded-full bg-primary font-medium text-primary-foreground hover:bg-primary/90 aria-disabled:opacity-70", ring);
  const quiet = cn("h-11 rounded-full px-4 text-sm font-medium underline underline-offset-4 hover:bg-accent", ring);
  const note = (
    <p id={`${id}note`} role={problem ? "alert" : undefined} className="min-h-5 text-sm leading-5">
      {problem}
    </p>
  );

  return (
    <main className={cn("grid min-h-svh grid-cols-1 bg-background text-foreground lg:grid-cols-2", className)} {...props}>
      <div className="flex flex-col px-6 py-6 md:px-12 md:py-10">
        <div className="text-lg font-semibold tracking-tight">{brand}</div>
        <div key={step} className="mx-auto my-auto w-full max-w-sm py-12 transition-[opacity,translate] duration-350 ease-out motion-reduce:transition-none starting:translate-x-4 starting:opacity-0">
          {step === "address" ? (
            <form
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                void send();
              }}
            >
              <h1 className="text-4xl font-semibold tracking-tighter text-balance">{title}</h1>
              <p className="mt-3 text-pretty text-muted-foreground">{text}</p>
              <label htmlFor={`${id}email`} className="mt-8 mb-2 block text-sm font-medium">
                Email
              </label>
              <input
                ref={field}
                id={`${id}email`}
                type="email"
                name="email"
                autoComplete="username"
                value={email}
                aria-invalid={state === "wrong"}
                aria-describedby={`${id}note`}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (state === "wrong") clear();
                }}
                className={input}
              />
              <div className="mt-2 mb-3">{note}</div>
              <button type="submit" aria-disabled={busy} className={main}>
                {busy ? "Sending" : "Send me a code"}
              </button>
              {onPassword && (
                <div className="mt-2 text-center">
                  <button type="button" onClick={() => fine() && go("password")} className={quiet}>
                    Use my password
                  </button>
                </div>
              )}
              {others && (
                <div className="mt-6">
                  <p className="mb-4 flex items-center gap-4 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">or</p>
                  {others}
                </div>
              )}
            </form>
          ) : (
            <div>
              <button type="button" onClick={() => go("address")} className={cn(quiet, "-ml-4 flex items-center gap-2 no-underline")}>
                <ArrowLeftIcon size={18} />
                Back
              </button>
              <h1 className="mt-4 text-4xl font-semibold tracking-tighter text-balance">{step === "code" ? "Check your mail" : "Your password"}</h1>
              <p className="mt-3 text-pretty text-muted-foreground">
                {step === "code" ? `We sent ${digits} characters to ` : "For "}
                <span className="font-medium break-all text-foreground">{email.trim()}</span>
              </p>
              {step === "code" ? (
                <>
                  <CodeInput
                    ref={field}
                    className="mt-8"
                    length={digits}
                    group={digits % 2 ? 0 : digits / 2}
                    value={code}
                    status={({ idle: "idle", busy: "checking", wrong: "error", done: "success" } as const)[state]}
                    successLabel="You are in"
                    aria-describedby={`${id}note`}
                    onValueChange={(next) => {
                      setCode(next);
                      if (state === "wrong") clear();
                    }}
                    onComplete={(next) => void check(() => onCode(email.trim(), next), "That code did not match. Check the newest message.")}
                  />
                  <div className="mt-4">{note}</div>
                  <button type="button" aria-disabled={!!again || busy || state === "done"} onClick={() => !again && state !== "done" && void send()} className={cn(quiet, "mt-1 -ml-4 tabular-nums aria-disabled:text-muted-foreground aria-disabled:no-underline")}>
                    {again ? `Send another in ${again} s` : "Send another"}
                  </button>
                </>
              ) : (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (busy || state === "done") return;
                    if (!password) return wrong("Type your password first.");
                    void check(() => onPassword!(email.trim(), password), "That password did not match this address.");
                  }}
                >
                  <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
                  <div className="relative mt-8">
                    <input
                      ref={field}
                      type={shown ? "text" : "password"}
                      name="password"
                      autoComplete="current-password"
                      aria-label="Password"
                      value={password}
                      aria-invalid={state === "wrong"}
                      aria-describedby={`${id}note`}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        if (state === "wrong") clear();
                      }}
                      className={cn(input, "pr-13")}
                    />
                    <button type="button" aria-pressed={shown} aria-label="Show password" onClick={() => setShown(!shown)} className={cn("absolute top-0.5 right-0.5 grid size-11 place-items-center rounded-xl text-foreground/75 hover:text-foreground", ring)}>
                      {shown ? <EyeSlashIcon size={20} /> : <EyeIcon size={20} />}
                    </button>
                  </div>
                  <div className="mt-2 mb-3">{note}</div>
                  <button type="submit" aria-disabled={busy} className={main}>
                    {busy ? "Checking" : state === "done" ? "You are in" : "Sign in"}
                  </button>
                  <div className="mt-2 text-center">
                    <button type="button" onClick={() => void send()} className={quiet}>
                      Send me a code instead
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
        {footer && <div className="text-sm text-muted-foreground">{footer}</div>}
      </div>
      {art && <div className="relative m-3 hidden overflow-hidden rounded-3xl bg-muted lg:grid">{art}</div>}
    </main>
  );
}
