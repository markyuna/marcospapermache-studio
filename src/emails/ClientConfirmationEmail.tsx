import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Preview,
  Section,
  Text,
} from "@react-email/components";

/** Texts already translated in the customer's language (`CommandeEmail`). */
export type ClientConfirmationEmailCopy = Record<
  | "preview"
  | "eyebrow"
  | "heading"
  | "intro"
  | "imageAlt"
  | "referencePiece"
  | "summary"
  | "projectType"
  | "dimensions"
  | "budget"
  | "deadline"
  | "location"
  | "phone"
  | "message"
  | "visit"
  | "closing",
  string
>;

type ClientConfirmationEmailProps = {
  copy: ClientConfirmationEmailCopy;
  locale: string;
  siteUrl: string;
  imageUrl?: string | null;
  projectType?: string | null;
  dimensions?: string | null;
  budget?: string | null;
  message?: string | null;
  fileUrl?: string | null;
  referencePiece?: string | null;
  phone?: string | null;
  deadline?: string | null;
  location?: string | null;
};

export function ClientConfirmationEmail({
  copy,
  locale,
  siteUrl,
  imageUrl,
  projectType,
  dimensions,
  budget,
  message,
  fileUrl,
  referencePiece,
  phone,
  deadline,
  location,
}: ClientConfirmationEmailProps) {
  const previewImage = fileUrl || imageUrl;
  const summary = [
    [copy.projectType, projectType],
    [copy.dimensions, dimensions],
    [copy.budget, budget],
    [copy.deadline, deadline],
    [copy.location, location],
    [copy.phone, phone],
  ].filter(([, value]) => value);

  return (
    <Html lang={locale}>
      <Head />
      <Preview>{copy.preview}</Preview>

      <Body style={styles.body}>
        <Container style={styles.container}>
          <Section style={styles.logoWrapper}>
            <Img
              src="https://auqffceixjyogdqzlejf.supabase.co/storage/v1/object/public/branding/logo.png"
              alt="Marcos Papermache"
              width="120"
              style={styles.logo}
            />
          </Section>

          <Section style={styles.hero}>
            <Text style={styles.eyebrow}>{copy.eyebrow}</Text>
            <Heading style={styles.heading}>{copy.heading}</Heading>
            <Text style={styles.text}>{copy.intro}</Text>
          </Section>

          {previewImage && (
            <Section style={styles.imageSection}>
              <Img
                src={previewImage}
                alt={copy.imageAlt}
                style={styles.image}
              />
            </Section>
          )}

          {referencePiece && (
            <Section style={styles.referenceBox}>
              <Text style={styles.referenceText}>
                <strong>{copy.referencePiece}</strong> {referencePiece}
              </Text>
            </Section>
          )}

          {summary.length > 0 && (
            <Section style={styles.card}>
              <Text style={styles.cardTitle}>{copy.summary}</Text>

              {summary.map(([label, value]) => (
                <Text key={label} style={styles.infoLine}>
                  <strong>{label}</strong> {value}
                </Text>
              ))}
            </Section>
          )}

          {message && (
            <Section style={styles.messageBox}>
              <Text style={styles.cardTitle}>{copy.message}</Text>
              <Text style={styles.messageText}>{message}</Text>
            </Section>
          )}

          <Section style={styles.ctaWrapper}>
            <Button
              href={siteUrl}
              style={styles.button}
            >
              {copy.visit}
            </Button>
          </Section>

          <Hr style={styles.hr} />

          <Text style={styles.text}>{copy.closing}</Text>

          <Text style={styles.signature}>— Marcos Papermache</Text>
        </Container>
      </Body>
    </Html>
  );
}

const styles = {
  body: {
    margin: 0,
    padding: "32px 16px",
    backgroundColor: "#f6f2ed",
    fontFamily: "Arial, Helvetica, sans-serif",
    color: "#1f1f1f",
  },
  container: {
    maxWidth: "620px",
    margin: "0 auto",
    backgroundColor: "#ffffff",
    borderRadius: "18px",
    padding: "32px 28px",
    boxShadow: "0 4px 24px rgba(0,0,0,0.06)",
  },
  logoWrapper: {
    textAlign: "center" as const,
    marginBottom: "24px",
  },
  logo: {
    margin: "0 auto",
  },
  hero: {
    textAlign: "center" as const,
    marginBottom: "28px",
  },
  eyebrow: {
    margin: "0 0 10px",
    fontSize: "12px",
    letterSpacing: "2px",
    textTransform: "uppercase" as const,
    color: "#b96a2f",
  },
  heading: {
    margin: "0 0 14px",
    fontSize: "28px",
    lineHeight: "36px",
    fontWeight: "700",
    color: "#1f1f1f",
  },
  text: {
    margin: "0 0 14px",
    fontSize: "14px",
    lineHeight: "24px",
    color: "#5f5a55",
  },
  imageSection: {
    marginBottom: "24px",
  },
  image: {
    width: "100%",
    borderRadius: "14px",
    display: "block",
  },
  referenceBox: {
    backgroundColor: "#fbf0e2",
    borderRadius: "14px",
    padding: "14px 18px",
    marginBottom: "18px",
  },
  referenceText: {
    margin: 0,
    fontSize: "14px",
    lineHeight: "22px",
    color: "#8a4a1f",
  },
  card: {
    backgroundColor: "#fbf8f4",
    borderRadius: "14px",
    padding: "18px",
    marginBottom: "18px",
  },
  cardTitle: {
    margin: "0 0 12px",
    fontSize: "15px",
    fontWeight: "700",
    color: "#1f1f1f",
  },
  infoLine: {
    margin: "0 0 10px",
    fontSize: "14px",
    lineHeight: "22px",
    color: "#3c3a37",
  },
  messageBox: {
    backgroundColor: "#fff4ea",
    borderRadius: "14px",
    padding: "18px",
    marginBottom: "20px",
  },
  messageText: {
    margin: 0,
    fontSize: "14px",
    lineHeight: "24px",
    color: "#3c3a37",
    whiteSpace: "pre-line" as const,
  },
  ctaWrapper: {
    textAlign: "center" as const,
    marginBottom: "24px",
    marginTop: "8px",
  },
  button: {
    backgroundColor: "#b96a2f",
    color: "#ffffff",
    padding: "12px 20px",
    borderRadius: "999px",
    fontSize: "14px",
    textDecoration: "none",
    display: "inline-block",
  },
  hr: {
    borderColor: "#ece4db",
    margin: "24px 0",
  },
  signature: {
    margin: "0",
    fontSize: "14px",
    lineHeight: "22px",
    color: "#5f5a55",
    fontStyle: "italic" as const,
  },
};