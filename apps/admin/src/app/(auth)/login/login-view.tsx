"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CopyIcon, Loader2Icon, ShieldIcon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@hr/api/core";
import type { SessionOutput, TwoFactorChallengeOutput } from "@hr/api/platform";
import { useT } from "@hr/core/i18n";
import { Button, buttonVariants } from "@hr/ui/components/button";
import { FieldError } from "@hr/ui/components/field-error";
import { FormField } from "@hr/ui/components/form-field";
import { Input } from "@hr/ui/components/input";
import { AuthLayout } from "@hr/ui/components/shell/auth-layout";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import { safeNextPath } from "@/lib/routes";

const passwordSchema = z.object({
  email: z.string().trim().min(1, "Email is required").max(255),
  password: z.string().min(1, "Password is required").max(200),
});
type PasswordValues = z.infer<typeof passwordSchema>;

const codeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{3} ?\d{3}$/, "Enter the 6-digit code"),
});
type CodeValues = z.infer<typeof codeSchema>;

const recoverySchema = z.object({
  recoveryCode: z.string().trim().min(8, "Enter a recovery code").max(32),
});
type RecoveryValues = z.infer<typeof recoverySchema>;

/** Where the sign-in is: each step needs the answer of the one before it. */
type Step =
  | { kind: "password" }
  | { kind: "verify"; challenge: string }
  | { kind: "setup"; challenge: string; secret: string; uri: string }
  | { kind: "recovery"; session: SessionOutput; codes: string[] };

/** Digits only: "123 456" and "123456" are the same code. */
const digits = (s: string) => s.replace(/\s/g, "");

async function copy(text: string, ok: string, fail: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(ok);
  } catch {
    toast.error(fail);
  }
}

/**
 * Platform login (PRD 3.8/3.9): email + password, then a mandatory second factor. An account that
 * already has an authenticator enters a code; one that does not enrolls first and receives recovery
 * codes. No company code. No session is stored until the whole sequence is done.
 */
export function LoginView() {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const { login, completeSignIn, state } = useAuth();
  const [step, setStep] = React.useState<Step>({ kind: "password" });
  const [notice, setNotice] = React.useState<string | null>(null);

  const done = React.useCallback(
    () => router.replace(safeNextPath(params.get("next"))),
    [router, params],
  );
  const startOver = React.useCallback((message?: string) => {
    setNotice(message ?? null);
    setStep({ kind: "password" });
  }, []);

  const anonymousNotice = state.status === "anonymous" ? state.notice : undefined;
  const heading =
    step.kind === "verify"
      ? { title: t("admin.2fa.verifyTitle"), description: t("admin.2fa.verifyDescription") }
      : step.kind === "setup"
        ? { title: t("admin.2fa.setupTitle"), description: t("admin.2fa.setupDescription") }
        : step.kind === "recovery"
          ? { title: t("admin.2fa.recoveryTitle"), description: t("admin.2fa.recoveryDescription") }
          : { title: t("admin.loginTitle"), description: t("admin.loginDescription") };

  return (
    <AuthLayout
      brand={
        <span className="inline-flex items-center gap-2">
          <ShieldIcon aria-hidden className="size-5" /> {t("app.adminName")}
        </span>
      }
      title={heading.title}
      description={heading.description}
    >
      {(notice ?? anonymousNotice) ? (
        <p role="status" className="bg-muted text-small mb-4 rounded-md px-3 py-2">
          {notice ?? anonymousNotice}
        </p>
      ) : null}
      {step.kind === "password" ? (
        <PasswordStep
          onChallenge={async (c: TwoFactorChallengeOutput) => {
            setNotice(null);
            if (c.twoFactor === "verify") {
              setStep({ kind: "verify", challenge: c.challengeToken });
              return;
            }
            try {
              const s = await api.auth.setupTwoFactor(c.challengeToken);
              setStep({
                kind: "setup",
                challenge: c.challengeToken,
                secret: s.secret,
                uri: s.otpauthUri,
              });
            } catch (err) {
              startOver(errorMessage(err, t("admin.2fa.setupFailed")));
            }
          }}
          onSignedIn={done}
          login={login}
        />
      ) : step.kind === "verify" ? (
        <VerifyStep
          challenge={step.challenge}
          onSession={async (s) => {
            await completeSignIn(s);
            done();
          }}
          onStartOver={startOver}
        />
      ) : step.kind === "setup" ? (
        <SetupStep
          step={step}
          onEnabled={(session, codes) => setStep({ kind: "recovery", session, codes })}
          onStartOver={startOver}
        />
      ) : (
        <RecoveryStep
          codes={step.codes}
          onContinue={async () => {
            await completeSignIn(step.session);
            done();
          }}
        />
      )}
    </AuthLayout>
  );
}

