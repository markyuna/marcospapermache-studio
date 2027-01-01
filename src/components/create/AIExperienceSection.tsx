"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  Suspense,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  Check,
  CreditCard,
  Lamp,
  Loader2,
  Palette,
  RefreshCcw,
  Sparkles,
  Wand2,
} from "lucide-react";
import { useTranslations } from "next-intl";

import PromptPrefill from "@/components/create/PromptPrefill";
import {
  PANEL_COLOR,
  PANEL_DIRECTION,
  PANEL_FRAME_COLOR,
  PANEL_FRAME_MATERIAL,
  PANEL_LIGHT_DIFFUSION,
  PANEL_LIGHT_TYPE,
  PANEL_OBJECT_SIZE,
  PANEL_TEXTURE,
  PANEL_TYPE,
  type GeneratorPrefill,
} from "@/data/quiz/generator-params";
import { useRouter } from "@/i18n/navigation";
import {
  buildGenerationPrompt,
  type ColorId as ColorOption,
  type CreationType,
  type FrameColorId as FrameColor,
  type FrameMaterialId as FrameMaterial,
  type LightDiffusionId as LightDiffusion,
  type LightIntensityId as LightingIntensity,
  type LightTemperatureId as LightingTemperature,
  type LightTypeId as LightType,
  type ObjectFinishId as ObjectFinish,
  type ObjectSizeId,
  type ObjectUsageId as ObjectUsage,
  type StyleId as StylePresetId,
  type TextureId as Texture,
  type WallSizeId,
} from "@/lib/generator-prompt";
import { supabase } from "@/lib/supabase/client";
import { FREE_GENERATION_LIMIT } from "@/lib/generation-limits";
import AuthModal from "@/components/auth/AuthModal";
import ReferenceImageUpload from "./ReferenceImageUpload";
import { track } from "@/lib/analytics/track";

type GenerateImageResponse = {
  image?: string;
  imageId?: string;
  error?: string;
  referenceError?: "too_large" | "bad_type" | "corrupt";
  requiresPayment?: boolean;
  requiresSignup?: boolean;
  paidCreditsRemaining?: number;
  freeGenerationsRemaining?: number;
  imagesGenerated?: number;
  unlimited?: boolean;
};

type CheckoutSessionResponse = {
  url?: string;
  error?: string;
};

type UserCreditsResponse = {
  paidCredits?: number;
  freeRemaining?: number;
  freeLimit?: number;
  imagesGenerated?: number;
  paymentStatus?: string;
  unlimited?: boolean;
};

type WallSizeOption = {
  id: WallSizeId;
  label: string;
};

type ObjectSizeOption = {
  id: ObjectSizeId;
  label: string;
};

type StylePreset = {
  id: StylePresetId;
  label: string;
};

type SelectOption<T extends string> = {
  id: T;
  label: string;
};

const COLOR_SWATCH_BACKGROUNDS: Record<ColorOption, string> = {
  black: "#111111",
  white: "#ffffff",
  beige: "#e3d3b8",
  gold: "linear-gradient(135deg, #d4af37, #f4e5b2)",
  blue: "#2563eb",
  green: "#16a34a",
  yellow: "#f2c94c",
  red: "#dc2626",
  orange: "#e76f16",
  brown: "#7c4a2d",
  gray: "#808080",
  turquoise: "#40e0d0",
  pink: "#f4a6c6",
  multicolor:
    "conic-gradient(from 0deg, #ff5757, #ffb257, #fff157, #57ff8f, #57e3ff, #5779ff, #c957ff, #ff57b2, #ff5757)",
  gradient: "linear-gradient(135deg, #ff9f43, #e76f16, #c85100)",
};

function ColorSwatch({ colorId }: { colorId: ColorOption }) {
  return (
    <span
      aria-hidden="true"
      className={[
        "block h-5 w-5 shrink-0 rounded-full",
        colorId === "black" ? "border border-white/40" : "",
      ].join(" ")}
      style={{ background: COLOR_SWATCH_BACKGROUNDS[colorId] }}
    />
  );
}

const GROUP_LABEL_CLASS = "text-[13px] font-medium text-neutral-200";
const ACTIVE_CLASS =
  "border-[#d9b08c] bg-[#d9b08c]/14 text-white shadow-[0_0_0_1px_rgba(217,176,140,0.22)]";
const INACTIVE_CLASS =
  "border-white/10 bg-white/[0.05] text-neutral-300 hover:border-white/20 hover:bg-white/[0.09] hover:text-white";

const CREATION_TYPE_ICONS = { wall: Sparkles, object: Palette, light: Lamp };

// Room taken by the site header at the top of the window.
const HEADER_OFFSET = 90;

// Puts an element in the middle of the window, below the header. On wide screens
// the result panel is as tall as the form, so its top edge is far from what it
// shows: aim at the content itself, never at the panel.
function scrollToCenter(element: HTMLElement | null) {
  if (!element) return;

  const { top, height } = element.getBoundingClientRect();
  const freeSpace = window.innerHeight - HEADER_OFFSET - height;
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  window.scrollTo({
    top: top + window.scrollY - HEADER_OFFSET - Math.max(freeSpace / 2, 0),
    behavior: reducedMotion ? "instant" : "smooth",
  });
}

