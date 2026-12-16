"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2Icon, CopyIcon, MailIcon, RotateCcwIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { useI18n } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { FieldError } from "@hr/ui/components/field-error";
import { Input } from "@hr/ui/components/input";
import { Label } from "@hr/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { Textarea } from "@hr/ui/components/textarea";
import { type LandingLocaleCopy, landingCopy } from "@/lib/landing-copy";
import { PILOT_PLAN_EVENT, type PilotPlanChoice, isPilotPlanChoice } from "@/lib/pilot-plan";
import { plans } from "@/lib/pricing";
import { siteConfig } from "@/lib/site-config";

const PLAN_CHOICES = [
  "unsure",
  ...plans.map((p) => p.id),
] as const satisfies readonly PilotPlanChoice[];

function buildPilotSchema(errors: LandingLocaleCopy["pilot"]["errors"]) {
  return z.object({
    name: z.string().trim().min(2, errors.name),
    company: z.string().trim().min(2, errors.company),
    email: z.string().trim().email(errors.email),
    whatsapp: z.string().trim().optional(),
    teamSize: z.string().min(1),
    branches: z.string().min(1),
    plan: z.enum(PLAN_CHOICES),
    notes: z.string().trim().optional(),
  });
}

type PilotFormValues = z.infer<ReturnType<typeof buildPilotSchema>>;

