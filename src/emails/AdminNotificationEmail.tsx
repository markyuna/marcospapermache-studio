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

type AdminNotificationEmailProps = {
  name: string;
  email: string;
  message: string;
  imageUrl?: string | null;
  projectType?: string | null;
  dimensions?: string | null;
  budget?: string | null;
  fileUrl?: string | null;
  referencePiece?: string | null;
  phone?: string | null;
  deadline?: string | null;
  location?: string | null;
  locale?: string;
};

export function AdminNotificationEmail({
  name,
  email,
  message,
  imageUrl,
  projectType,
  dimensions,
  budget,
  fileUrl,
  referencePiece,
  phone,
  deadline,
  location,
  locale = "fr",
}: AdminNotificationEmailProps) {
  const previewImage = fileUrl || imageUrl;

  return (
    <Html>
      <Head />
      <Preview>Nouvelle demande sur mesure de {name}</Preview>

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
            <Text style={styles.eyebrow}>NOUVELLE COMMANDE</Text>
            <Heading style={styles.heading}>Une nouvelle demande a été reçue</Heading>
            <Text style={styles.subheading}>
              Un client a envoyé une demande de création sur mesure depuis le site.
            </Text>
          </Section>

          {previewImage && (
            <Section style={styles.imageSection}>
              <Img
                src={previewImage}
                alt="Aperçu du projet"
                style={styles.image}
              />
            </Section>
          )}

          {referencePiece && (
            <Section style={styles.referenceBox}>
              <Text style={styles.referenceText}>
                <strong>Pièce de référence :</strong> {referencePiece}
              </Text>
            </Section>
          )}

          <Section style={styles.card}>
            <Text style={styles.cardTitle}>Informations client</Text>

            <Text style={styles.infoLine}>
              <strong>Nom :</strong> {name}
            </Text>
            <Text style={styles.infoLine}>
              <strong>Email :</strong> {email}
            </Text>

            {projectType && (
              <Text style={styles.infoLine}>
                <strong>Type de projet :</strong> {projectType}
              </Text>
            )}

            {dimensions && (
              <Text style={styles.infoLine}>
                <strong>Dimensions :</strong> {dimensions}
              </Text>
            )}

            {budget && (
              <Text style={styles.infoLine}>
                <strong>Budget :</strong> {budget}
              </Text>
            )}

            {phone && (
              <Text style={styles.infoLine}>
                <strong>Téléphone :</strong> {phone}
              </Text>
            )}

            {deadline && (
              <Text style={styles.infoLine}>
                <strong>Délai souhaité :</strong> {deadline}
              </Text>
            )}

            {location && (
              <Text style={styles.infoLine}>
                <strong>Livraison :</strong> {location}
              </Text>
            )}

            {locale !== "fr" && (
              <Text style={styles.infoLine}>
                <strong>Langue du client :</strong> {locale.toUpperCase()}
              </Text>
            )}
          </Section>

          <Section style={styles.messageBox}>
            <Text style={styles.cardTitle}>Message du client</Text>
            <Text style={styles.messageText}>{message}</Text>
          </Section>

          {fileUrl && (
            <Section style={styles.ctaWrapper}>
              <Button href={fileUrl} style={styles.button}>
                Voir le fichier envoyé
              </Button>
            </Section>
          )}

          <Hr style={styles.hr} />

          <Text style={styles.footer}>
            Marcos Papermache  · Notification automatique du site
          </Text>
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
    fontFamily:
      "Arial, Helvetica, sans-serif",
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
    margin: "0 0 12px",
    fontSize: "28px",
    lineHeight: "36px",
    fontWeight: "700",
    color: "#1f1f1f",
  },
  subheading: {
    margin: 0,
    fontSize: "15px",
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
  },
  button: {
    backgroundColor: "#1f1f1f",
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
  footer: {
    margin: 0,
    fontSize: "12px",
    textAlign: "center" as const,
    color: "#8a837c",
  },
};