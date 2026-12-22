import de.gleisplaner.core.json.MiniJson;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Reproducible exporter for the railplanner (track-core) vehicle catalogs
 * into OpenModelRail (omrail) v0.1 JSON files.
 *
 * Track catalogs are maintained here in data/tracks and consumed by railplanner,
 * so this tool never writes them.
 *
 * Usage:
 *   java -cp <track-core.jar> ExportFromRailplanner.java <railplannerRoot> <openmodelrailRoot>
 */
public final class ExportFromRailplanner {

    private static final String OMRAIL_VERSION = "0.1.0";
    private static final String SCHEMA_BASE = "https://openmodelrail.org/schema/v0.1/";

    private static final List<String> VEHICLE_CATALOGS = List.of(
            "minitrix-n",
            "fleischmann-n",
            "maerklin-h0"
    );

    private static String toOmrailCatalogId(String rpId) {
        if (rpId == null) return null;
        if (rpId.endsWith("-n")) return "n-" + rpId.substring(0, rpId.length() - 2);
        if (rpId.endsWith("-h0")) return "h0-" + rpId.substring(0, rpId.length() - 3);
        return rpId;
    }

    public static void main(String[] args) throws Exception {
        if (args.length != 2) {
            System.err.println("Usage: ExportFromRailplanner <railplannerRoot> <openmodelrailRoot>");
            System.exit(1);
        }
        Path railplannerRoot = Path.of(args[0]).toAbsolutePath().normalize();
        Path outRoot = Path.of(args[1]).toAbsolutePath().normalize();
        Map<String, String> roles = loadFunctionRoles(outRoot);
        Path resRoot = railplannerRoot.resolve("track-core/src/main/resources");

        int totalVehicles = 0;
        for (String id : VEHICLE_CATALOGS) {
            Path srcPath = resRoot.resolve("vehicles/" + id + ".json");
            String rawJson = Files.readString(srcPath, StandardCharsets.UTF_8);
            @SuppressWarnings("unchecked")
            Map<String, Object> rawRoot = (Map<String, Object>) MiniJson.parse(rawJson);
            Map<String, Object> exported = exportVehicleCatalog(rawRoot, roles);
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> articles = (List<Map<String, Object>>) exported.get("articles");
            totalVehicles += articles.size();
            writeJson(outRoot.resolve("data/vehicles/" + toOmrailCatalogId(id) + ".omrail.json"), exported);
        }
        System.out.printf("Exported %d vehicle catalogs (%d articles).%n", VEHICLE_CATALOGS.size(), totalVehicles);
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> exportVehicleCatalog(Map<String, Object> rawRoot, Map<String, String> roles) {
        String rpId = (String) rawRoot.get("id");
        String id = toOmrailCatalogId(rpId);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("$schema", SCHEMA_BASE + "vehicle-catalog.schema.json");
        out.put("omrail", OMRAIL_VERSION);
        out.put("revision", "2026.12.1");
        out.put("kind", "vehicle-catalog");
        out.put("id", id);
        out.put("name", rawRoot.get("name"));
        out.put("lang", "de");
        out.put("license", "CC0-1.0");
        if (rawRoot.get("maker") instanceof String maker) out.put("maker", maker);
        boolean isH0 = "1:87".equals(String.valueOf(rawRoot.get("scale"))) || id.startsWith("h0-");
        if (isH0) {
            out.put("scale", "H0");
            out.put("scaleRatio", 87);
            out.put("gaugeMm", 16.5);
            out.put("powerSystem", "h0-maerklin".equals(id) ? "3L-AC" : "2L-DC");
        } else {
            out.put("scale", "N");
            out.put("scaleRatio", 160);
            out.put("gaugeMm", 9.0);
            out.put("powerSystem", "2L-DC");
        }
        String cleanNote = switch (id) {
            case "n-minitrix" -> "Längen über Puffer, Digital- und Lichtausstattung, Funktionstasten und Anleitungen laut Herstellerangaben (Trix-Produktseiten, Stand 22.11.2026, und Neuheitenprospekte ab 2010); Vmax = Vorbild, soweit erfasst. Ohne Handelspreise (CC0-1.0).";
            case "n-fleischmann" -> "Längen über Puffer, Epoche und Ausstattung laut Neuheitenprospekten des Herstellers (ab 2018). Gleichstrom-Ausführung mit Schnittstelle bzw. DCC-Sound-Ausführung sind eigene Artikel. Ohne Handelspreise (CC0-1.0).";
            case "h0-maerklin" -> "Wechselstrom (Mittelleiter, für das Märklin C-Gleis). Längen über Puffer, Epoche, Digital- und Lichtausstattung und Mindestradius laut Herstellerangaben (Märklin-Produktseiten, Stand 19.12.2026, Neuheiten 2021–2026). Ohne Handelspreise (CC0-1.0).";
            default -> rawRoot.get("note") instanceof String n ? n : null;
        };
        if (cleanNote != null) out.put("note", cleanNote);
        if (rawRoot.get("defaults") instanceof Map<?, ?> def && !def.isEmpty()) {
            out.put("defaults", def);
        }

        // Sources (intentionally omit priceNote and internal file references for CC0 hygiene)
        Map<String, Object> sourcesOut = new LinkedHashMap<>();
        Map<String, Object> rawSources = (Map<String, Object>) rawRoot.getOrDefault("sources", Map.of());
        rawSources.forEach((k, v) -> {
            Map<String, Object> s = (Map<String, Object>) v;
            Map<String, Object> so = new LinkedHashMap<>();
            String type = String.valueOf(s.get("type"));
            if ("USER_REPORT".equals(type)) type = "COMMUNITY_REPORT";
            else if ("USER_MEASURED".equals(type)) type = "COMMUNITY_MEASURED";
            so.put("type", type);
            if (s.get("kind") instanceof String sk) so.put("kind", sk);
            String title = String.valueOf(s.get("title"));
            if (title.contains("KATALOGPRUEFUNG.md")) {
                title = "Herstellerangaben (Einzelrecherche)";
            }
            so.put("title", title);
            if (s.get("maker") instanceof String sm) so.put("maker", sm);
            if (s.get("date") != null) so.put("date", String.valueOf(s.get("date")));
            if (s.get("url") instanceof String su) so.put("url", su);
            if (s.get("file") instanceof String sf) so.put("file", sf);
            sourcesOut.put(k, so);
        });
        out.put("sources", sourcesOut);

        List<Object> articlesOut = new ArrayList<>();
        Set<String> usedSources = new LinkedHashSet<>();
        for (Object o : (List<Object>) rawRoot.get("articles")) {
            Map<String, Object> a = (Map<String, Object>) o;
            Map<String, Object> exp = exportVehicleArticle(id, a, roles);
            if (exp.get("src") instanceof String s) usedSources.add(s);
            if (exp.get("prov") instanceof Map<?, ?> pm) {
                for (Object pv : pm.values()) {
                    if (pv instanceof String ps) usedSources.add(ps);
                }
            }
            if (exp.get("docs") instanceof List<?> dl) {
                for (Object dv : dl) {
                    if (dv instanceof String ds) usedSources.add(ds);
                }
            }
            articlesOut.add(exp);
        }
        // Prune unreferenced sources (e.g. price-list-only entries stripped with price/prov.price)
        sourcesOut.keySet().retainAll(usedSources);
        out.put("articles", articlesOut);
        return out;
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> exportVehicleArticle(String catalogId, Map<String, Object> a, Map<String, String> roles) {
        String art = String.valueOf(a.get("article"));
        Map<String, Object> ao = new LinkedHashMap<>();
        ao.put("id", catalogId + ":" + art);
        ao.put("article", art);
        ao.put("name", a.get("name"));

        if (a.get("ean") != null) {
            String ean = String.valueOf(a.get("ean")).replaceAll("[\\s-]", "");
            if (ean.matches("[0-9]{8,14}")) ao.put("ean", ean);
        }
        if (a.get("family") instanceof String fam && !fam.isBlank()) ao.put("family", fam);
        String artName = String.valueOf(a.get("name"));
        boolean isRailcarExpansion = artName.toLowerCase(Locale.ROOT).contains("ergänzungsset");
        if (!isRailcarExpansion) {
            String artProto = inferArticlePrototypeRef(artName);
            if (artProto != null) ao.put("prototypeRef", artProto);
        }
        boolean fixedConsist = Boolean.TRUE.equals(a.get("fixed"));
        if (fixedConsist) ao.put("fixedConsist", true);
        if (a.get("complements") instanceof List<?> cl && !cl.isEmpty()) {
            ao.put("complements", cl);
        }

        List<Object> rawUnits = (List<Object>) a.get("units");
        Map<String, Object> u0 = (Map<String, Object>) rawUnits.get(0);
        int u0Count = u0.get("count") instanceof Number c0 ? Math.max(1, c0.intValue()) : 1;
        boolean isUnsplitSet = rawUnits.size() == 1 && "CARSET".equals(u0.get("kind")) && u0Count == 1;

        if (isUnsplitSet) {
            if (u0.get("category") instanceof String cat && !Set.of("STEAM", "DIESEL", "ELECTRIC", "RAILCAR").contains(cat)) ao.put("category", cat);
            if (u0.get("railway") instanceof String rw && !rw.isBlank()) ao.put("railways", List.of(rw));
            if (u0.get("era") instanceof String era && !era.isBlank()) ao.put("eras", List.of(era));
            if (u0.get("coupler") instanceof String cp) ao.put("coupler", cp);
            if (u0.get("lights") instanceof String lt) {
                Map<String, Object> parsed = parseLighting(lt);
                if (parsed != null) ao.put("lighting", parsed);
            }
            Object lenObj = a.get("setLengthMm") instanceof Number sln ? sln : u0.get("lengthMm");
            if (lenObj instanceof Number ln) ao.put("setLengthMm", round(ln.doubleValue()));
        } else {
            // Option B: expand multi-unit entries into explicit physical unit objects (no count field)
            List<Object> unitsOut = new ArrayList<>();
            double sumLen = 0.0;
            for (Object uo : rawUnits) {
                Map<String, Object> u = (Map<String, Object>) uo;
                int cnt = u.get("count") instanceof Number c ? Math.max(1, c.intValue()) : 1;
                String effKind = u.get("kind") instanceof String uk ? uk : String.valueOf(u0.get("kind"));
                if ("CARSET".equals(effKind)) effKind = "CAR";
                for (int k = 0; k < cnt; k++) {
                    boolean includeMeta = (k == 0);
                    boolean includeDigital = (k == 0) || (!fixedConsist && "LOCO".equals(effKind));
                    Map<String, Object> uExp = exportVehicleUnit(
                            String.valueOf(a.get("name")), u, u0, effKind, includeMeta, includeDigital, roles
                    );
                    if (uExp.get("lengthMm") instanceof Number uLen) sumLen += uLen.doubleValue();
                    unitsOut.add(uExp);
                }
            }
            // Only emit setLengthMm if it differs meaningfully from sum(units[].lengthMm)
            if (a.get("setLengthMm") instanceof Number sl && Math.abs(sl.doubleValue() - sumLen) > 0.5) {
                ao.put("setLengthMm", round(sl.doubleValue()));
            }
            ao.put("units", unitsOut);
        }

        ao.put("src", a.get("src"));

        // Strip removed field provenance entries and rename legacy field paths
        if (a.get("prov") instanceof Map<?, ?> pm && !pm.isEmpty()) {
            Map<String, Object> provOut = new LinkedHashMap<>();
            ((Map<String, Object>) pm).forEach((k, v) -> {
                if ("price".equals(k) || "status".equals(k) || "soldPerUnit".equals(k)) return;
                String mappedKey = k.replace(".digital.iface", ".digital.interface")
                        .replace(".digital.variant", ".digital.decoder");
                if (isUnsplitSet) {
                    if ("units[0].lengthMm".equals(mappedKey)) mappedKey = "setLengthMm";
                    else if (mappedKey.startsWith("units[0].")) mappedKey = mappedKey.substring("units[0].".length());
                }
                String sid = v instanceof Map<?, ?> vm ? String.valueOf(vm.get("src")) : String.valueOf(v);
                provOut.put(mappedKey, sid);
            });
            if (!provOut.isEmpty()) ao.put("prov", provOut);
        }

        if (a.get("certainty") instanceof String cert) ao.put("certainty", cert);
        if (a.get("docs") instanceof List<?> dl && !dl.isEmpty()) ao.put("docs", dl);
        return ao;
    }

    private static final java.util.regex.Pattern P_BR01 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*0?1(?:\\.\\d)?|001\\s*\\d{3}|01\\s*\\d{3})\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR03 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*0?3(?:\\.\\d)?|003\\s*\\d{3}|03\\s*\\d{3})\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR18 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*18\\.[456]|S\\s*3/6)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR23 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*23|023\\s*\\d{3})\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR24 = java.util.regex.Pattern.compile("\\b(BR|Baureihe)\\s*24\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR38 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*38(?:\\.\\d+)?|P\\s*8|038\\s*\\d{3})\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR41 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*41|041\\s*\\d{3}|042\\s*\\d{3})\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR44 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*0?44|(?:BR|Baureihe)\\s*043)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR50 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*0?50|(?:BR|Baureihe)\\s*05[1-3])\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR52 = java.util.regex.Pattern.compile("\\b(BR|Baureihe)\\s*0?52\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR64 = java.util.regex.Pattern.compile("\\b(BR|Baureihe)\\s*64\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR78 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*78|T\\s*18|078\\s*\\d{3})\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR86 = java.util.regex.Pattern.compile("\\b(BR|Baureihe)\\s*0?86\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR89 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*89(?:\\.\\d+)?|T\\s*3)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR92 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*92(?:\\.\\d+)?|T\\s*13)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);

    private static final java.util.regex.Pattern P_BR101 = java.util.regex.Pattern.compile("\\b(BR|Baureihe)\\s*101\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR103 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*103(?:\\.\\d)?|E\\s*03)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR110 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*110(?:\\.\\d)?|E\\s*10|(?:BR|Baureihe)\\s*112(?:\\.\\d)?|(?:BR|Baureihe)\\s*113|(?:BR|Baureihe)\\s*115)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR111 = java.util.regex.Pattern.compile("\\b(BR|Baureihe)\\s*111\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR120 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*120(?:\\.\\d)?|120\\s*\\d{3})\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR132 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*132|(?:BR|Baureihe)\\s*232|Ludmilla)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR140 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*140|E\\s*40|(?:BR|Baureihe)\\s*139)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR141 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*141|E\\s*41)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR143 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*143|(?:BR|Baureihe)\\s*243)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR150 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*150|E\\s*50)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR151 = java.util.regex.Pattern.compile("\\b(BR|Baureihe)\\s*151\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR185 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*185(?:\\.\\d)?|(?:BR|Baureihe)\\s*146(?:\\.\\d)?)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR189 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*189|ES\\s*64\\s*F4)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR193 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*193|Vectron)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_E93 = java.util.regex.Pattern.compile("\\bE\\s*93\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_E94 = java.util.regex.Pattern.compile("\\b(E\\s*94|(?:BR|Baureihe)\\s*194|(?:BR|Baureihe)\\s*254)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);

    private static final java.util.regex.Pattern P_BR218 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*218|218\\s*\\d{3})\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_V90 = java.util.regex.Pattern.compile("\\b(V\\s*90|(?:BR|Baureihe)\\s*290|(?:BR|Baureihe)\\s*294|(?:BR|Baureihe)\\s*295)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_V100 = java.util.regex.Pattern.compile("\\b(V\\s*100|(?:BR|Baureihe)\\s*211|(?:BR|Baureihe)\\s*212|(?:BR|Baureihe)\\s*213|212\\s*\\d{3})\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_V160 = java.util.regex.Pattern.compile("\\b(V\\s*160|(?:BR|Baureihe)\\s*216|(?:BR|Baureihe)\\s*215)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_V180 = java.util.regex.Pattern.compile("\\b(V\\s*180|(?:BR|Baureihe)\\s*118|(?:BR|Baureihe)\\s*228|118\\s*\\d{3})\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_V200 = java.util.regex.Pattern.compile("\\b(V\\s*200(?:\\.\\d)?|(?:BR|Baureihe)\\s*220|(?:BR|Baureihe)\\s*221)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_V60 = java.util.regex.Pattern.compile("\\b(V\\s*60|(?:BR|Baureihe)\\s*260|(?:BR|Baureihe)\\s*261|(?:BR|Baureihe)\\s*360|(?:BR|Baureihe)\\s*362|(?:BR|Baureihe)\\s*363)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_KOEF = java.util.regex.Pattern.compile("\\b(Köf\\s*II|(?:BR|Baureihe)\\s*322|(?:BR|Baureihe)\\s*323)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);

    private static final java.util.regex.Pattern P_RE44 = java.util.regex.Pattern.compile("\\b(Re\\s*4/4\\s*II|Re\\s*420|Re\\s*421)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_RE66 = java.util.regex.Pattern.compile("\\b(Re\\s*6/6|Re\\s*620)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_AE66 = java.util.regex.Pattern.compile("\\b(Ae\\s*6/6|Ae\\s*610)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_RE460 = java.util.regex.Pattern.compile("\\b(Re\\s*460|Re\\s*465)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_CE68 = java.util.regex.Pattern.compile("\\b(Ce\\s*6/8\\s*II|Be\\s*6/8\\s*II)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_RH1044 = java.util.regex.Pattern.compile("\\b(Rh\\s*1044|Rh\\s*1144)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_RH1116 = java.util.regex.Pattern.compile("\\b(Rh\\s*1016|Rh\\s*1116|Rh\\s*1216|(?:BR|Baureihe)\\s*182|Taurus)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_RH2048 = java.util.regex.Pattern.compile("\\bRh\\s*2048\\b", java.util.regex.Pattern.CASE_INSENSITIVE);

    private static final java.util.regex.Pattern P_VT98 = java.util.regex.Pattern.compile("\\b(VT\\s*98|(?:BR|Baureihe)\\s*798)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR515 = java.util.regex.Pattern.compile("\\b(ETA\\s*150|(?:BR|Baureihe)\\s*515)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR411 = java.util.regex.Pattern.compile("\\b(ICE\\s*T|(?:BR|Baureihe)\\s*411|(?:BR|Baureihe)\\s*415)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_BR601 = java.util.regex.Pattern.compile("\\b((?:BR|Baureihe)\\s*601|VT\\s*11\\.5)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_ICE1 = java.util.regex.Pattern.compile("\\b(ICE\\s*1|(?:BR|Baureihe)\\s*401)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_ICE2 = java.util.regex.Pattern.compile("\\b(ICE\\s*2|(?:BR|Baureihe)\\s*402)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final java.util.regex.Pattern P_ICE3 = java.util.regex.Pattern.compile("\\b(ICE\\s*3|(?:BR|Baureihe)\\s*403|(?:BR|Baureihe)\\s*406)\\b", java.util.regex.Pattern.CASE_INSENSITIVE);

    private static String inferArticlePrototypeRef(String artName) {
        if (P_BR601.matcher(artName).find()) return "de-rail:br-601";
        if (P_ICE1.matcher(artName).find()) return "de-rail:ice-1";
        if (P_ICE2.matcher(artName).find()) return "de-rail:ice-2";
        if (P_ICE3.matcher(artName).find()) return "de-rail:ice-3";
        if (P_BR411.matcher(artName).find()) return "de-rail:br-411";
        if (P_BR515.matcher(artName).find()) return "de-rail:br-515";
        if (P_VT98.matcher(artName).find()) return "de-rail:vt-98";
        return null;
    }

    private static String inferPrototypeRef(String name, String kind, String traction, String railway) {
        if (name == null || !"LOCO".equals(kind)) return null;
        boolean isDR = railway != null && railway.equalsIgnoreCase("DR");
        if ("STEAM".equals(traction) || traction == null) {
            if (P_BR01.matcher(name).find()) return "de-rail:br-01";
            if (P_BR03.matcher(name).find()) return "de-rail:br-03";
            if (P_BR18.matcher(name).find()) return "de-rail:br-18";
            if (P_BR23.matcher(name).find()) return "de-rail:br-23";
            if (P_BR24.matcher(name).find()) return "de-rail:br-24";
            if (P_BR38.matcher(name).find()) return "de-rail:br-38";
            if (P_BR41.matcher(name).find()) return "de-rail:br-41";
            if (P_BR44.matcher(name).find()) return "de-rail:br-44";
            if (P_BR50.matcher(name).find()) return "de-rail:br-50";
            if (P_BR52.matcher(name).find()) return "de-rail:br-52";
            if (P_BR64.matcher(name).find()) return "de-rail:br-64";
            if (P_BR78.matcher(name).find()) return "de-rail:br-78";
            if (P_BR86.matcher(name).find()) return "de-rail:br-86";
            if (P_BR89.matcher(name).find()) return "de-rail:br-89";
            if (P_BR92.matcher(name).find()) return "de-rail:br-92";
        }
        if ("ELECTRIC".equals(traction) || traction == null) {
            if (P_RE44.matcher(name).find()) return "ch-at-rail:re-4-4-ii";
            if (P_RE66.matcher(name).find()) return "ch-at-rail:re-6-6";
            if (P_AE66.matcher(name).find()) return "ch-at-rail:ae-6-6";
            if (P_RE460.matcher(name).find()) return "ch-at-rail:re-460";
            if (P_CE68.matcher(name).find()) return "ch-at-rail:ce-6-8-ii";
            if (P_RH1044.matcher(name).find()) return "ch-at-rail:rh-1044";
            if (P_RH1116.matcher(name).find()) return "ch-at-rail:rh-1116";
            if (P_BR101.matcher(name).find()) return "de-rail:br-101";
            if (P_BR103.matcher(name).find()) return "de-rail:br-103";
            if (P_BR110.matcher(name).find()) return "de-rail:br-110";
            if (P_BR111.matcher(name).find()) return "de-rail:br-111";
            if (P_BR120.matcher(name).find()) return "de-rail:br-120";
            if (P_BR140.matcher(name).find()) return "de-rail:br-140";
            if (P_BR141.matcher(name).find()) return "de-rail:br-141";
            if (P_BR143.matcher(name).find()) return "de-rail:br-143";
            if (P_BR150.matcher(name).find()) return "de-rail:br-150";
            if (P_BR151.matcher(name).find()) return "de-rail:br-151";
            if (P_BR185.matcher(name).find()) return "de-rail:br-185";
            if (P_BR189.matcher(name).find()) return "de-rail:br-189";
            if (P_BR193.matcher(name).find()) return "de-rail:br-193";
            if (P_E93.matcher(name).find()) return "de-rail:e-93";
            if (P_E94.matcher(name).find()) return "de-rail:e-94";
        }
        if ("DIESEL".equals(traction) || traction == null) {
            if (P_RH2048.matcher(name).find()) return "ch-at-rail:rh-2048";
            if (P_BR120.matcher(name).find() && "DIESEL".equals(traction)) return "de-rail:br-120-dr";
            if (P_BR132.matcher(name).find()) return "de-rail:br-132";
            if (P_V180.matcher(name).find()) return "de-rail:v-180";
            if (P_BR218.matcher(name).find()) return "de-rail:br-218";
            if (P_V90.matcher(name).find()) return "de-rail:v-90";
            if (P_V100.matcher(name).find()) return "de-rail:v-100";
            if (P_V160.matcher(name).find()) return "de-rail:v-160";
            if (P_V200.matcher(name).find()) return isDR ? "de-rail:br-120-dr" : "de-rail:v-200";
            if (P_V60.matcher(name).find()) return "de-rail:v-60";
            if (P_KOEF.matcher(name).find()) return "de-rail:koef-2";
        }
        return null;
    }

    private static Map<String, Object> parseLighting(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String s = raw.trim();
        String lower = s.toLowerCase(Locale.ROOT);
        Map<String, Object> out = new LinkedHashMap<>();

        if (lower.matches(".*\\bled\\b.*") || lower.contains("led-")) out.put("technology", "LED");
        else if (lower.contains("glühbirne") || lower.contains("glühlampe")) out.put("technology", "BULB");

        if (lower.contains("vierlicht")) out.put("headlights", "QUAD");
        else if (lower.contains("dreilicht") || lower.contains("3-licht")
                || Pattern.compile("3×\\s*weiß").matcher(lower).find()
                || lower.contains("schweizer lichtwechsel")) out.put("headlights", "TRIPLE");
        else if (lower.contains("zweilicht") || lower.contains("2-licht")) out.put("headlights", "DUAL");
        else if (Pattern.compile("einfach(?:es|-)?\\s*spitzen").matcher(lower).find()) out.put("headlights", "SINGLE");
        else if (lower.contains("spitzensignal") || lower.contains("spitzenlicht")
                || Pattern.compile("stirn-?\\s*und\\s*schluss").matcher(lower).find()
                || Pattern.compile("lichtwechsel\\s+weiß/rot").matcher(lower).find()) out.put("headlights", "GENERIC");

        if (Pattern.compile("zwei\\s+rote\\s+schluss|2×\\s*rot").matcher(lower).find()) out.put("rearLights", "DUAL_RED");
        else if (Pattern.compile("ein\\s+rotes\\s+schluss").matcher(lower).find()) out.put("rearLights", "SINGLE_RED");
        else if (Pattern.compile("zwei\\s+weiße\\s+schluss").matcher(lower).find()) out.put("rearLights", "DUAL_WHITE");
        else if (Pattern.compile("ein\\s+weißes\\s+schluss|schweizer\\s+lichtwechsel").matcher(lower).find()) out.put("rearLights", "SINGLE_WHITE");
        else if (Pattern.compile("schlusslicht\\s+eingebaut|schlussbeleuchtung|zugschluss|stirn-?\\s*und\\s*schluss|lichtwechsel\\s+weiß/rot|warmweiß/rot").matcher(lower).find()) out.put("rearLights", "GENERIC");
        else if (Pattern.compile("schlusslicht\\s+nachrüstbar").matcher(lower).find()) out.put("rearLights", "PREPARED");

        if (Pattern.compile("fahrtrichtung\\s+wechselnd|lichtwechsel").matcher(lower).find()) out.put("directional", true);
        if (lower.contains("führerstand")) out.put("cab", "INSTALLED");

        if (Pattern.compile("innenbeleuchtung\\s+eingebaut").matcher(lower).find()) out.put("interior", "INSTALLED");
        else if (Pattern.compile("innenbeleuchtung.*nachrüstbar").matcher(lower).find()) out.put("interior", "PREPARED");
        else if (lower.contains("innenbeleuchtung")) out.put("interior", "INSTALLED");

        List<String> features = new ArrayList<>();
        if (lower.contains("fernlicht")) features.add("HIGH_BEAM");
        if (lower.contains("zugbegegnungslicht")) features.add("PASSING_LIGHT");
        if (lower.contains("triebwerk")) features.add("RUNNING_GEAR");
        if (lower.contains("feuerbüchs")) features.add("FIREBOX");
        if (lower.contains("maschinenraum")) features.add("ENGINE_ROOM");
        if (lower.contains("zugzielanzeige")) features.add("DESTINATION_DISPLAY");
        if (!features.isEmpty()) out.put("features", features);

        return out.isEmpty() ? null : out;
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> exportVehicleUnit(
            String articleName,
            Map<String, Object> u,
            Map<String, Object> base,
            String effectiveKind,
            boolean includeContents,
            boolean includeDigital,
            Map<String, String> roles
    ) {
        Map<String, Object> uo = new LinkedHashMap<>();
        String unitName = u.get("name") instanceof String nm && !nm.isBlank() ? nm : null;
        if (unitName != null) uo.put("name", unitName);
        Object trObj = u.getOrDefault("traction", base.get("traction"));
        String trStr = trObj instanceof String t ? t : null;
        Object rwObj = u.getOrDefault("railway", base.get("railway"));
        String rwStr = rwObj instanceof String r ? r : null;
        String protoRef = inferPrototypeRef(unitName != null ? unitName : articleName, effectiveKind, trStr, rwStr);
        if (protoRef != null) uo.put("prototypeRef", protoRef);
        uo.put("kind", effectiveKind);
        Object cat = u.getOrDefault("category", base.get("category"));
        if (cat instanceof String c && !Set.of("STEAM", "DIESEL", "ELECTRIC", "RAILCAR").contains(c)) uo.put("category", c);
        Object tr = u.getOrDefault("traction", base.get("traction"));
        if (tr instanceof String t) uo.put("traction", t);
        Object rw = u.getOrDefault("railway", base.get("railway"));
        if (rw instanceof String r && !r.isBlank()) uo.put("railways", List.of(r));
        Object era = u.getOrDefault("era", base.get("era"));
        if (era instanceof String e && !e.isBlank()) uo.put("eras", List.of(e));
        Object ln = u.getOrDefault("lengthMm", base.get("lengthMm"));
        if (ln instanceof Number l) uo.put("lengthMm", round(l.doubleValue()));
        Object vm = u.getOrDefault("vmaxKmh", base.get("vmaxKmh"));
        if (vm instanceof Number v && v.intValue() > 0) uo.put("vmaxKmh", v.intValue());
        Object mr = u.getOrDefault("minRadiusMm", base.get("minRadiusMm"));
        if (mr instanceof Number m && m.doubleValue() > 0) uo.put("minRadiusMm", round(m.doubleValue()));
        Object cp = u.getOrDefault("coupler", base.get("coupler"));
        if (cp instanceof String c) uo.put("coupler", c);
        Object lt = u.getOrDefault("lights", base.get("lights"));
        if (lt instanceof String l) {
            Map<String, Object> parsed = parseLighting(l);
            if (parsed != null) uo.put("lighting", parsed);
        }
        if (includeContents && u.get("contents") instanceof List<?> ct && !ct.isEmpty()) uo.put("contents", ct);

        if (includeDigital && u.get("digital") instanceof Map<?, ?> dm && !dm.isEmpty()) {
            Map<String, Object> d = (Map<String, Object>) dm;
            Map<String, Object> digOut = new LinkedHashMap<>();
            String variant = d.get("variant") instanceof String vs ? vs : null;
            if (variant != null) {
                String decoder = switch (variant) {
                    case "ANALOG" -> "NONE";
                    case "INTERFACE" -> "PREPARED";
                    case "DECODER", "DECODER_SOUND" -> "INSTALLED";
                    default -> null;
                };
                if (decoder != null) digOut.put("decoder", decoder);
            }
            if (d.get("iface") instanceof String iface) digOut.put("interface", iface);
            if (d.get("protocols") instanceof List<?> pl && !pl.isEmpty()) digOut.put("protocols", pl);
            if (d.get("sound") instanceof Boolean sound) {
                digOut.put("sound", sound ? "INSTALLED" : "NONE");
            } else if ("DECODER_SOUND".equals(variant)) {
                digOut.put("sound", "INSTALLED");
            } else if ("DECODER".equals(variant)) {
                digOut.put("sound", "NONE");
            }
            if (d.get("functions") instanceof List<?> fl && !fl.isEmpty()) {
                List<Object> fnOut = new ArrayList<>();
                for (int i = 0; i < fl.size(); i++) {
                    Object raw = fl.get(i);
                    if (raw == null) continue;
                    String label = String.valueOf(raw).trim();
                    if (label.isEmpty()) continue;
                    Map<String, Object> fn = new LinkedHashMap<>();
                    fn.put("key", i);
                    fn.put("label", label);
                    fn.put("role", inferFunctionRole(label, roles));
                    fnOut.add(fn);
                }
                if (!fnOut.isEmpty()) digOut.put("functions", fnOut);
            }
            if (!digOut.isEmpty()) uo.put("digital", digOut);
        }
        return uo;
    }

    // Match whole labels only. "Kupplungsgeräusch" must never imply a physical coupler.
    private static String normalizeFunctionLabel(String label) {
        return java.text.Normalizer.normalize(label, java.text.Normalizer.Form.NFC)
                .strip().replaceAll("(?U)\\s+", " ").toLowerCase(Locale.ROOT);
    }

    static Map<String, String> loadFunctionRoles(Path outRoot) throws IOException {
        // Source-file launch also works when exporting into a scratch directory.
        String source = System.getProperty("jdk.launcher.sourcefile");
        Path file = source == null
                ? outRoot.resolve("tools/export-railplanner/function-roles.json")
                : Path.of(source).resolveSibling("function-roles.json");
        if (!(MiniJson.parse(Files.readString(file)) instanceof Map<?, ?> groups)) {
            throw new IOException("Invalid function role dictionary: " + file);
        }
        Map<String, String> roles = new LinkedHashMap<>();
        for (var entry : groups.entrySet()) {
            if (!(entry.getKey() instanceof String role) || !(entry.getValue() instanceof List<?> labels)) {
                throw new IOException("Invalid function role group in " + file);
            }
            for (Object value : labels) {
                if (!(value instanceof String label) || label.isBlank()
                        || roles.putIfAbsent(normalizeFunctionLabel(label), role) != null) {
                    throw new IOException("Invalid or duplicate function label: " + value);
                }
            }
        }
        return Map.copyOf(roles);
    }

    static String inferFunctionRole(String label, Map<String, String> roles) {
        return roles.getOrDefault(normalizeFunctionLabel(label), "OTHER");
    }

    private static double round(double v) {
        if (!Double.isFinite(v)) throw new IllegalArgumentException("Non-finite number: " + v);
        BigDecimal bd = BigDecimal.valueOf(v).setScale(6, RoundingMode.HALF_UP).stripTrailingZeros();
        double r = bd.doubleValue();
        return r == 0.0 ? 0.0 : r;
    }

    private static void writeJson(Path path, Object value) throws IOException {
        Files.createDirectories(path.getParent());
        StringBuilder sb = new StringBuilder();
        writeValue(sb, value, 0);
        sb.append('\n');
        Files.writeString(path, sb.toString(), StandardCharsets.UTF_8);
    }

    private static void writeValue(StringBuilder sb, Object v, int indent) {
        if (v == null) {
            sb.append("null");
        } else if (v instanceof Boolean b) {
            sb.append(b ? "true" : "false");
        } else if (v instanceof Number n) {
            if (n instanceof Integer || n instanceof Long) {
                sb.append(n);
            } else {
                double d = n.doubleValue();
                if (d == Math.rint(d) && Math.abs(d) < 1e15) {
                    long lv = (long) d;
                    sb.append(lv);
                } else {
                    sb.append(BigDecimal.valueOf(d).setScale(6, RoundingMode.HALF_UP).stripTrailingZeros().toPlainString());
                }
            }
        } else if (v instanceof String s) {
            writeString(sb, s);
        } else if (v instanceof List<?> list) {
            if (list.isEmpty()) {
                sb.append("[]");
                return;
            }
            sb.append("[\n");
            for (int i = 0; i < list.size(); i++) {
                appendIndent(sb, indent + 2);
                writeValue(sb, list.get(i), indent + 2);
                if (i + 1 < list.size()) sb.append(',');
                sb.append('\n');
            }
            appendIndent(sb, indent);
            sb.append(']');
        } else if (v instanceof Map<?, ?> map) {
            if (map.isEmpty()) {
                sb.append("{}");
                return;
            }
            sb.append("{\n");
            int i = 0;
            for (Map.Entry<?, ?> e : map.entrySet()) {
                appendIndent(sb, indent + 2);
                writeString(sb, String.valueOf(e.getKey()));
                sb.append(": ");
                writeValue(sb, e.getValue(), indent + 2);
                if (++i < map.size()) sb.append(',');
                sb.append('\n');
            }
            appendIndent(sb, indent);
            sb.append('}');
        } else {
            throw new IllegalArgumentException("Unsupported JSON value type: " + v.getClass());
        }
    }

    private static void writeString(StringBuilder sb, String s) {
        sb.append('"');
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"' -> sb.append("\\\"");
                case '\\' -> sb.append("\\\\");
                case '\b' -> sb.append("\\b");
                case '\f' -> sb.append("\\f");
                case '\n' -> sb.append("\\n");
                case '\r' -> sb.append("\\r");
                case '\t' -> sb.append("\\t");
                default -> {
                    if (c < 0x20) {
                        sb.append(String.format(Locale.ROOT, "\\u%04x", (int) c));
                    } else {
                        sb.append(c);
                    }
                }
            }
        }
        sb.append('"');
    }

    private static void appendIndent(StringBuilder sb, int spaces) {
        for (int i = 0; i < spaces; i++) sb.append(' ');
    }
}