export default function AIExperienceSection() {
  const t = useTranslations("AIExperience");
  const router = useRouter();

  const stylePresets: readonly StylePreset[] = useMemo(() => [
    { id: "organic", label: t("styles.organic.label") },
    { id: "minimal", label: t("styles.minimal.label") },
    { id: "oceanic", label: t("styles.oceanic.label") },
    { id: "luminous", label: t("styles.luminous.label") },
    { id: "origami", label: t("styles.origami.label") },
    { id: "abstract", label: t("styles.abstract.label") },
    { id: "geometric", label: t("styles.geometric.label") },
    { id: "botanical", label: t("styles.botanical.label") },
    { id: "figurative", label: t("styles.figurative.label") },
  ] as const, [t]);

  const wallSizeOptions: readonly WallSizeOption[] = useMemo(() => [
    { id: "30x40", label: t("sizes.wall.small") },
    { id: "50x70", label: t("sizes.wall.medium") },
    { id: "70x100", label: t("sizes.wall.large") },
  ] as const, [t]);

  const objectSizeOptions: readonly SelectOption<ObjectSizeOption["id"]>[] = useMemo(() => [
    { id: "small", label: t("sizes.object.small") },
    { id: "medium", label: t("sizes.object.medium") },
    { id: "large", label: t("sizes.object.large") },
  ] as const, [t]);

  const frameColors: readonly SelectOption<FrameColor>[] = useMemo(() => [
    { id: "black", label: t("frameColors.black") },
    { id: "white", label: t("frameColors.white") },
    { id: "gold", label: t("frameColors.gold") },
  ] as const, [t]);

  const frameMaterials: readonly SelectOption<FrameMaterial>[] = useMemo(() => [
    { id: "metal", label: t("frameMaterials.metal") },
    { id: "wood", label: t("frameMaterials.wood") },
  ] as const, [t]);

  const objectUsages: readonly SelectOption<ObjectUsage>[] = useMemo(() => [
    { id: "table", label: t("objectUsage.table") },
    { id: "shelf", label: t("objectUsage.shelf") },
    { id: "floor", label: t("objectUsage.floor") },
  ] as const, [t]);

  const objectFinishes: readonly SelectOption<ObjectFinish>[] = useMemo(() => [
    { id: "matte", label: t("objectFinish.matte") },
    { id: "glossy", label: t("objectFinish.glossy") },
    { id: "metallic", label: t("objectFinish.metallic") },
  ] as const, [t]);

  const lightTypes: readonly SelectOption<LightType>[] = useMemo(() => [
    { id: "tableLamp", label: t("lightTypes.tableLamp") },
    { id: "floorLamp", label: t("lightTypes.floorLamp") },
    { id: "wallLight", label: t("lightTypes.wallLight") },
    { id: "ceilingLight", label: t("lightTypes.ceilingLight") },
    { id: "lightSculpture", label: t("lightTypes.lightSculpture") },
  ] as const, [t]);

  const lightTemperatures: readonly SelectOption<LightingTemperature>[] = useMemo(() => [
    { id: "warm", label: t("lightTemperature.warm") },
    { id: "neutral", label: t("lightTemperature.neutral") },
    { id: "cool", label: t("lightTemperature.cool") },
  ] as const, [t]);

  const lightIntensities: readonly SelectOption<LightingIntensity>[] = useMemo(() => [
    { id: "subtle", label: t("lightIntensity.subtle") },
    { id: "medium", label: t("lightIntensity.medium") },
    { id: "strong", label: t("lightIntensity.strong") },
  ] as const, [t]);

  const lightDiffusions: readonly SelectOption<LightDiffusion>[] = useMemo(() => [
    { id: "inner", label: t("lightDiffusion.inner") },
    { id: "indirect", label: t("lightDiffusion.indirect") },
    { id: "cutouts", label: t("lightDiffusion.cutouts") },
  ] as const, [t]);

  const creationTypes: readonly SelectOption<CreationType>[] = useMemo(() => [
    { id: "wall", label: t("creationTypes.wall") },
    { id: "object", label: t("creationTypes.object") },
    { id: "light", label: t("creationTypes.light") },
  ] as const, [t]);

  const textures: readonly SelectOption<Texture>[] = useMemo(() => [
    { id: "stone", label: t("texture.stone") },
    { id: "smooth", label: t("texture.smooth") },
    { id: "relief", label: t("texture.relief") },
  ] as const, [t]);

  const colorOptions: readonly SelectOption<ColorOption>[] = useMemo(() => [
    { id: "black", label: t("colors.black") },
    { id: "white", label: t("colors.white") },
    { id: "beige", label: t("colors.beige") },
    { id: "gold", label: t("colors.gold") },
    { id: "blue", label: t("colors.blue") },
    { id: "green", label: t("colors.green") },
    { id: "yellow", label: t("colors.yellow") },
    { id: "red", label: t("colors.red") },
    { id: "orange", label: t("colors.orange") },
    { id: "brown", label: t("colors.brown") },
    { id: "gray", label: t("colors.gray") },
    { id: "turquoise", label: t("colors.turquoise") },
    { id: "pink", label: t("colors.pink") },
    { id: "multicolor", label: t("colors.multicolor") },
    { id: "gradient", label: t("colors.gradient") },
  ] as const, [t]);

  const [prompt, setPrompt] = useState("");
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [creationType, setCreationType] = useState<CreationType>("wall");
  const [selectedStyle, setSelectedStyle] = useState<StylePresetId | null>(null);

  const [selectedWallSize, setSelectedWallSize] =
    useState<WallSizeOption["id"]>("50x70");
  const [selectedObjectSize, setSelectedObjectSize] =
    useState<ObjectSizeOption["id"]>("medium");

  const [withFrame, setWithFrame] = useState(false);
  const [frameColor, setFrameColor] = useState<FrameColor>("black");
  const [frameMaterial, setFrameMaterial] = useState<FrameMaterial>("metal");
  const [frameGlass, setFrameGlass] = useState(false);

  const [selectedObjectUsage, setSelectedObjectUsage] =
    useState<ObjectUsage>("table");
  const [selectedObjectFinish, setSelectedObjectFinish] =
    useState<ObjectFinish>("matte");

  const [selectedLightType, setSelectedLightType] =
    useState<LightType>("tableLamp");
  const [selectedLightTemperature, setSelectedLightTemperature] =
    useState<LightingTemperature>("warm");
  const [selectedLightIntensity, setSelectedLightIntensity] =
    useState<LightingIntensity>("medium");
  // Optional: null (nothing selected) adds nothing to the prompt.
  const [selectedLightDiffusion, setSelectedLightDiffusion] =
    useState<LightDiffusion | null>(null);
  const [selectedTexture, setSelectedTexture] = useState<Texture | null>(null);

  const [selectedColors, setSelectedColors] = useState<ColorOption[]>([]);

  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [generatedImageId, setGeneratedImageId] = useState<string | null>(null);
  const [lastPrompt, setLastPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userCredits, setUserCredits] = useState(0);
  const [freeRemaining, setFreeRemaining] = useState(FREE_GENERATION_LIMIT);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isRedirectingToCheckout, setIsRedirectingToCheckout] = useState(false);
  const [paymentSuccessMessage, setPaymentSuccessMessage] = useState("");

  const loadingRef = useRef<HTMLDivElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);

  // Prompt coming from a link (?prompt=, e.g. the quiz): fill the field and
  // bring the generator into view, without generating anything.
  const handlePrefill = useCallback((prefill: GeneratorPrefill) => {
    if (prefill.prompt) setPrompt(prefill.prompt);
    if (prefill.type) setCreationType(PANEL_TYPE[prefill.type]);
    if (prefill.direction) {
      setSelectedStyle(PANEL_DIRECTION[prefill.direction]);
    }

    if (prefill.colors) {
      const colors = prefill.colors.map((color) => PANEL_COLOR[color]);
      const baseCount = colors.filter((color) => color !== "gradient").length;
      // Same rule as toggleColor: gradient needs at least two other colors.
      setSelectedColors(
        baseCount >= 2 ? colors : colors.filter((color) => color !== "gradient"),
      );
    }

    // Wall pieces use the 30x40… formats; objects have three generic ones and
    // light sculptures have no size, so those are simply never read for them.
    if (prefill.size) {
      setSelectedWallSize(prefill.size);
      setSelectedObjectSize(PANEL_OBJECT_SIZE[prefill.size]);
    }

    // The frame only exists for wall pieces.
    if (prefill.frame !== undefined && (!prefill.type || prefill.type === "mural")) {
      setWithFrame(prefill.frame);
      if (prefill.frame && prefill.frameColor) {
        setFrameColor(PANEL_FRAME_COLOR[prefill.frameColor]);
      }
      if (prefill.frame && prefill.frameMaterial) {
        setFrameMaterial(PANEL_FRAME_MATERIAL[prefill.frameMaterial]);
      }
      setFrameGlass(prefill.frame && prefill.frameGlass === true);
    }

    // Light placement and diffusion only exist for light sculptures.
    if (!prefill.type || prefill.type === "luminosa") {
      if (prefill.lightType) {
        setSelectedLightType(PANEL_LIGHT_TYPE[prefill.lightType]);
      }
      if (prefill.lightDiffusion) {
        setSelectedLightDiffusion(PANEL_LIGHT_DIFFUSION[prefill.lightDiffusion]);
      }
    }

    if (prefill.texture) setSelectedTexture(PANEL_TEXTURE[prefill.texture]);

    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);
  const pendingAuthActionRef = useRef<(() => void) | null>(null);

  const refreshAuthState = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    setCurrentUser(user);

    if (!user) {
      setUserCredits(0);
      setFreeRemaining(FREE_GENERATION_LIMIT);
      setIsAdmin(false);
      return;
    }

    const response = await fetch("/api/user/credits");
    if (response.ok) {
      const data: UserCreditsResponse = await response.json();
      setIsAdmin(Boolean(data.unlimited));
      setUserCredits(data.paidCredits ?? 0);
      setFreeRemaining(data.unlimited ? FREE_GENERATION_LIMIT : data.freeRemaining ?? 0);
    }
  }, []);

  useEffect(() => {
    async function syncAuthState() {
      await refreshAuthState();
    }

    syncAuthState();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      syncAuthState();
    });

    return () => subscription.unsubscribe();
  }, [refreshAuthState]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    if (params.get("checkout") !== "success") return;

    window.history.replaceState(null, "", window.location.pathname);

    const timeout = window.setTimeout(async () => {
      await refreshAuthState();
      setPaymentSuccessMessage(t("payment.successMessage"));
    }, 1500);

    return () => window.clearTimeout(timeout);
  }, [t, refreshAuthState]);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!isLoading) return;
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isLoading]);

  // The finished image does the same once it has loaded (see onLoad below).
  useEffect(() => {
    if (isLoading) scrollToCenter(loadingRef.current);
  }, [isLoading]);

  // Visible generation counter: signup pitch → free allowance → paid credits.
  const creditsLabel = !currentUser
    ? t("credits.signupPitch")
    : isAdmin
      ? `∞ ${t("credits.unlimited")}`
      : freeRemaining > 0
        ? t("credits.freeRemaining", { count: freeRemaining })
        : userCredits > 0
          ? t("credits.remaining", { count: userCredits })
          : t("credits.freeExhausted");

  // Signed-out visitors are not blocked — they get the signup modal on their
  // first generation, then the 2 free ones. The paywall only shows once an
  // account has burned its free allowance and holds no paid credits.
  const isBlocked =
    Boolean(currentUser) && !isAdmin && freeRemaining <= 0 && userCredits <= 0;

  const previewAspectClass = useMemo(() => {
    if (creationType === "wall") {
      switch (selectedWallSize) {
        case "30x40":
          return "aspect-[3/4]";
        case "50x70":
          return "aspect-[5/7]";
        case "70x100":
          return "aspect-[7/10]";
        default:
          return "aspect-[5/7]";
      }
    }

    if (creationType === "light" && selectedLightType === "ceilingLight") {
      return "aspect-[4/5]";
    }

    return "aspect-square";
  }, [creationType, selectedWallSize, selectedLightType]);

  const nonGradientSelectedColors = useMemo(
    () => selectedColors.filter((color) => color !== "gradient"),
    [selectedColors],
  );

  const canShowGradientOption = nonGradientSelectedColors.length >= 2;

  const visibleColorOptions = useMemo(() => {
    return colorOptions.filter(
      (option) => option.id !== "gradient" || canShowGradientOption,
    );
  }, [colorOptions, canShowGradientOption]);

  const selectedColorLabels = useMemo(() => {
    return colorOptions
      .filter((color) => selectedColors.includes(color.id))
      .map((color) => color.label);
  }, [colorOptions, selectedColors]);

  const fullPrompt = useMemo(
    () =>
      buildGenerationPrompt(
        {
          prompt,
          styleId: selectedStyle,
          colors: selectedColors,
          creationType,
          wallSize: selectedWallSize,
          withFrame,
          frameColor,
          frameMaterial,
          frameGlass,
          objectSize: selectedObjectSize,
          objectUsage: selectedObjectUsage,
          objectFinish: selectedObjectFinish,
          lightType: selectedLightType,
          lightTemperature: selectedLightTemperature,
          lightIntensity: selectedLightIntensity,
          lightDiffusion: selectedLightDiffusion,
          texture: selectedTexture,
        },
        {
          enrichedSuffix: t("promptEnrichedSuffix"),
          stylePrompt: (styleId) => t(`styles.${styleId}.prompt`),
        },
      ),
    [
      creationType,
      frameColor,
      frameGlass,
      frameMaterial,
      prompt,
      selectedColors,
      selectedLightDiffusion,
      selectedLightIntensity,
      selectedLightTemperature,
      selectedLightType,
      selectedObjectFinish,
      selectedObjectSize,
      selectedObjectUsage,
      selectedStyle,
      selectedTexture,
      selectedWallSize,
      t,
      withFrame,
    ],
  );

  function toggleColor(colorId: ColorOption) {
    setSelectedColors((current) => {
      const next = current.includes(colorId)
        ? current.filter((item) => item !== colorId)
        : [...current, colorId];

      const nonGradientCount = next.filter((item) => item !== "gradient").length;

      return nonGradientCount >= 2
        ? next
        : next.filter((item) => item !== "gradient");
    });
  }

  async function handleGenerate() {
    if (!fullPrompt) {
      setError(t("errors.emptyPrompt"));
      return;
    }

    // No session yet: ask for an account first, then resume this generation.
    // runGeneration (not handleGenerate) is queued so the retry isn't blocked
    // by this render's stale `currentUser`.
    if (!currentUser) {
      pendingAuthActionRef.current = runGeneration;
      setShowAuthModal(true);
      return;
    }

    // Free allowance spent and no paid credits: the payment panel is already
    // on screen, so don't fire a request the server would reject with 402.
    if (isBlocked) {
      setError("");
      return;
    }

    await runGeneration();
  }

  async function runGeneration() {
    if (!fullPrompt) {
      setError(t("errors.emptyPrompt"));
      return;
    }

    try {
      setIsLoading(true);
      setError("");
      setGeneratedImage(null);

      const frameFlag = creationType === "wall" ? withFrame : false;
      let requestInit: RequestInit;

      if (referenceFile) {
        // Multipart: the browser sets the Content-Type boundary itself.
        const formData = new FormData();
        formData.set("prompt", fullPrompt);
        formData.set("creationType", creationType);
        formData.set("withFrame", String(frameFlag));
        formData.set("reference", referenceFile);
        requestInit = { method: "POST", body: formData };
      } else {
        requestInit = {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            prompt: fullPrompt,
            creationType,
            withFrame: frameFlag,
          }),
        };
      }

      const response = await fetch("/api/generate-image", requestInit);

      const data: GenerateImageResponse = await response.json();

      if (data.referenceError) {
        const referenceErrors = {
          too_large: "tooLarge",
          bad_type: "badType",
          corrupt: "unreadable",
        } as const;
        throw new Error(t(`reference.errors.${referenceErrors[data.referenceError]}`));
      }

      if (data.requiresSignup) {
        track("generation_blocked", { reason: "signup" });
        pendingAuthActionRef.current = runGeneration;
        setShowAuthModal(true);
        throw new Error(data.error || t("errors.generationFailed"));
      }

      if (data.requiresPayment) {
        track("generation_blocked", { reason: "payment" });
        // Server-side quota is the source of truth — sync so the payment
        // panel replaces the generate button.
        setFreeRemaining(0);
        setUserCredits(data.paidCreditsRemaining ?? 0);
        throw new Error(data.error || t("errors.generationFailed"));
      }

      if (!response.ok) {
        throw new Error(data.error || t("errors.generationFailed"));
      }

      if (!data.image) {
        throw new Error(t("errors.noImageReturned"));
      }

      setGeneratedImage(data.image);
      setGeneratedImageId(data.imageId ?? null);
      track("image_generated", { type: String(creationType) });
      setLastPrompt(fullPrompt);

      if (data.unlimited) {
        setIsAdmin(true);
      } else {
        if (data.paidCreditsRemaining !== undefined) {
          setUserCredits(data.paidCreditsRemaining);
        }
        if (data.freeGenerationsRemaining !== undefined) {
          setFreeRemaining(data.freeGenerationsRemaining);
        }
      }

    } catch (err) {
      const message =
        err instanceof Error ? err.message : t("errors.unknown");
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }

  async function handlePayForCredits() {
    if (typeof window === "undefined") return;

    try {
      setIsRedirectingToCheckout(true);
      setError("");

      const response = await fetch("/api/stripe/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ returnPath: window.location.pathname }),
      });

      const data: CheckoutSessionResponse = await response.json();

      if (!response.ok || !data.url) {
        throw new Error(data.error || t("errors.checkoutFailed"));
      }

      track("checkout_started", { source: "create" });
      window.location.href = data.url;
    } catch (err) {
      const message = err instanceof Error ? err.message : t("errors.unknown");
      setError(message);
      setIsRedirectingToCheckout(false);
    }
  }

  function handleReset() {
    setPrompt("");
    setReferenceFile(null);
    setCreationType("wall");
    setSelectedStyle(null);
    setSelectedWallSize("50x70");
    setSelectedObjectSize("medium");
    setWithFrame(false);
    setFrameColor("black");
    setFrameMaterial("metal");
    setSelectedObjectUsage("table");
    setSelectedObjectFinish("matte");
    setSelectedLightType("tableLamp");
    setSelectedLightTemperature("warm");
    setSelectedLightIntensity("medium");
    setSelectedLightDiffusion(null);
    setSelectedTexture(null);
    setSelectedColors([]);
    setGeneratedImage(null);
    setGeneratedImageId(null);
    setLastPrompt("");
    setError("");

    if (typeof window !== "undefined") {
      sessionStorage.removeItem("generatedImage");
    }
  }

  function navigateToCommande() {
    if (generatedImage && typeof window !== "undefined") {
      sessionStorage.setItem("generatedImage", generatedImage);
    }

    router.push({
      pathname: "/commande",
      query: {
        ...(lastPrompt ? { prompt: lastPrompt } : {}),
        ...(generatedImageId ? { sourceAiImageId: generatedImageId } : {}),
      },
    });
  }

  function handleOrderIntent() {
    if (!currentUser) {
      pendingAuthActionRef.current = navigateToCommande;
      setShowAuthModal(true);
      return;
    }

    navigateToCommande();
  }

  function handleBuyCreditsIntent() {
    if (!currentUser) {
      pendingAuthActionRef.current = handlePayForCredits;
      setShowAuthModal(true);
      return;
    }

    handlePayForCredits();
  }

  // Every choice of the form looks the same: a label, then small pills on as few
  // rows as possible. Short groups share a row when they fit.
  function renderGroup<T extends string>(
    label: string,
    options: readonly { id: T; label: string }[],
    selected: T | null,
    onSelect: (id: T) => void,
    icon?: (id: T) => ReactNode,
  ) {
    return (
      <div role="group" aria-label={label} className="max-w-full">
        <p className={GROUP_LABEL_CLASS}>{label}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              disabled={isLoading}
              aria-pressed={selected === option.id}
              onClick={() => onSelect(option.id)}
              className={[
                "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-full border px-3 py-1 transition duration-300 disabled:cursor-not-allowed disabled:opacity-60",
                selected === option.id ? ACTIVE_CLASS : INACTIVE_CLASS,
              ].join(" ")}
            >
              {icon?.(option.id)}
              <span className="text-[13px] leading-5">{option.label}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  function renderToggle(
    title: string,
    description: string,
    active: boolean,
    onToggle: () => void,
  ) {
    return (
      <button
        type="button"
        disabled={isLoading}
        aria-pressed={active}
        onClick={onToggle}
        className={[
          "flex w-full items-center gap-3 rounded-2xl border px-3 py-2 text-left transition duration-300 disabled:cursor-not-allowed disabled:opacity-60",
          active ? ACTIVE_CLASS : INACTIVE_CLASS,
        ].join(" ")}
      >
        <span
          className={[
            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition duration-300",
            active
              ? "border-[#e3bf9d] bg-[#e3bf9d] text-black"
              : "border-white/20 bg-transparent text-transparent",
          ].join(" ")}
        >
          <Check className="h-3.5 w-3.5" />
        </span>

        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-medium leading-5">{title}</span>
          <span className="block text-xs leading-4 text-neutral-400">
            {description}
          </span>
        </span>
      </button>
    );
  }

  return (
    <section
      ref={sectionRef}
      className="relative scroll-mt-24 rounded-[2.5rem] border border-white/10 bg-[#0b0b0d] p-5 text-white shadow-[0_30px_120px_rgba(0,0,0,0.38)] md:p-8"
    >
      <Suspense fallback={null}>
        <PromptPrefill onPrefill={handlePrefill} />
      </Suspense>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(205,164,124,0.18),transparent_24%),radial-gradient(circle_at_bottom_left,rgba(255,255,255,0.04),transparent_24%)]" />

      <div className="relative grid gap-6 lg:grid-cols-[1fr_1fr] lg:gap-8">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-xs uppercase tracking-[0.28em] text-neutral-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <Sparkles className="h-4 w-4" />
            {t("badge")}
          </p>

          <h1 className="mt-4 max-w-3xl bg-gradient-to-br from-white via-[#ffe7d1] to-[#d07a2d] bg-clip-text text-3xl font-semibold tracking-[-0.05em] text-transparent drop-shadow-[0_0_18px_rgba(208,122,45,0.16)] md:text-[2.6rem] md:leading-[1.05]">
            {t("title")}
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-neutral-300">
            {t("description")}
          </p>

          <div className="mt-5 rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="flex flex-wrap gap-x-7 gap-y-4">
              {renderGroup(
                t("form.creationTypeLabel"),
                creationTypes,
                creationType,
                setCreationType,
                (id) => {
                  const Icon = CREATION_TYPE_ICONS[id];
                  return <Icon className="h-3.5 w-3.5" />;
                },
              )}

              {renderGroup(
                t("form.styleLabel"),
                stylePresets,
                selectedStyle,
                // Optional: clicking the selected style clears it.
                (id) =>
                  setSelectedStyle((current) => (current === id ? null : id)),
              )}

              <div role="group" aria-label={t("form.paletteLabel")} className="w-full">
                <p className={GROUP_LABEL_CLASS}>
                  {t("form.paletteLabel")}
                  {selectedColorLabels.length > 0 ? (
                    <span className="font-normal text-[#e3bf9d]">
                      {" · "}
                      {selectedColorLabels.join(", ")}
                    </span>
                  ) : null}
                </p>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {visibleColorOptions.map((color) => {
                    const isActive = selectedColors.includes(color.id);

                    return (
                      <button
                        key={color.id}
                        type="button"
                        disabled={isLoading}
                        aria-pressed={isActive}
                        aria-label={color.label}
                        title={color.label}
                        onClick={() => toggleColor(color.id)}
                        className={[
                          "flex h-9 w-9 items-center justify-center rounded-full border transition duration-300 disabled:cursor-not-allowed disabled:opacity-60",
                          isActive ? ACTIVE_CLASS : INACTIVE_CLASS,
                        ].join(" ")}
                      >
                        <ColorSwatch colorId={color.id} />
                      </button>
                    );
                  })}
                </div>

                <p className="mt-1.5 text-xs leading-4 text-neutral-400">
                  {canShowGradientOption
                    ? t("form.paletteHelpGradientAvailable")
                    : t("form.paletteHelpGradientLocked")}
                </p>
              </div>

              {creationType === "wall" ? (
                <>
                  {renderGroup(
                    t("form.sizeLabel"),
                    wallSizeOptions,
                    selectedWallSize,
                    setSelectedWallSize,
                  )}

                  <div className="w-full">
                    {renderToggle(
                      t("form.withFrame"),
                      t("form.withFrameDescription"),
                      withFrame,
                      () => setWithFrame((prev) => !prev),
                    )}
                  </div>

                  {withFrame ? (
                    <>
                      {renderGroup(
                        t("form.frameColor"),
                        frameColors,
                        frameColor,
                        setFrameColor,
                      )}
                      {renderGroup(
                        t("form.frameMaterial"),
                        frameMaterials,
                        frameMaterial,
                        setFrameMaterial,
                      )}
                      <div className="w-full">
                        {renderToggle(
                          t("form.frameGlass"),
                          t("form.frameGlassDescription"),
                          frameGlass,
                          () => setFrameGlass((prev) => !prev),
                        )}
                      </div>
                    </>
                  ) : null}
                </>
              ) : null}

              {creationType === "object" ? (
                <>
                  {renderGroup(
                    t("form.objectSizeLabel"),
                    objectSizeOptions,
                    selectedObjectSize,
                    setSelectedObjectSize,
                  )}
                  {renderGroup(
                    t("form.objectUsageLabel"),
                    objectUsages,
                    selectedObjectUsage,
                    setSelectedObjectUsage,
                  )}
                  {renderGroup(
                    t("form.objectFinishLabel"),
                    objectFinishes,
                    selectedObjectFinish,
                    setSelectedObjectFinish,
                  )}
                </>
              ) : null}

              {creationType === "light" ? (
                <>
                  {renderGroup(
                    t("form.lightTypeLabel"),
                    lightTypes,
                    selectedLightType,
                    setSelectedLightType,
                  )}
                  {renderGroup(
                    t("form.lightTemperatureLabel"),
                    lightTemperatures,
                    selectedLightTemperature,
                    setSelectedLightTemperature,
                  )}
                  {renderGroup(
                    t("form.lightIntensityLabel"),
                    lightIntensities,
                    selectedLightIntensity,
                    setSelectedLightIntensity,
                  )}
                  {renderGroup(
                    t("form.lightDiffusionLabel"),
                    lightDiffusions,
                    selectedLightDiffusion,
                    // Optional: clicking the selected one clears it.
                    (id) =>
                      setSelectedLightDiffusion((current) =>
                        current === id ? null : id,
                      ),
                  )}
                </>
              ) : null}

              {renderGroup(
                t("form.textureLabel"),
                textures,
                selectedTexture,
                // Optional: clicking the selected one clears it.
                (id) =>
                  setSelectedTexture((current) => (current === id ? null : id)),
              )}
            </div>

            <div className="mt-4">
              <label
                htmlFor="ai-prompt"
                className={GROUP_LABEL_CLASS}
              >
                {t("form.label")}
              </label>

              <textarea
                id="ai-prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={t("form.placeholder")}
                disabled={isLoading}
                className="mt-2 min-h-[96px] w-full resize-y rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm leading-6 text-white outline-none transition duration-300 placeholder:text-neutral-500 focus:border-[#caa27c] focus:bg-black/25 focus:ring-2 focus:ring-[#caa27c]/20 disabled:cursor-not-allowed disabled:opacity-70"
              />
            </div>

            <ReferenceImageUpload
              value={referenceFile}
              onChange={setReferenceFile}
              disabled={isLoading}
            />

            {fullPrompt ? (
              <details className="group mt-3 rounded-2xl border border-[#d9b08c]/18 bg-gradient-to-br from-[#d9b08c]/10 to-transparent px-3 py-2">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[10px] uppercase tracking-[0.24em] text-[#e3bf9d] [&::-webkit-details-marker]:hidden">
                  {t("promptEnrichedTitle")}
                  <ChevronDown className="h-3.5 w-3.5 transition group-open:rotate-180" />
                </summary>
                <p className="mt-2 max-h-24 overflow-y-auto text-xs leading-5 text-neutral-300">
                  {fullPrompt}
                </p>
              </details>
            ) : null}

            {paymentSuccessMessage ? (
              <div className="mt-6 flex items-start gap-3 rounded-[1.25rem] border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
                <Check className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{paymentSuccessMessage}</span>
              </div>
            ) : null}

            {error ? (
              <div className="mt-6 flex items-start gap-3 rounded-[1.25rem] border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}

            {isBlocked ? (
              <div className="mt-5 rounded-[1.5rem] border border-[#d9b08c]/25 bg-gradient-to-br from-[#d9b08c]/12 to-[#d9b08c]/5 p-4 md:p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#d9b08c]/30 bg-[#d9b08c]/15">
                    <Sparkles className="h-4 w-4 text-[#e3bf9d]" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-white">{t("limit.title")}</p>
                    <p className="mt-1.5 text-xs leading-5 text-neutral-400">{t("limit.description")}</p>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  <button
                    type="button"
                    onClick={handleBuyCreditsIntent}
                    disabled={isRedirectingToCheckout}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#d9b08c] px-5 text-sm font-medium text-black transition duration-300 hover:bg-[#e5c4a6] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isRedirectingToCheckout ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CreditCard className="h-4 w-4" />
                    )}
                    {t("payment.payButton")}
                  </button>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="mx-auto flex items-center justify-center gap-1.5 text-xs font-medium text-neutral-400 transition duration-300 hover:text-white"
                  >
                    <RefreshCcw className="h-3.5 w-3.5" />
                    {t("buttons.reset")}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#d9b08c]/20 bg-[#d9b08c]/10 px-3 py-1 text-xs font-medium text-[#e3bf9d]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {creditsLabel}
                </p>

                <div className="mt-3 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={isLoading}
                    className="inline-flex grow items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-medium text-black sm:grow-0 transition duration-300 hover:scale-[1.015] hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {t("buttons.generating")}
                      </>
                    ) : (
                      <>
                        <Wand2 className="h-4 w-4" />
                        {t("buttons.generate")}
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={isLoading}
                    className="inline-flex grow items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-6 py-3 text-sm font-medium text-white sm:grow-0 transition duration-300 hover:bg-white/[0.09] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <RefreshCcw className="h-4 w-4" />
                    {t("buttons.reset")}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col">
          <div className="relative flex min-h-[360px] flex-1 items-center justify-center overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.04] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] md:min-h-[440px] md:p-5 xl:p-6">
            {!generatedImage && !isLoading ? (
              <div className="mx-auto max-w-md text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-white/[0.05]">
                  <Sparkles className="h-7 w-7 text-[#e3bf9d]" />
                </div>

                <h2 className="mt-6 text-2xl font-semibold text-white">
                  {t("result.emptyTitle")}
                </h2>

                <p className="mt-4 text-sm leading-7 text-neutral-400">
                  {t("result.emptyDescription")}
                </p>
              </div>
            ) : null}

            {isLoading ? (
              <>
                <div className="flex h-full w-full items-center justify-center">
                  <div
                    className={`w-full max-w-[760px] ${previewAspectClass} rounded-[1.75rem] bg-white/10`}
                  />
                </div>

                <div
                  className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-md"
                  aria-live="assertive"
                  aria-busy="true"
                >
                  <div
                    ref={loadingRef}
                    className="mx-auto flex max-w-md flex-col items-center px-6 text-center"
                  >
                    <div className="relative mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-[#d9b08c]/25 bg-[#d9b08c]/10">
                      <span className="absolute inline-flex h-20 w-20 animate-ping rounded-full border border-[#d9b08c]/20" />
                      <Loader2 className="relative z-10 h-9 w-9 animate-spin text-[#e3bf9d]" />
                    </div>

                    <h3 className="text-xl font-semibold text-white">
                      {t("loading.title")}
                    </h3>

                    <p className="mt-3 max-w-sm text-sm leading-7 text-neutral-300">
                      {t("loading.description")}
                    </p>

                    <div className="mt-5 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-xs uppercase tracking-[0.22em] text-neutral-300">
                      {t("loading.notice")}
                    </div>
                  </div>
                </div>
              </>
            ) : null}

            {generatedImage ? (
              <div className="flex h-full w-full max-w-[780px] items-center justify-center select-none">
                <Image
                  src={generatedImage}
                  alt={t("result.imageAlt")}
                  width={1024}
                  height={1024}
                  sizes="(max-width: 1280px) 100vw, 50vw"
                  className="h-auto max-h-[clamp(220px,100svh_-_130px,760px)] w-auto max-w-full object-contain"
                  onLoad={(e) => scrollToCenter(e.currentTarget)}
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  style={{ WebkitTouchCallout: "none" }}
                  priority
                />
              </div>
            ) : null}
          </div>

          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isLoading || !lastPrompt || isBlocked}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-5 py-3 text-sm font-medium text-white transition duration-300 hover:bg-white/[0.09] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCcw className="h-4 w-4" />
              {t("buttons.regenerate")}
            </button>

            <button
              type="button"
              onClick={handleOrderIntent}
              disabled={!generatedImage || isLoading}
              className={[
                "inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-medium transition duration-300",
                generatedImage && !isLoading
                  ? "bg-[#d9b08c] text-black hover:scale-[1.015] hover:bg-[#e5c4a6]"
                  : "cursor-not-allowed bg-neutral-700 text-neutral-400",
              ].join(" ")}
            >
              {t("buttons.order")}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 space-y-2">
            <p className="text-sm leading-7 text-neutral-300">
              {t("footer.line1")}
            </p>
          </div>
        </div>
      </div>

      {!currentUser ? (
        <div className="absolute inset-0 z-30 rounded-[2.5rem]">
          <div className="sticky top-0 flex h-screen max-h-full items-center justify-center rounded-[2.5rem] bg-black/60 backdrop-blur-md">
            <div className="mx-auto flex max-w-md flex-col items-center px-6 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-white/[0.05]">
                <Sparkles className="h-7 w-7 text-[#e3bf9d]" />
              </div>
              <h2 className="mt-6 text-2xl font-semibold text-white">
                {t("auth.gateTitle")}
              </h2>
              <p className="mt-3 text-sm leading-7 text-neutral-300">
                {t("auth.gateDescription")}
              </p>
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-medium text-black transition duration-300 hover:scale-[1.015] hover:bg-neutral-200"
              >
                {t("auth.gateButton")}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onAuthSuccess={async () => {
          await refreshAuthState();
          pendingAuthActionRef.current?.();
          pendingAuthActionRef.current = null;
        }}
      />
    </section>
  );
}