function PasswordStep({
  login,
  onChallenge,
  onSignedIn,
}: {
  login: (input: PasswordValues) => Promise<TwoFactorChallengeOutput | null>;
  onChallenge: (c: TwoFactorChallengeOutput) => Promise<void>;
  onSignedIn: () => void;
}) {
  const t = useT();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: PasswordValues) {
    setServerError(null);
    try {
      const challenge = await login(values);
      if (challenge) await onChallenge(challenge);
      else onSignedIn();
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) setServerError(t("auth.tooManyAttempts"));
      else if (err instanceof ApiError)
        setServerError(
          applyApiErrors(err, setError, {
            fields: ["email", "password"],
            fallback: t("auth.loginFailed"),
          }),
        );
      else setServerError(err instanceof Error ? err.message : t("auth.loginFailed"));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <FormField id="email" label={t("auth.email")} error={errors.email?.message} required>
        <Input type="email" autoComplete="username" autoFocus {...register("email")} />
      </FormField>
      <FormField id="password" label={t("auth.password")} error={errors.password?.message} required>
        <Input type="password" autoComplete="current-password" {...register("password")} />
      </FormField>
      <FieldError role="alert">{serverError}</FieldError>
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
        {t("auth.signIn")}
      </Button>
    </form>
  );
}

/** Second step of an enrolled account: an authenticator code, or one recovery code. */
function VerifyStep({
  challenge,
  onSession,
  onStartOver,
}: {
  challenge: string;
  onSession: (s: SessionOutput) => Promise<void>;
  onStartOver: (message?: string) => void;
}) {
  const t = useT();
  const [useRecovery, setUseRecovery] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const code = useForm<CodeValues>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: "" },
  });
  const recovery = useForm<RecoveryValues>({
    resolver: zodResolver(recoverySchema),
    defaultValues: { recoveryCode: "" },
  });

  async function submit(input: { code?: string; recoveryCode?: string }) {
    setServerError(null);
    try {
      await onSession(await api.auth.verifyTwoFactor({ challengeToken: challenge, ...input }));
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) setServerError(t("auth.tooManyAttempts"));
      else setServerError(errorMessage(err, t("admin.2fa.failed")));
    }
  }

  const busy = code.formState.isSubmitting || recovery.formState.isSubmitting;
  return (
    <div className="flex flex-col gap-4">
      {useRecovery ? (
        <form
          onSubmit={recovery.handleSubmit((v) => submit({ recoveryCode: v.recoveryCode }))}
          noValidate
          className="flex flex-col gap-4"
        >
          <FormField
            id="recoveryCode"
            label={t("admin.2fa.recoveryCode")}
            error={recovery.formState.errors.recoveryCode?.message}
            required
          >
            <Input autoComplete="off" autoFocus {...recovery.register("recoveryCode")} />
          </FormField>
          <FieldError role="alert">{serverError}</FieldError>
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
            {t("admin.2fa.verify")}
          </Button>
        </form>
      ) : (
        <form
          onSubmit={code.handleSubmit((v) => submit({ code: digits(v.code) }))}
          noValidate
          className="flex flex-col gap-4"
        >
          <FormField
            id="code"
            label={t("admin.2fa.code")}
            error={code.formState.errors.code?.message}
            required
          >
            <Input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              autoFocus
              {...code.register("code")}
            />
          </FormField>
          <FieldError role="alert">{serverError}</FieldError>
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
            {t("admin.2fa.verify")}
          </Button>
        </form>
      )}
      <Button
        type="button"
        variant="ghost"
        onClick={() => {
          setServerError(null);
          setUseRecovery((v) => !v);
        }}
      >
        {useRecovery ? t("admin.2fa.useCode") : t("admin.2fa.useRecovery")}
      </Button>
      <Button type="button" variant="ghost" onClick={() => onStartOver()}>
        {t("admin.2fa.startOver")}
      </Button>
    </div>
  );
}

