"use client";

import Image from "next/image";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import { useLocale, useTranslations } from "next-intl";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Loader2,
  Trash2,
} from "lucide-react";

import { Link } from "@/i18n/navigation";
import { track } from "@/lib/analytics/track";
import type { CommandeDefaults } from "@/lib/commande-defaults";
import { ImageNormalizeError, normalizeImage } from "@/lib/images/normalize-image";
import { supabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type CommandeFormProps = {
  defaultPrompt?: string;
  sourceAiImageId?: string;
  defaultName?: string;
  defaultEmail?: string;
  defaultPhone?: string;
  defaultLocation?: string;
  /** Asks for the signed-in customer's details instead of taking them as props. */
  prefillFromAccount?: boolean;
  dark?: boolean;
  referencePieceSlug?: string;
  referencePieceTitle?: string;
};

const STEPS = ["idea", "details", "contact"] as const;
const PROJECT_TYPES = ["wall", "sculpture", "lighting", "object", "unsure"] as const;

const EMAIL_PATTERN = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/;
const EASE = [0.22, 1, 0.36, 1] as const;
const AI_IMAGE_KEY = "generatedImage";

// Room for an AI concept in the same request: the host caps bodies at 4.5 MB.
const UPLOAD_OPTIONS = { maxSide: 1600, maxOutputBytes: 1.5 * 1024 * 1024 };

/** Codes returned by POST /api/commandes, translated under `errors`. */
const SERVER_ERRORS = [
  "missingFields",
  "invalidEmail",
  "tooLong",
  "badFile",
  "formExpired",
  "rateLimited",
  "uploadFailed",
] as const;

const IMAGE_ERRORS = {
  badType: "imageType",
  tooLarge: "imageTooLarge",
  unreadable: "imageUnreadable",
} as const;

type ProjectType = (typeof PROJECT_TYPES)[number];
type TextField =
  | "name"
  | "email"
  | "phone"
  | "dimensions"
  | "budget"
  | "deadline"
  | "location"
  | "message";
type FieldErrors = Partial<Record<TextField, string>>;

// The AI concept is handed over by the generator page through sessionStorage.
// Read as an external store so the server and first client render agree.
const subscribeToNothing = () => () => {};
function readStoredConcept() {
  try {
    return window.sessionStorage.getItem(AI_IMAGE_KEY);
  } catch {
    return null;
  }
}
function clearStoredConcept() {
  try {
    window.sessionStorage.removeItem(AI_IMAGE_KEY);
  } catch {
    // storage unavailable: nothing to clear
  }
}

export default function CommandeForm({
  defaultPrompt = "",
  sourceAiImageId = "",
  defaultName = "",
  defaultEmail = "",
  defaultPhone = "",
  defaultLocation = "",
  prefillFromAccount = false,
  dark = false,
  referencePieceSlug = "",
  referencePieceTitle = "",
}: CommandeFormProps) {
  const t = useTranslations("CommandeForm");
  const locale = useLocale();
  const baseId = useId();

  const rootRef = useRef<HTMLDivElement>(null);
  // Anti-spam token, asked for as soon as the form is shown (see lib/anti-spam).
  const tokenRef = useRef("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const justChangedStep = useRef(false);
  const shouldFocusHeading = useRef(false);

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [projectType, setProjectType] = useState<ProjectType | null>(null);
  const [values, setValues] = useState<Record<TextField, string>>({
    name: defaultName,
    email: defaultEmail,
    phone: defaultPhone,
    dimensions: "",
    budget: "",
    deadline: "",
    location: defaultLocation,
    message: "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [imageError, setImageError] = useState("");
  const [processingImage, setProcessingImage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const storedConcept = useSyncExternalStore(
    subscribeToNothing,
    readStoredConcept,
    () => null,
  );
  const [conceptRemoved, setConceptRemoved] = useState(false);
  const generatedImage = conceptRemoved ? null : storedConcept;

  const isLastStep = step === STEPS.length - 1;
  const reference = referencePieceTitle || referencePieceSlug;

  async function loadFormToken() {
    try {
      const response = await fetch("/api/commandes/token", { cache: "no-store" });
      const result = await response.json();
      tokenRef.current = typeof result.token === "string" ? result.token : "";
    } catch {
      tokenRef.current = "";
    }
  }

  useEffect(() => {
    void loadFormToken();
  }, []);

  useEffect(() => {
    if (!prefillFromAccount) return;
    let cancelled = false;

    async function prefill() {
      // Read from the browser: visitors without a session send no request.
      const { data } = await supabase.auth.getSession();
      if (!data.session || cancelled) return;

      const response = await fetch("/api/user/commande-defaults", {
        cache: "no-store",
      });
      if (!response.ok) return;

      const defaults = (await response.json()) as CommandeDefaults;
      if (cancelled) return;

      // Never overwrite what the customer has already typed.
      setValues((current) => ({
        ...current,
        name: current.name || defaults.defaultName,
        email: current.email || defaults.defaultEmail,
        phone: current.phone || defaults.defaultPhone,
        location: current.location || defaults.defaultLocation,
      }));
    }

    prefill().catch(() => {
      // The form still works, just without the details filled in.
    });

    return () => {
      cancelled = true;
    };
  }, [prefillFromAccount]);

  useEffect(() => {
    if (!image) return;
    return () => URL.revokeObjectURL(image.url);
  }, [image]);

  // Runs once the new panel is mounted (never on first load).
  function handlePanelEntered() {
    if (!shouldFocusHeading.current) return;
    shouldFocusHeading.current = false;
    headingRef.current?.focus({ preventScroll: true });
  }

  function bringIntoView() {
    const root = rootRef.current;
    if (root && root.getBoundingClientRect().top < 0) {
      root.scrollIntoView({ block: "start" });
    }
  }

  function goTo(nextStep: number) {
    justChangedStep.current = true;
    window.setTimeout(() => {
      justChangedStep.current = false;
    }, 500);
    shouldFocusHeading.current = true;
    setDirection(nextStep > step ? 1 : -1);
    setFormError("");
    setStep(nextStep);
    bringIntoView();
  }

  function setValue(field: TextField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
  }

  function validateStep(): FieldErrors {
    const next: FieldErrors = {};

    if (STEPS[step] === "idea" && !values.message.trim()) {
      next.message = t("errors.messageRequired");
    }
    if (STEPS[step] === "contact") {
      if (!values.name.trim()) next.name = t("errors.nameRequired");
      if (!EMAIL_PATTERN.test(values.email.trim())) {
        next.email = t("errors.invalidEmail");
      }
    }

    return next;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // A double click on "Continue" must not submit the step it lands on.
    if (loading || processingImage || justChangedStep.current) {
      return;
    }

    const stepErrors = validateStep();
    setErrors(stepErrors);
    const firstInvalid = Object.keys(stepErrors)[0];
    if (firstInvalid) {
      document.getElementById(`${baseId}-${firstInvalid}`)?.focus();
      return;
    }

    if (!isLastStep) {
      goTo(step + 1);
      return;
    }

    await send();
  }

  async function send() {
    setLoading(true);
    setFormError("");

    const formData = new FormData();
    for (const [field, value] of Object.entries(values)) {
      formData.set(field, value);
    }
    formData.set("locale", locale);
    formData.set("website_url", honeypotRef.current?.value ?? "");
    if (projectType) formData.set("projectType", t(`projectTypes.${projectType}`));
    if (image) formData.set("image", image.file);
    if (generatedImage) {
      formData.set("generatedImage", generatedImage);
      if (sourceAiImageId) formData.set("sourceAiImageId", sourceAiImageId);
    }
    if (defaultPrompt) formData.set("prompt", defaultPrompt);
    if (referencePieceSlug) {
      formData.set(
        "reference_piece",
        referencePieceTitle
          ? `${referencePieceTitle} (${referencePieceSlug})`
          : referencePieceSlug,
      );
    }

    try {
      if (!tokenRef.current) {
        await loadFormToken();
        // A token used right away would look like a bot.
        await new Promise((resolve) => window.setTimeout(resolve, 3500));
      }
      formData.set("form_token", tokenRef.current);

      const response = await fetch("/api/commandes", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const result = await response.json().catch(() => null);
        const code = SERVER_ERRORS.find((known) => known === result?.code);

        if (code === "formExpired") void loadFormToken();

        if (code) setFormError(t(`errors.${code}`));
        // The host rejects oversized bodies itself, with a non-JSON 413.
        else if (response.status === 413) setFormError(t("errors.imageTooLarge"));
        else setFormError(t(result ? "errors.generic" : "errors.invalidResponse"));
        return;
      }

      track("commande_submitted", {
        with_image: Boolean(image),
        with_ai_image: Boolean(generatedImage),
      });

      clearStoredConcept();
      setConceptRemoved(true);
      setImage(null);
      setSuccess(true);
      bringIntoView();
    } catch {
      setFormError(t("errors.network"));
    } finally {
      setLoading(false);
    }
  }

  function startAgain() {
    setValues((current) => ({
      ...current,
      dimensions: "",
      budget: "",
      deadline: "",
      message: "",
    }));
    setProjectType(null);
    setStep(0);
    setSuccess(false);
  }

  async function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    // Reset so picking the same file again still fires a change event.
    input.value = "";
    if (!file) return;

    setImageError("");
    setProcessingImage(true);
    try {
      const normalized = await normalizeImage(file, UPLOAD_OPTIONS);
      setImage({ file: normalized, url: URL.createObjectURL(normalized) });
    } catch (error) {
      const key = error instanceof ImageNormalizeError ? error.key : "unreadable";
      setImageError(t(`errors.${IMAGE_ERRORS[key]}`));
    } finally {
      setProcessingImage(false);
    }
  }

  const tone = dark
    ? {
        card: "border-white/10 bg-white/[0.03]",
        title: "text-white",
        muted: "text-white/60",
        label: "text-white/75",
        input:
          "border-white/20 text-white placeholder:text-white/35 focus:border-[#e0a877]",
        chip: "border-white/15 text-white/75 hover:border-white/40",
        track: "bg-white/10",
        soft: "border-white/15 hover:border-white/40",
        error: "text-red-300",
        ring: "focus-visible:ring-[#e0a877]",
      }
    : {
        card: "border-[#e4d6c8] bg-white/70",
        title: "text-[#181512]",
        muted: "text-[#6b5f55]",
        label: "text-[#4d4239]",
        input:
          "border-[#cdbba9] text-[#181512] placeholder:text-[#9a8a7d] focus:border-brand-gold",
        chip: "border-[#d9c7b4] text-[#4d4239] hover:border-brand-gold",
        track: "bg-[#e4d6c8]",
        soft: "border-[#cdbba9] hover:border-brand-gold",
        error: "text-red-700",
        ring: "focus-visible:ring-brand-gold",
      };

  // A render helper rather than a component, so inputs keep focus on re-render.
  function renderField(
    field: TextField,
    options: {
      type?: string;
      autoComplete?: string;
      required?: boolean;
      multiline?: boolean;
      maxLength?: number;
    } = {},
  ): ReactNode {
    const id = `${baseId}-${field}`;
    const error = errors[field];
    const shared = {
      id,
      name: field,
      value: values[field],
      placeholder: t(`placeholders.${field}`),
      autoComplete: options.autoComplete ?? "off",
      maxLength: options.maxLength ?? 300,
      "aria-required": options.required,
      "aria-invalid": Boolean(error),
      "aria-describedby": error ? `${id}-error` : undefined,
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setValue(field, event.target.value),
      className: cn(
        "w-full rounded-none border-0 border-b bg-transparent px-0 py-3 text-base outline-none transition-colors duration-300",
        tone.input,
        error && (dark ? "border-red-300" : "border-red-600"),
      ),
    };

    return (
      <div>
        <label htmlFor={id} className={cn("block text-sm font-medium", tone.label)}>
          {t(`fields.${field}`)}
        </label>
        {options.multiline ? (
          <textarea
            {...shared}
            rows={4}
            className={cn(shared.className, "min-h-28 resize-y leading-7")}
          />
        ) : (
          <input {...shared} type={options.type ?? "text"} />
        )}
        {error ? (
          <p id={`${id}-error`} className={cn("mt-2 text-sm", tone.error)}>
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  const ghostButton = cn(
    "inline-flex items-center gap-2 rounded-full text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 disabled:opacity-50",
    tone.muted,
    tone.ring,
  );

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={rootRef}
        className={cn(
          "scroll-mt-28 overflow-hidden rounded-[2rem] border p-6 md:p-10",
          tone.card,
        )}
      >
        {success ? (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE }}
            className="flex min-h-96 flex-col items-center justify-center text-center"
          >
            <svg viewBox="0 0 64 64" className="h-20 w-20" fill="none" aria-hidden="true">
              <motion.circle
                cx="32"
                cy="32"
                r="30"
                stroke="var(--brand-gold-soft)"
                strokeWidth="1.5"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.9, ease: "easeInOut" }}
              />
              <motion.path
                d="M21 33l8 8 15-17"
                stroke="var(--brand-gold-soft)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.45, delay: 0.75, ease: "easeOut" }}
              />
            </svg>
            <h3 className={cn("mt-8 text-3xl font-semibold tracking-[-0.03em]", tone.title)}>
              {t("success.title")}
            </h3>
            <p className={cn("mt-4 max-w-sm text-base leading-7", tone.muted)}>
              {t("success.description")}
            </p>
            <button
              type="button"
              onClick={startAgain}
              className={cn(ghostButton, "mt-8 border px-5 py-2.5", tone.soft)}
            >
              {t("actions.another")}
            </button>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            {/* Honeypot, hidden from people and assistive technology */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <input
                ref={honeypotRef}
                type="text"
                name="website_url"
                tabIndex={-1}
                autoComplete="off"
              />
            </div>

            <div className="flex items-center gap-2" aria-hidden="true">
              {STEPS.map((key, index) => (
                <div
                  key={key}
                  className={cn("h-0.5 flex-1 overflow-hidden rounded-full", tone.track)}
                >
                  <motion.div
                    className="h-full origin-left bg-brand-gold-soft"
                    initial={false}
                    animate={{ scaleX: index <= step ? 1 : 0 }}
                    transition={{ duration: 0.6, ease: EASE }}
                  />
                </div>
              ))}
            </div>
            <p className={cn("mt-4 text-sm", tone.muted)}>
              {t("progress", { current: step + 1, total: STEPS.length })}
            </p>

            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div
                key={STEPS[step]}
                custom={direction}
                variants={{
                  enter: (dir: number) => ({ opacity: 0, x: dir * 36 }),
                  center: { opacity: 1, x: 0 },
                  exit: (dir: number) => ({ opacity: 0, x: dir * -36 }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.35, ease: EASE }}
                onAnimationStart={(definition) => {
                  if (definition === "center") handlePanelEntered();
                }}
                className="mt-6"
              >
                <h3
                  ref={headingRef}
                  tabIndex={-1}
                  className={cn(
                    "text-2xl font-semibold tracking-[-0.03em] outline-none md:text-3xl",
                    tone.title,
                  )}
                >
                  {t(`steps.${STEPS[step]}.title`)}
                </h3>
                <p className={cn("mt-2 text-base leading-7", tone.muted)}>
                  {t(`steps.${STEPS[step]}.hint`)}
                </p>

                {STEPS[step] === "idea" ? (
                  <div className="mt-8 space-y-8">
                    {reference ? (
                      <p className={cn("text-sm", tone.muted)}>
                        {t("reference")}{" "}
                        <span className={cn("font-medium", tone.title)}>{reference}</span>
                      </p>
                    ) : null}

                    {generatedImage ? (
                      <div className="flex items-start gap-4">
                        <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl">
                          <Image
                            src={generatedImage}
                            alt={t("generatedConcept.imageAlt")}
                            fill
                            unoptimized
                            sizes="96px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className={cn("text-sm font-medium", tone.title)}>
                            {t("generatedConcept.badge")}
                          </p>
                          {defaultPrompt ? (
                            <p className={cn("mt-1 line-clamp-3 text-sm leading-6", tone.muted)}>
                              {defaultPrompt}
                            </p>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => {
                              clearStoredConcept();
                              setConceptRemoved(true);
                            }}
                            className={cn(ghostButton, "mt-2 underline underline-offset-4")}
                          >
                            {t("generatedConcept.remove")}
                          </button>
                        </div>
                      </div>
                    ) : null}

                    <fieldset>
                      <legend className={cn("text-sm font-medium", tone.label)}>
                        {t("fields.projectType")}{" "}
                        <span className={cn("font-normal", tone.muted)}>
                          ({t("optional")})
                        </span>
                      </legend>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {PROJECT_TYPES.map((type) => (
                          <label key={type} className="cursor-pointer">
                            <input
                              type="radio"
                              name="projectType"
                              value={type}
                              checked={projectType === type}
                              onChange={() => setProjectType(type)}
                              className="peer sr-only"
                            />
                            <span
                              className={cn(
                                "block rounded-full border px-4 py-2.5 text-sm transition duration-300 peer-checked:border-brand-gold peer-checked:bg-brand-gold peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-brand-gold-soft peer-focus-visible:ring-offset-2",
                                tone.chip,
                              )}
                            >
                              {t(`projectTypes.${type}`)}
                            </span>
                          </label>
                        ))}
                      </div>
                    </fieldset>

                    {renderField("message", {
                      required: true,
                      multiline: true,
                      maxLength: 5000,
                    })}

                    <div>
                      <p id={`${baseId}-image-label`} className={cn("text-sm font-medium", tone.label)}>
                        {t("fields.referenceImage")}{" "}
                        <span className={cn("font-normal", tone.muted)}>
                          ({t("optional")})
                        </span>
                      </p>
                      <input
                        ref={fileInputRef}
                        type="file"
                        hidden
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleImageChange}
                      />
                      {image ? (
                        <div className="mt-3 flex items-center gap-4">
                          <div className="relative h-20 w-20 overflow-hidden rounded-xl">
                            <Image
                              src={image.url}
                              alt={t("fields.imagePreviewAlt")}
                              fill
                              unoptimized
                              sizes="80px"
                              className="object-cover"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => setImage(null)}
                            className={cn(ghostButton, "border px-4 py-2", tone.soft)}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                            {t("actions.remove")}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={processingImage}
                          aria-describedby={`${baseId}-image-hint`}
                          className={cn(
                            ghostButton,
                            "mt-3 w-full justify-center border border-dashed px-5 py-4",
                            tone.soft,
                          )}
                        >
                          {processingImage ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <ImagePlus className="h-4 w-4" aria-hidden="true" />
                          )}
                          {processingImage ? t("fields.imageProcessing") : t("actions.addImage")}
                        </button>
                      )}
                      <p id={`${baseId}-image-hint`} className={cn("mt-2 text-sm", tone.muted)}>
                        {t("fields.imageHint")}
                      </p>
                      {imageError ? (
                        <p role="alert" className={cn("mt-2 text-sm", tone.error)}>
                          {imageError}
                        </p>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {STEPS[step] === "details" ? (
                  <div className="mt-8 grid gap-8 sm:grid-cols-2">
                    {renderField("dimensions")}
                    {renderField("budget")}
                    {renderField("deadline")}
                    {renderField("location")}
                  </div>
                ) : null}

                {STEPS[step] === "contact" ? (
                  <div className="mt-8 space-y-8">
                    {renderField("name", {
                      required: true,
                      autoComplete: "name",
                      maxLength: 120,
                    })}
                    <div className="grid gap-8 sm:grid-cols-2">
                      {renderField("email", {
                        required: true,
                        type: "email",
                        autoComplete: "email",
                        maxLength: 254,
                      })}
                      {renderField("phone", { type: "tel", autoComplete: "tel" })}
                    </div>
                    <p className={cn("text-sm leading-6", tone.muted)}>
                      {t.rich("privacy", {
                        link: (chunks) => (
                          <Link
                            href="/politique-de-confidentialite"
                            target="_blank"
                            className="underline underline-offset-4"
                          >
                            {chunks}
                          </Link>
                        ),
                      })}
                    </p>
                  </div>
                ) : null}
              </motion.div>
            </AnimatePresence>

            {formError ? (
              <p
                role="alert"
                className={cn("mt-8 flex items-start gap-2 text-sm leading-6", tone.error)}
              >
                <AlertCircle className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                {formError}
              </p>
            ) : null}

            <div className="mt-10 flex items-center justify-between gap-4">
              {step > 0 ? (
                <button
                  type="button"
                  onClick={() => goTo(step - 1)}
                  disabled={loading}
                  className={cn(ghostButton, "py-3 pr-3")}
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  {t("actions.back")}
                </button>
              ) : (
                <span />
              )}

              <button
                type="submit"
                disabled={loading || processingImage}
                className={cn(
                  "btn-gold-shimmer group inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60",
                  tone.ring,
                )}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : null}
                {loading
                  ? t("actions.sending")
                  : t(isLastStep ? "actions.submit" : "actions.next")}
                {!loading && !isLastStep ? (
                  <ArrowRight
                    className="h-4 w-4 transition duration-300 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            </div>
          </form>
        )}
      </div>
    </MotionConfig>
  );
}