export function PilotRequestForm() {
  const { locale } = useI18n();
  const copy = landingCopy[locale];
  const [submittedValues, setSubmittedValues] = React.useState<PilotFormValues | null>(null);

  const schema = React.useMemo(() => buildPilotSchema(copy.pilot.errors), [copy.pilot.errors]);

  const form = useForm<PilotFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      company: "",
      email: "",
      whatsapp: "",
      teamSize: copy.pilot.teamSizeOptions[1] ?? "26–100 employees",
      branches: copy.pilot.branchOptions[1] ?? "3–5 branches",
      plan: "unsure",
      notes: "",
    },
  });
  const { setValue } = form;

  // Pricing buttons preselect a plan; a `?plan=growth` deep link does the same on load.
  React.useEffect(() => {
    const selectPlan = (plan: unknown) => {
      if (!isPilotPlanChoice(plan)) return;
      setSubmittedValues(null);
      setValue("plan", plan);
    };
    selectPlan(new URLSearchParams(window.location.search).get("plan"));
    const onPlan = (event: Event) => selectPlan((event as CustomEvent<unknown>).detail);
    window.addEventListener(PILOT_PLAN_EVENT, onPlan);
    return () => window.removeEventListener(PILOT_PLAN_EVENT, onPlan);
  }, [setValue]);

  function buildSummaryText(values: PilotFormValues): string {
    return [
      `siHR 14-Day Guided Pilot Request (${locale.toUpperCase()})`,
      `Name: ${values.name}`,
      `Company: ${values.company}`,
      `Work Email: ${values.email}`,
      `WhatsApp: ${values.whatsapp || "-"}`,
      `Team Size: ${values.teamSize}`,
      `Work Locations / Branches: ${values.branches}`,
      `Plan of interest: ${copy.pilot.planOptions[values.plan]}`,
      `Notes: ${values.notes || "-"}`,
    ].join("\n");
  }

  function handleSubmit(values: PilotFormValues) {
    setSubmittedValues(values);
    toast.success(copy.pilot.successTitle);
  }

  async function handleCopySummary() {
    if (!submittedValues) return;
    try {
      await navigator.clipboard.writeText(buildSummaryText(submittedValues));
      toast.success(copy.pilot.copiedToast);
    } catch {
      toast.error(copy.pilot.clipboardError);
    }
  }

  if (submittedValues) {
    const summaryText = buildSummaryText(submittedValues);
    const subject = encodeURIComponent(
      `[siHR Guided Pilot] ${submittedValues.company} (${submittedValues.teamSize}, ${submittedValues.plan})`,
    );
    const body = encodeURIComponent(summaryText);
    const mailtoHref = `mailto:${siteConfig.contactEmail}?subject=${subject}&body=${body}`;

    return (
      <Card className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-none">
        <CardHeader className="px-0 pt-0">
          <div className="bg-success/15 text-success mb-2 inline-flex size-10 items-center justify-center rounded-xl">
            <CheckCircle2Icon aria-hidden className="size-5" />
          </div>
          <CardTitle className="text-h3 font-semibold">{copy.pilot.successTitle}</CardTitle>
          <CardDescription className="text-sm leading-relaxed">
            {copy.pilot.successBody}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 px-0 pb-0">
          <pre className="border-border bg-muted/60 text-foreground overflow-x-auto rounded-xl border p-3.5 font-mono text-xs leading-relaxed whitespace-pre-wrap">
            {summaryText}
          </pre>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <a
              href={mailtoHref}
              className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors"
            >
              <MailIcon aria-hidden className="size-4" />
              <span>{copy.pilot.openEmailCta}</span>
            </a>
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleCopySummary()}
              className="gap-2"
            >
              <CopyIcon aria-hidden className="size-4" />
              <span>{copy.pilot.copySummaryCta}</span>
            </Button>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setSubmittedValues(null)}
            className="text-muted-foreground gap-1.5 px-0"
          >
            <RotateCcwIcon aria-hidden className="size-3.5" />
            <span>{copy.pilot.editBrief}</span>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-none">
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pilot-name">{copy.pilot.fields.name}</Label>
            <Input
              id="pilot-name"
              placeholder={copy.pilot.fields.namePlaceholder}
              aria-invalid={Boolean(form.formState.errors.name)}
              {...form.register("name")}
            />
            <FieldError>{form.formState.errors.name?.message}</FieldError>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pilot-company">{copy.pilot.fields.company}</Label>
            <Input
              id="pilot-company"
              placeholder={copy.pilot.fields.companyPlaceholder}
              aria-invalid={Boolean(form.formState.errors.company)}
              {...form.register("company")}
            />
            <FieldError>{form.formState.errors.company?.message}</FieldError>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pilot-email">{copy.pilot.fields.email}</Label>
            <Input
              id="pilot-email"
              type="email"
              placeholder={copy.pilot.fields.emailPlaceholder}
              aria-invalid={Boolean(form.formState.errors.email)}
              {...form.register("email")}
            />
            <FieldError>{form.formState.errors.email?.message}</FieldError>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pilot-whatsapp">{copy.pilot.fields.whatsapp}</Label>
            <Input
              id="pilot-whatsapp"
              type="tel"
              placeholder={copy.pilot.fields.whatsappPlaceholder}
              {...form.register("whatsapp")}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pilot-team-size">{copy.pilot.fields.teamSize}</Label>
            <NativeSelect id="pilot-team-size" className="w-full" {...form.register("teamSize")}>
              {copy.pilot.teamSizeOptions.map((opt) => (
                <NativeSelectOption key={opt} value={opt}>
                  {opt}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pilot-branches">{copy.pilot.fields.branches}</Label>
            <NativeSelect id="pilot-branches" className="w-full" {...form.register("branches")}>
              {copy.pilot.branchOptions.map((opt) => (
                <NativeSelectOption key={opt} value={opt}>
                  {opt}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pilot-plan">{copy.pilot.fields.plan}</Label>
          <NativeSelect id="pilot-plan" className="w-full" {...form.register("plan")}>
            {PLAN_CHOICES.map((id) => (
              <NativeSelectOption key={id} value={id}>
                {copy.pilot.planOptions[id]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pilot-notes">{copy.pilot.fields.notes}</Label>
          <Textarea
            id="pilot-notes"
            rows={2}
            placeholder={copy.pilot.fields.notesPlaceholder}
            {...form.register("notes")}
          />
        </div>

        <Button type="submit" className="w-full">
          {copy.pilot.submit}
        </Button>

        <p className="text-muted-foreground text-xs leading-relaxed">
          {copy.pilot.consent}{" "}
          <Link
            href="/privacy-policy"
            className="text-primary font-medium underline underline-offset-4"
          >
            {copy.pilot.privacyLinkLabel}
          </Link>
          .
        </p>
      </form>
    </Card>
  );
}
