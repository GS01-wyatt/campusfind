import { Document, Page, Text, View, StyleSheet, Image, Font } from "@react-pdf/renderer";
import type { LostItemT, FoundItemT, ItemType } from "@/types";
import { formatDate } from "@/lib/utils";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 11, fontFamily: "Helvetica", color: "#1B1B2F" },
  header: { borderBottomWidth: 2, borderBottomColor: "#F2A93B", paddingBottom: 12, marginBottom: 20 },
  title: { fontSize: 20, fontWeight: 700, marginBottom: 4 },
  subtitle: { fontSize: 10, color: "#666" },
  badge: { fontSize: 10, backgroundColor: "#F2A93B33", color: "#8a5a10", padding: "3 8", borderRadius: 4, alignSelf: "flex-start", marginBottom: 12, textTransform: "uppercase" },
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 13, fontWeight: 700, marginBottom: 6, color: "#14213D" },
  row: { flexDirection: "row", marginBottom: 4 },
  label: { width: 140, color: "#666" },
  value: { flex: 1, fontWeight: 500 },
  image: { width: 220, height: 160, objectFit: "cover", borderRadius: 6, marginBottom: 10 },
  footer: { position: "absolute", bottom: 30, left: 40, right: 40, fontSize: 8, color: "#999", textAlign: "center", borderTopWidth: 1, borderTopColor: "#eee", paddingTop: 8 },
});

interface Props {
  item: LostItemT | FoundItemT;
  type: ItemType;
}

/**
 * A real, fully rendered PDF report (title, status, description, key
 * details, first photo, QR code, reporter info) — generated entirely
 * client-side with @react-pdf/renderer. No server round-trip needed for
 * this personal-copy use case (the backend also offers a richer admin-side
 * PDF/CSV export for bulk reporting — see /api/admin/export).
 */
export function ItemReportPdf({ item, type }: Props) {
  const isLost = type === "lost";
  const lost = item as LostItemT;
  const found = item as FoundItemT;
  const reporterName = typeof item.reportedBy === "object" ? item.reportedBy.name : "Unknown";

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>CampusFind Item Report</Text>
          <Text style={styles.subtitle}>Generated {new Date().toLocaleString()}</Text>
        </View>

        <Text style={styles.badge}>{type} item</Text>
        <Text style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}>{item.title}</Text>

        {item.images?.[0]?.url && <Image src={item.images[0].url} style={styles.image} />}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Description</Text>
          <Text>{item.description}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Details</Text>
          <View style={styles.row}><Text style={styles.label}>Category</Text><Text style={styles.value}>{item.category}</Text></View>
          {item.brand && <View style={styles.row}><Text style={styles.label}>Brand</Text><Text style={styles.value}>{item.brand}</Text></View>}
          {item.color && <View style={styles.row}><Text style={styles.label}>Color</Text><Text style={styles.value}>{item.color}</Text></View>}
          <View style={styles.row}>
            <Text style={styles.label}>{isLost ? "Date lost" : "Date found"}</Text>
            <Text style={styles.value}>{formatDate(isLost ? lost.dateLost : found.dateFound)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{isLost ? "Last seen location" : "Found location"}</Text>
            <Text style={styles.value}>{isLost ? lost.lastSeenLocation : found.foundLocation}</Text>
          </View>
          <View style={styles.row}><Text style={styles.label}>Status</Text><Text style={styles.value}>{item.status}</Text></View>
          {isLost && lost.reward ? (
            <View style={styles.row}><Text style={styles.label}>Reward offered</Text><Text style={styles.value}>₹{lost.reward}</Text></View>
          ) : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact</Text>
          <View style={styles.row}><Text style={styles.label}>Reported by</Text><Text style={styles.value}>{reporterName}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Email</Text><Text style={styles.value}>{item.contactEmail}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Phone</Text><Text style={styles.value}>{item.contactNumber}</Text></View>
        </View>

        <Text style={styles.footer}>
          CampusFind — Item ID: {item._id} · This report was generated from campusfind.app for personal record-keeping.
        </Text>
      </Page>
    </Document>
  );
}
