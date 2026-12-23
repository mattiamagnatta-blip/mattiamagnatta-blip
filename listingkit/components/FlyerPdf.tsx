/* eslint-disable jsx-a11y/alt-text -- PDF images have no alt prop */
import { Document, Font, Image, Page, StyleSheet, Text, View, pdf } from "@react-pdf/renderer";
import type { Flyer } from "@/lib/kit";

// Break lines only between words.
Font.registerHyphenationCallback((word) => [word]);

const INK = "#12292e";
const BRAND = "#07444a";
const MUTED = "#52686d";

const s = StyleSheet.create({
  page: { fontFamily: "Helvetica", color: INK, padding: 36, fontSize: 11, lineHeight: 1.4 },
  // The main photo takes whatever height the text leaves, so the flyer stays on one page.
  hero: { flexGrow: 1, flexBasis: 150, minHeight: 150, position: "relative" },
  fill: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%", objectFit: "cover" },
  row: { flexDirection: "row", gap: 6, marginTop: 6 },
  thumb: { flex: 1, height: 92, position: "relative" },
  openHouse: { backgroundColor: BRAND, color: "#fff", paddingVertical: 9, paddingHorizontal: 14, marginTop: 6 },
  openHouseText: { fontFamily: "Helvetica-Bold", fontSize: 14, lineHeight: 1.3 },
  headline: { fontFamily: "Helvetica-Bold", fontSize: 23, lineHeight: 1.15, marginTop: 16 },
  address: { fontSize: 12, color: MUTED, marginTop: 5 },
  numbers: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginTop: 10, paddingBottom: 9, borderBottomWidth: 1.5, borderBottomColor: BRAND },
  price: { fontFamily: "Helvetica-Bold", fontSize: 21, lineHeight: 1.1, color: BRAND },
  stats: { fontSize: 13, lineHeight: 1.1 },
  blurb: { marginTop: 10, fontSize: 11.5 },
  bullets: { flexDirection: "row", flexWrap: "wrap", marginTop: 8 },
  bullet: { width: "50%", flexDirection: "row", paddingRight: 12, marginBottom: 4 },
  dot: { width: 5, height: 5, backgroundColor: BRAND, marginTop: 5, marginRight: 7 },
  contact: { marginTop: 10, paddingTop: 9, borderTopWidth: 0.75, borderTopColor: "#c9d6d8" },
  footer: { marginTop: 8, fontSize: 8, color: MUTED },
});

/** With no photos, larger type fills the page. */
const big = StyleSheet.create({
  openHouse: { paddingVertical: 18, paddingHorizontal: 20, marginTop: 0 },
  openHouseText: { fontSize: 20 },
  headline: { fontSize: 32, marginTop: 28 },
  address: { fontSize: 15, lineHeight: 1.4, marginTop: 10 },
  numbers: { marginTop: 22, paddingBottom: 13 },
  price: { fontSize: 32 },
  stats: { fontSize: 16 },
  blurb: { fontSize: 13.5, lineHeight: 1.4, marginTop: 20 },
  bullets: { fontSize: 13, lineHeight: 1.4, marginTop: 18 },
  bullet: { marginBottom: 10 },
  dot: { marginTop: 7 },
  contact: { fontSize: 13, lineHeight: 1.4, marginTop: "auto" },
});

export const flyerBullets = (f: Flyer) => f.bullets.split("\n").map((b) => b.trim()).filter(Boolean);

function FlyerDocument({ flyer, photos }: { flyer: Flyer; photos: string[] }) {
  const [hero, ...rest] = photos;
  const lg = (key: keyof typeof big) => (hero ? {} : big[key]);
  const [name, ...contact] = flyer.contact.split("\n").map((l) => l.trim()).filter(Boolean);
  return (
    <Document title={`Flyer: ${flyer.address}`}>
      <Page size="LETTER" style={s.page}>
        {hero && <View style={s.hero}><Image src={hero} style={s.fill} /></View>}
        {rest.length > 0 && (
          <View style={s.row}>
            {rest.slice(0, 3).map((src, i) => <View key={i} style={s.thumb}><Image src={src} style={s.fill} /></View>)}
          </View>
        )}
        {flyer.openHouse.trim() !== "" && (
          <View style={[s.openHouse, lg("openHouse")]}><Text style={[s.openHouseText, lg("openHouseText")]}>Open house: {flyer.openHouse}</Text></View>
        )}
        <Text style={[s.headline, lg("headline")]}>{flyer.headline}</Text>
        <Text style={[s.address, lg("address")]}>{flyer.address}</Text>
        <View style={[s.numbers, lg("numbers")]}>
          <Text style={[s.price, lg("price")]}>{flyer.price}</Text>
          <Text style={[s.stats, lg("stats")]}>{flyer.stats}</Text>
        </View>
        <Text style={[s.blurb, lg("blurb")]}>{flyer.blurb}</Text>
        <View style={[s.bullets, lg("bullets")]}>
          {flyerBullets(flyer).map((b, i) => (
            <View key={i} style={[s.bullet, lg("bullet")]}><View style={[s.dot, lg("dot")]} /><Text style={{ flex: 1 }}>{b}</Text></View>
          ))}
        </View>
        {name && (
          <View style={[s.contact, lg("contact")]}>
            <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 13 }}>{name}</Text>
            <Text>{contact.join("  |  ")}</Text>
          </View>
        )}
        <Text style={s.footer}>{flyer.footer}</Text>
      </Page>
    </Document>
  );
}

export async function renderFlyer(flyer: Flyer, photos: string[]) {
  const blob = await pdf(<FlyerDocument flyer={flyer} photos={photos} />).toBlob();
  // Page objects are plain text in the file, so they can be counted directly.
  const pages = (await blob.text()).match(/\/Type\s*\/Page\b/g)?.length ?? 1;
  return { blob, pages };
}