/** First sign-in of an account without a second factor: show the key, confirm with the first code. */
function SetupStep({
  step,
  onEnabled,
  onStartOver,
}: {
  step: { challenge: string; secret: string; uri: string };
  onEnabled: (session: SessionOutput, codes: string[]) => void;
  onStartOver: (message?: string) => void;
}) {
  const t = useT();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CodeValues>({ resolver: zodResolver(codeSchema), defaultValues: { code: "" } });
  // Groups of four are easier to type from a phone screen.
  const spaced = step.secret.replace(/(.{4})/g, "$1 ").trim();

  async function onSubmit(v: CodeValues) {
    setServerError(null);
    try {
      const out = await api.auth.enableTwoFactor(step.challenge, digits(v.code));
      const { recoveryCodes, ...session } = out;
      onEnabled(session, recoveryCodes);
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) setServerError(t("auth.tooManyAttempts"));
      else setServerError(errorMessage(err, t("admin.2fa.failed")));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <span className="text-small font-medium">{t("admin.2fa.secretLabel")}</span>
        <code className="bg-muted rounded-md px-3 py-2 text-center font-mono text-sm tracking-wider break-all select-all">
          {spaced}
        </code>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void copy(step.secret, t("admin.2fa.copied"), t("admin.2fa.copyFailed"))}
          >
            <CopyIcon aria-hidden /> {t("admin.2fa.copyKey")}
          </Button>
          <a href={step.uri} className={buttonVariants({ variant: "outline", size: "sm" })}>
            {t("admin.2fa.openApp")}
          </a>
        </div>
      </div>
      <FormField id="code" label={t("admin.2fa.code")} error={errors.code?.message} required>
        <Input
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
          {...register("code")}
        />
      </FormField>
      <FieldError role="alert">{serverError}</FieldError>
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
        {t("admin.2fa.enable")}
      </Button>
      <Button type="button" variant="ghost" onClick={() => onStartOver()}>
        {t("admin.2fa.startOver")}
      </Button>
    </form>
  );
}

/** Recovery codes are shown once; the session starts only after they are acknowledged. */
function RecoveryStep({ codes, onContinue }: { codes: string[]; onContinue: () => Promise<void> }) {
  const t = useT();
  const [busy, setBusy] = React.useState(false);
  return (
    <div className="flex flex-col gap-4">
      <ul
        aria-label={t("admin.2fa.recoveryTitle")}
        className="bg-muted grid grid-cols-2 gap-2 rounded-md p-3 font-mono text-sm select-all"
      >
        {codes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <Button
        type="button"
        variant="outline"
        onClick={() =>
          void copy(codes.join("\n"), t("admin.2fa.copied"), t("admin.2fa.copyFailed"))
        }
      >
        <CopyIcon aria-hidden /> {t("admin.2fa.copyCodes")}
      </Button>
      <Button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await onContinue();
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
        {t("admin.2fa.recoverySaved")}
      </Button>
    </div>
  );
}
