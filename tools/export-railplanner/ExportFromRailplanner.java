import de.gleisplaner.core.catalog.Catalog;
import de.gleisplaner.core.catalog.ConnectorDef;
import de.gleisplaner.core.catalog.Look;
import de.gleisplaner.core.catalog.PathDef;
import de.gleisplaner.core.catalog.TrackKind;
import de.gleisplaner.core.catalog.TrackType;
import de.gleisplaner.core.catalog.TrackTypeFactory;
import de.gleisplaner.core.catalog.TurntableSpec;
import de.gleisplaner.core.geometry.Segment;
import de.gleisplaner.core.geometry.Vec2;
import de.gleisplaner.core.json.MiniJson;
import de.gleisplaner.core.plan.CustomTrack;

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
import java.util.TreeMap;
import java.util.regex.Pattern;

/**
 * Reproducible exporter from railplanner (track-core) resources and test plans
 * into OpenModelRail (omrail) v0.1 JSON files.
 *
 * Usage:
 *   java -cp <track-core.jar> ExportFromRailplanner.java <railplannerRoot> <openmodelrailRoot>
 */
public final class ExportFromRailplanner {

    private static final String OMRAIL_VERSION = "0.1.0";
    private static final String SCHEMA_BASE = "https://openmodelrail.org/schema/v0.1/";

    private static final List<String> TRACK_CATALOGS = List.of(
            "minitrix-n",
            "minitrix-beton-n",
            "fleischmann-n",
            "fleischmann-piccolo-n",
            "peco-code55-n",
            "peco-code80-n",
            "kato-unitrack-n",
            "maerklin-c-h0"
    );

    private static final List<String> VEHICLE_CATALOGS = List.of(
            "minitrix-n",
            "fleischmann-n",
            "maerklin-h0"
    );

    private static final Set<String> NON_PARAMETRIC_KEYS = Set.of(
            "article", "price", "kind", "name", "group", "hand", "mirror", "note",
            "source", "certainty", "symbol", "look", "flex", "adjust", "bedCut",
            "replaces", "driveIncluded", "noRepeat", "code",
            // Turntable fields live in the dedicated turntable block
            "bridgeLength", "pitDiameter", "outerDiameter", "pitDepth", "stepDeg",
            "minSpacingDeg", "maxExits", "includedExits", "defaultExits",
            "squarePlate", "extensionArticle", "extensionPack",
            // Internal railplanner geometry flags (already captured in canonical geometry)
            "levelEnds", "widen", "scissors", "single", "singleSlip", "double",
            "threeWay", "wye", "staggerSide"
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

        Map<String, Map<String, Map<String, List<String>>>> aliasesByCatalog = loadAliases(resRoot.resolve("import-aliases.tsv"));

        Map<String, Catalog> loadedCatalogs = new LinkedHashMap<>();
        int totalTrackItems = 0;
        for (String id : TRACK_CATALOGS) {
            Path srcPath = resRoot.resolve("catalogs/" + id + ".json");
            String rawJson = Files.readString(srcPath, StandardCharsets.UTF_8);
            Catalog catalog = Catalog.parse(rawJson);
            loadedCatalogs.put(id, catalog);
            @SuppressWarnings("unchecked")
            Map<String, Object> rawRoot = (Map<String, Object>) MiniJson.parse(rawJson);
            Map<String, Object> exported = exportTrackCatalog(catalog, rawRoot, aliasesByCatalog.getOrDefault(id, Map.of()));
            writeJson(outRoot.resolve("data/tracks/" + toOmrailCatalogId(id) + ".omrail.json"), exported);
            totalTrackItems += catalog.types().size();
        }
        System.out.printf("Exported %d track catalogs (%d items).%n", TRACK_CATALOGS.size(), totalTrackItems);

        exportCompatibility(resRoot.resolve("catalogs/compat.json"), outRoot.resolve("data/tracks/compatibility.omrail.json"));
        System.out.println("Exported track compatibility matrix.");

        int totalVehicles = 0;
        Map<String, String> vehicleArticleToId = new LinkedHashMap<>();
        for (String id : VEHICLE_CATALOGS) {
            Path srcPath = resRoot.resolve("vehicles/" + id + ".json");
            String rawJson = Files.readString(srcPath, StandardCharsets.UTF_8);
            @SuppressWarnings("unchecked")
            Map<String, Object> rawRoot = (Map<String, Object>) MiniJson.parse(rawJson);
            Map<String, Object> exported = exportVehicleCatalog(rawRoot, roles);
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> articles = (List<Map<String, Object>>) exported.get("articles");
            for (Map<String, Object> a : articles) {
                vehicleArticleToId.putIfAbsent(String.valueOf(a.get("article")), String.valueOf(a.get("id")));
            }
            totalVehicles += articles.size();
            writeJson(outRoot.resolve("data/vehicles/" + toOmrailCatalogId(id) + ".omrail.json"), exported);
        }
        System.out.printf("Exported %d vehicle catalogs (%d articles).%n", VEHICLE_CATALOGS.size(), totalVehicles);

        exportLayout(
                railplannerRoot.resolve("testplans/05-digital-run-trains.json"),
                outRoot.resolve("data/layouts/demo-digital-oval.omrail.json"),
                "demo-digital-oval",
                List.of("topology", "digital", "rolling-stock", "scenery"),
                loadedCatalogs,
                vehicleArticleToId
        );
        exportLayout(
                railplannerRoot.resolve("testplans/01-track-mixed-custom.json"),
                outRoot.resolve("data/layouts/demo-mixed-tracks.omrail.json"),
                "demo-mixed-tracks",
                List.of("topology"),
                loadedCatalogs,
                vehicleArticleToId
        );
        System.out.println("Exported 2 reference layouts.");
    }

    /** catalogId -> article -> formatKey -> list of legacy/external article codes */
    private static Map<String, Map<String, Map<String, List<String>>>> loadAliases(Path tsvPath) throws IOException {
        Map<String, Map<String, Map<String, List<String>>>> result = new LinkedHashMap<>();
        if (!Files.exists(tsvPath)) return result;
        for (String rawLine : Files.readAllLines(tsvPath, StandardCharsets.UTF_8)) {
            String line = rawLine.trim();
            if (line.isEmpty() || line.startsWith("#")) continue;
            String[] parts = line.split("\t");
            if (parts.length < 4) continue;
            String scope = parts[0].trim();
            if ("anyrail-lib".equals(scope)) continue;
            String catalogId = parts[1].trim();
            String fromCode = parts[2].trim();
            String[] targets = parts[3].split(",");
            String[] formats = "*".equals(scope) ? new String[]{"legacy"} : scope.split(",");
            for (String targetRaw : targets) {
                String target = targetRaw.trim();
                if (target.isEmpty()) continue;
                for (String fmtRaw : formats) {
                    String fmt = fmtRaw.trim();
                    result.computeIfAbsent(catalogId, k -> new LinkedHashMap<>())
                            .computeIfAbsent(target, k -> new LinkedHashMap<>())
                            .computeIfAbsent(fmt, k -> new ArrayList<>());
                    List<String> list = result.get(catalogId).get(target).get(fmt);
                    if (!list.contains(fromCode)) list.add(fromCode);
                }
            }
        }
        return result;
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> exportTrackCatalog(
            Catalog catalog,
            Map<String, Object> rawRoot,
            Map<String, Map<String, List<String>>> catalogAliases
    ) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("$schema", SCHEMA_BASE + "track-system.schema.json");
        out.put("omrail", OMRAIL_VERSION);
        out.put("kind", "track-system");
        String omCatalogId = toOmrailCatalogId(catalog.id());
        out.put("id", omCatalogId);
        out.put("name", catalog.name());
        out.put("lang", "de");
        out.put("license", "CC0-1.0");

        Catalog.Info info = catalog.info();
        if (info != null && info.maker() != null) {
            out.put("maker", info.maker());
        }
        out.put("scale", mapScaleCode(catalog.scale()));
        out.put("scaleRatio", parseScaleRatio(catalog.scale()));
        out.put("gaugeMm", round(catalog.gaugeMm()));
        String powerSystem = "2L-DC";
        if (rawRoot.get("info") instanceof Map<?, ?> rawInfo && "THREE_RAIL".equals(rawInfo.get("conductor"))) {
            powerSystem = "3L-AC";
        }
        out.put("powerSystem", powerSystem);
        if (catalog.trackSpacingMm() > 0) {
            out.put("trackSpacingMm", round(catalog.trackSpacingMm()));
        }
        if (info != null) {
            if (info.profile() != null) out.put("railProfile", info.profile());
            out.put("buildHeightMm", round(info.buildMm()));
            Catalog.Trackbed tb = catalog.trackbed();
            if (tb != null) {
                Map<String, Object> ballast = new LinkedHashMap<>();
                ballast.put("integrated", true);
                if (info.bedMm() != null && info.bedMm() > 0) {
                    ballast.put("heightMm", round(info.bedMm()));
                }
                ballast.put("widthMm", round(tb.widthMm()));
                if (tb.note() != null) ballast.put("note", tb.note());
                out.put("ballast", ballast);
            } else if (info.bedMm() != null) {
                Map<String, Object> ballast = new LinkedHashMap<>();
                ballast.put("integrated", info.bedMm() > 0);
                if (info.bedMm() > 0) ballast.put("heightMm", round(info.bedMm()));
                out.put("ballast", ballast);
            } else {
                Map<String, Object> ballast = new LinkedHashMap<>();
                ballast.put("integrated", false);
                out.put("ballast", ballast);
            }
            if (info.joiner() != null) out.put("joiner", info.joiner());
            if (info.features() != null && !info.features().isEmpty()) {
                out.put("features", info.features());
            }
        }

        if (!catalog.accessories().isEmpty()) {
            Map<String, Object> accOut = new LinkedHashMap<>();
            catalog.accessories().forEach((k, v) -> {
                Map<String, Object> a = new LinkedHashMap<>();
                a.put("article", v.article());
                a.put("name", v.name());
                if (v.pack() > 1) a.put("packSize", v.pack());
                accOut.put(k, a);
            });
            out.put("accessories", accOut);
        }

        Map<String, Map<String, Object>> rawItemsByArticle = new LinkedHashMap<>();
        List<Object> rawItems = (List<Object>) rawRoot.get("items");
        for (Object o : rawItems) {
            Map<String, Object> it = (Map<String, Object>) o;
            rawItemsByArticle.put((String) it.get("article"), it);
        }

        Set<String> usedSourceTypes = new LinkedHashSet<>();
        if (info != null && info.sources() != null) {
            for (Catalog.SourceNote sn : info.sources()) {
                usedSourceTypes.add(sn.source());
            }
        }
        for (TrackType tt : catalog.types()) {
            Catalog.Provenance prov = catalog.provenance(tt.article());
            if (prov != null) usedSourceTypes.add(prov.source());
        }

        Map<String, Object> sources = new LinkedHashMap<>();
        for (String st : usedSourceTypes) {
            sources.put(sourceIdForType(st), buildTrackSourceEntry(st));
        }
        if (!sources.isEmpty()) {
            out.put("sources", sources);
        }

        List<Object> itemsOut = new ArrayList<>();
        for (TrackType tt : catalog.types()) {
            Map<String, Object> rawItem = rawItemsByArticle.get(tt.article());
            itemsOut.add(exportTrackItem(
                    omCatalogId,
                    tt,
                    rawItem,
                    catalog.provenance(tt.article()),
                    catalog.flex(tt.article()),
                    catalog.adjust(tt.article()),
                    catalog.bedCut(tt.article()),
                    catalog.code(tt.article()),
                    catalog.driveIncluded(tt.article()),
                    catalog.noRepeat(tt.article()),
                    catalogAliases.get(tt.article())
            ));
        }
        out.put("items", itemsOut);
        return out;
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> exportTrackItem(
            String catalogId,
            TrackType tt,
            Map<String, Object> rawItem,
            Catalog.Provenance prov,
            Catalog.FlexSpec flex,
            Catalog.AdjustSpec adjust,
            Catalog.BedCut bedCut,
            String code,
            boolean driveIncluded,
            boolean noRepeat,
            Map<String, List<String>> itemAliases
    ) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("id", catalogId + ":" + tt.article());
        item.put("article", tt.article());
        item.put("name", tt.name());
        item.put("kind", mapTrackKind(tt.kind(), rawItem));
        if (tt.hand() != null) item.put("hand", tt.hand());
        if (tt.mirror() != null && !tt.mirror().isBlank()) item.put("mirrorRef", catalogId + ":" + tt.mirror());

        if (rawItem != null) {
            Map<String, Object> parametric = extractParametric(rawItem);
            if (!parametric.isEmpty()) item.put("parametric", parametric);
        }

        item.put("geometry", buildTrackGeometry(tt));

        if (flex != null) {
            Map<String, Object> f = new LinkedHashMap<>();
            f.put("pieceLengthMm", round(flex.pieceLengthMm()));
            f.put("minRadiusMm", round(flex.minRadiusMm()));
            item.put("flex", f);
        }
        if (adjust != null) {
            Map<String, Object> a = new LinkedHashMap<>();
            a.put("minLengthMm", round(adjust.minMm()));
            a.put("maxLengthMm", round(adjust.maxMm()));
            item.put("adjustable", a);
        }
        if (tt.turntable() != null) {
            item.put("turntable", buildTurntable(tt.turntable()));
        }
        if (bedCut != null) {
            Map<String, Object> bc = new LinkedHashMap<>();
            bc.put("side", bedCut.side());
            if (Double.isFinite(bedCut.lengthMm())) bc.put("lengthMm", round(bedCut.lengthMm()));
            item.put("bedCut", bc);
        }

        Map<String, Object> electric = buildElectricSpec(tt, driveIncluded);
        if (!electric.isEmpty()) item.put("electric", electric);

        if (tt.look() != null) {
            item.put("structure", buildStructureSpec(tt.look()));
        }

        Map<String, Object> extRefs = new LinkedHashMap<>();
        if (code != null && !code.isBlank()) extRefs.put("manufacturerCode", code);
        if (rawItem != null && rawItem.get("replaces") instanceof List<?> replaces && !replaces.isEmpty()) {
            List<String> list = new ArrayList<>();
            for (Object r : replaces) list.add(String.valueOf(r));
            extRefs.put("replaces", list);
        }
        if (itemAliases != null && !itemAliases.isEmpty()) {
            itemAliases.forEach((fmt, codes) -> {
                if (codes.size() == 1) extRefs.put(fmt, codes.get(0));
                else extRefs.put(fmt, codes);
            });
        }
        if (!extRefs.isEmpty()) item.put("externalRefs", extRefs);

        if (prov != null) {
            item.put("src", sourceIdForType(prov.source()));
            item.put("certainty", prov.certainty());
        }
        String cleanedNote = sanitizeTrackNote(tt.note());
        if (cleanedNote != null && !cleanedNote.isBlank()) item.put("note", cleanedNote);
        return item;
    }

    private static String mapTrackKind(TrackKind kind, Map<String, Object> rawItem) {
        if (kind == TrackKind.TURNOUT && rawItem != null && Boolean.TRUE.equals(rawItem.get("threeWay"))) {
            return "THREE_WAY";
        }
        return kind.name();
    }

    private static Map<String, Object> extractParametric(Map<String, Object> rawItem) {
        Map<String, Object> p = new LinkedHashMap<>();
        rawItem.forEach((k, v) -> {
            if (NON_PARAMETRIC_KEYS.contains(k)) return;
            if (v instanceof Number n) {
                p.put(renameParamKey(k), round(n.doubleValue()));
            }
        });
        return p;
    }

    private static String renameParamKey(String key) {
        return switch (key) {
            case "length" -> "lengthMm";
            case "length2" -> "length2Mm";
            case "radius" -> "radiusMm";
            case "radius2" -> "radius2Mm";
            case "outerRadius" -> "outerRadiusMm";
            case "innerRadius" -> "innerRadiusMm";
            case "leftRadius" -> "leftRadiusMm";
            case "rightRadius" -> "rightRadiusMm";
            case "slipRadius" -> "slipRadiusMm";
            case "spacing" -> "trackSpacingMm";
            case "angle" -> "angleDeg";
            case "angle2" -> "angle2Deg";
            case "outerAngle" -> "outerAngleDeg";
            case "outerStraight" -> "outerStraightMm";
            case "innerAngle" -> "innerAngleDeg";
            case "leftAngle" -> "leftAngleDeg";
            case "rightAngle" -> "rightAngleDeg";
            case "branchExtension" -> "branchExtensionMm";
            case "innerStraight" -> "innerStraightMm";
            case "bridgeLength" -> "bridgeLengthMm";
            case "pitDiameter" -> "pitDiameterMm";
            case "outerDiameter" -> "outerDiameterMm";
            case "pitDepth" -> "pitDepthMm";
            case "crossAt" -> "crossAtMm";
            case "crossAt2" -> "crossAt2Mm";
            case "stagger" -> "staggerMm";
            default -> key;
        };
    }

    private static Map<String, Object> buildTrackGeometry(TrackType tt) {
        Map<String, Object> geo = new LinkedHashMap<>();
        List<Object> ports = new ArrayList<>();
        for (ConnectorDef c : tt.connectors()) {
            Map<String, Object> p = new LinkedHashMap<>();
            p.put("id", c.id());
            p.put("x", round(c.pos().x()));
            p.put("y", round(c.pos().y()));
            p.put("headingDeg", round(c.dirDeg()));
            ports.add(p);
        }
        geo.put("ports", ports);

        List<Object> paths = new ArrayList<>();
        int idx = 0;
        for (PathDef pd : tt.paths()) {
            Map<String, Object> p = new LinkedHashMap<>();
            p.put("id", "p" + idx++);
            p.put("from", pd.from());
            p.put("to", pd.to());
            p.put("lengthMm", round(pd.length()));
            List<Object> segs = new ArrayList<>();
            for (Segment seg : pd.segments()) {
                segs.add(exportSegment(seg));
            }
            p.put("segments", segs);
            paths.add(p);
        }
        geo.put("paths", paths);

        List<Object> states = buildTrackStates(tt);
        if (!states.isEmpty()) {
            geo.put("states", states);
        }
        return geo;
    }

    private static List<Object> buildTrackStates(TrackType tt) {
        List<Object> states = new ArrayList<>();
        int n = tt.paths().size();
        if (tt.kind() == TrackKind.TURNOUT && n >= 2) {
            if (n == 2) {
                states.add(stateObj("straight", "Straight / Main", List.of("p0")));
                states.add(stateObj("diverging", "Diverging / Branch", List.of("p1")));
            } else {
                for (int i = 0; i < n; i++) {
                    PathDef pd = tt.paths().get(i);
                    states.add(stateObj("path-" + i, pd.from() + " to " + pd.to(), List.of("p" + i)));
                }
            }
        } else if (tt.kind() == TrackKind.DOUBLE_SLIP && n == 4) {
            states.add(stateObj("straight", "Straight (both routes)", List.of("p0", "p1")));
            states.add(stateObj("curved", "Diverging (both slip routes)", List.of("p2", "p3")));
            for (int i = 0; i < n; i++) {
                PathDef pd = tt.paths().get(i);
                states.add(stateObj(pd.from() + "-" + pd.to(), pd.from() + " to " + pd.to(), List.of("p" + i)));
            }
        }
        return states;
    }

    private static Map<String, Object> stateObj(String id, String name, List<String> activePaths) {
        Map<String, Object> s = new LinkedHashMap<>();
        s.put("id", id);
        s.put("name", name);
        s.put("activePaths", activePaths);
        return s;
    }

    private static Map<String, Object> exportSegment(Segment seg) {
        Map<String, Object> s = new LinkedHashMap<>();
        if (seg instanceof Segment.Line l) {
            s.put("type", "line");
            s.put("start", vec2(l.start()));
            s.put("end", vec2(l.end()));
        } else if (seg instanceof Segment.Arc a) {
            s.put("type", "arc");
            s.put("center", vec2(a.center()));
            s.put("radiusMm", round(a.radius()));
            s.put("startDeg", round(a.startDeg()));
            s.put("sweepDeg", round(a.sweepDeg()));
        } else {
            throw new IllegalArgumentException("Unsupported segment type: " + seg.getClass());
        }
        return s;
    }

    private static Map<String, Object> vec2(Vec2 v) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("x", round(v.x()));
        m.put("y", round(v.y()));
        return m;
    }

    private static Map<String, Object> buildTurntable(TurntableSpec ts) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("bridgeLengthMm", round(ts.bridgeLengthMm()));
        m.put("pitDiameterMm", round(ts.pitDiameterMm()));
        m.put("outerDiameterMm", round(ts.outerDiameterMm()));
        m.put("pitDepthMm", round(ts.pitDepthMm()));
        m.put("stepDeg", round(ts.stepDeg()));
        m.put("minSpacingDeg", round(ts.minSpacingDeg()));
        m.put("maxExits", ts.maxExits());
        m.put("includedExits", ts.includedExits());
        List<Object> defaults = new ArrayList<>();
        for (Double d : ts.defaultExitsDeg()) defaults.add(round(d));
        m.put("defaultExitsDeg", defaults);
        m.put("squarePlate", ts.squarePlate());
        if (ts.extensionArticle() != null && !ts.extensionArticle().isBlank()) {
            m.put("extensionArticle", ts.extensionArticle());
            m.put("extensionPack", ts.extensionPack());
        }
        return m;
    }

    private static Map<String, Object> buildElectricSpec(TrackType tt, boolean driveIncluded) {
        Map<String, Object> e = new LinkedHashMap<>();
        if (tt.note() != null && tt.note().toLowerCase(Locale.ROOT).contains("polarisiert")) {
            e.put("frogType", "POLARIZED");
        }
        if (driveIncluded) {
            e.put("drive", "INSTALLED");
        }
        if (tt.kind() == TrackKind.TURNOUT) {
            e.put("driveAddresses", tt.paths().size() > 2 ? 2 : 1);
        } else if (tt.kind() == TrackKind.DOUBLE_SLIP) {
            e.put("driveAddresses", 2);
        }
        if (tt.symbol() != null) {
            String sym = switch (tt.symbol().toLowerCase(Locale.ROOT)) {
                case "feeder" -> "FEEDER";
                case "isolator" -> "ISOLATOR";
                case "uncoupler" -> "UNCOUPLER";
                case "contact" -> "CONTACT";
                case "sensor" -> "SENSOR";
                default -> null;
            };
            if (sym != null) e.put("function", sym);
        }
        return e;
    }

    private static Map<String, Object> buildStructureSpec(Look look) {
        Map<String, Object> s = new LinkedHashMap<>();
        s.put("kind", look.kind());
        if (look.color() != null) s.put("colorHex", look.color());
        if (look.road() != null) s.put("roadWidthMm", round(look.road()));
        if (look.barriers() != null) s.put("barriers", look.barriers());
        return s;
    }

    private static String sourceIdForType(String sourceType) {
        return "src-" + sourceType.toLowerCase(Locale.ROOT).replace('_', '-');
    }

    private static Map<String, Object> buildTrackSourceEntry(String sourceType) {
        Map<String, Object> s = new LinkedHashMap<>();
        s.put("type", sourceType);
        String title = switch (sourceType) {
            case "MANUFACTURER" -> "Manufacturer catalog / technical specification";
            case "DEALER" -> "Retailer / dealer specification";
            case "FORUM" -> "Model railway community forum report";
            case "DERIVED" -> "Derived geometrically from manufacturer dimensions";
            case "ASSUMED" -> "Assumed / approximated value (needs verification)";
            default -> "Other reference source";
        };
        s.put("title", title);
        return s;
    }

    @SuppressWarnings("unchecked")
    private static void exportCompatibility(Path srcPath, Path dstPath) throws IOException {
        Map<String, Object> raw = (Map<String, Object>) MiniJson.parse(Files.readString(srcPath, StandardCharsets.UTF_8));
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("$schema", SCHEMA_BASE + "compatibility.schema.json");
        out.put("omrail", OMRAIL_VERSION);
        out.put("kind", "track-compatibility");
        out.put("id", "n-compatibility");
        out.put("lang", "de");
        out.put("license", "CC0-1.0");
        out.put("note", "Verträglichkeit je Katalogpaar (gilt in beide Richtungen). compatibility: DIRECT = Standard-Schienenverbinder, ADAPTER = Übergangsgleis bzw. -verbinder nötig, INCOMPATIBLE = nicht mischbar. Höhenunterschied ergibt sich aus buildHeightMm.");

        List<Object> pairsOut = new ArrayList<>();
        for (Object o : (List<Object>) raw.get("pairs")) {
            Map<String, Object> p = (Map<String, Object>) o;
            Map<String, Object> po = new LinkedHashMap<>();
            po.put("systemA", toOmrailCatalogId(String.valueOf(p.get("a"))));
            po.put("systemB", toOmrailCatalogId(String.valueOf(p.get("b"))));
            String kind = String.valueOf(p.get("kind")).toLowerCase(Locale.ROOT);
            po.put("compatibility", switch (kind) {
                case "direct" -> "DIRECT";
                case "adapter" -> "ADAPTER";
                case "none" -> "INCOMPATIBLE";
                default -> throw new IllegalArgumentException("Unknown compatibility kind: " + kind);
            });
            if (p.get("adapter") instanceof String adapter && !adapter.isBlank()) {
                po.put("adapterNote", adapter);
            }
            if (p.get("note") instanceof String pNote && !pNote.isBlank()) {
                po.put("note", pNote);
            }
            pairsOut.add(po);
        }
        out.put("pairs", pairsOut);
        writeJson(dstPath, out);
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

    @SuppressWarnings("unchecked")
    private static void exportLayout(
            Path planPath,
            Path dstPath,
            String layoutId,
            List<String> profiles,
            Map<String, Catalog> loadedCatalogs,
            Map<String, String> vehicleArticleToId
    ) throws IOException {
        Map<String, Object> plan = (Map<String, Object>) MiniJson.parse(Files.readString(planPath, StandardCharsets.UTF_8));
        Map<String, Object> info = plan.get("info") instanceof Map<?, ?> im ? (Map<String, Object>) im : Map.of();

        List<String> catalogRefs = new ArrayList<>();
        if (plan.get("catalogs") instanceof List<?> cl && !cl.isEmpty()) {
            for (Object c : cl) catalogRefs.add(String.valueOf(c));
        } else if (plan.get("catalogId") instanceof String cid) {
            catalogRefs.add(cid);
        }

        List<Catalog> usedCatalogs = new ArrayList<>();
        for (String cid : catalogRefs) {
            Catalog c = loadedCatalogs.get(cid);
            if (c != null) usedCatalogs.add(c);
        }
        Catalog merged = usedCatalogs.isEmpty() ? null : Catalog.merge(usedCatalogs);

        // Export custom tracks
        List<Object> customTracksOut = new ArrayList<>();
        Set<String> customArticles = new LinkedHashSet<>();
        if (plan.get("custom") instanceof List<?> customList && !customList.isEmpty()) {
            for (Object co : customList) {
                Map<String, Object> cm = (Map<String, Object>) co;
                CustomTrack ct = new CustomTrack(
                        (String) cm.get("id"),
                        (String) cm.get("kind"),
                        (String) cm.get("name"),
                        numOrNull(cm.get("length")),
                        numOrNull(cm.get("radius")),
                        numOrNull(cm.get("angle")),
                        numOrNull(cm.get("branchExtension")),
                        numOrNull(cm.get("bedWidth")),
                        numOrNull(cm.get("bedHeight")),
                        numOrNull(cm.get("railHeight")),
                        numOrNull(cm.get("radius2")),
                        numOrNull(cm.get("angle2")),
                        numOrNull(cm.get("length2")),
                        numOrNull(cm.get("crossAt")),
                        numOrNull(cm.get("crossAt2")),
                        numOrNull(cm.get("stagger")),
                        numOrNull(cm.get("pitDiameter")),
                        numOrNull(cm.get("outerDiameter")),
                        numOrNull(cm.get("stepDeg")),
                        numOrNull(cm.get("pitDepth"))
                );
                for (Map<String, Object> itemMap : ct.catalogItems()) {
                    TrackType tt = TrackTypeFactory.create(itemMap);
                    customArticles.add(tt.article());
                    customTracksOut.add(exportTrackItem(
                            "custom", tt, itemMap, null, null, null, null, null, false, false, null
                    ));
                }
            }
        }

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("$schema", SCHEMA_BASE + "layout.schema.json");
        out.put("omrail", OMRAIL_VERSION);
        out.put("kind", "layout");
        out.put("id", layoutId);
        out.put("name", info.get("name") instanceof String n ? n : layoutId);
        if (info.get("description") instanceof String d && !d.isBlank()) out.put("description", d);
        out.put("lang", "de");
        out.put("license", "CC0-1.0");
        Map<String, Object> createdBy = new LinkedHashMap<>();
        createdBy.put("app", "railplanner");
        createdBy.put("version", "0.44.0");
        out.put("createdBy", createdBy);
        out.put("scale", "N");
        out.put("scaleRatio", 160);
        out.put("gaugeMm", 9.0);
        out.put("powerSystem", "2L-DC");
        List<Object> catRefsOut = new ArrayList<>();
        for (String cid : catalogRefs) {
            Map<String, Object> cr = new LinkedHashMap<>();
            cr.put("id", toOmrailCatalogId(cid));
            cr.put("revision", "2026.12.1");
            catRefsOut.add(cr);
        }
        out.put("catalogRefs", catRefsOut);
        Map<String, Object> profilesOut = new LinkedHashMap<>();
        profilesOut.put("required", List.of("topology"));
        List<String> optProfiles = new ArrayList<>();
        for (String p : profiles) if (!"topology".equals(p)) optProfiles.add(p);
        if (!optProfiles.isEmpty()) profilesOut.put("optional", optProfiles);
        out.put("profiles", profilesOut);

        if (plan.get("board") instanceof Map<?, ?> bm) {
            Map<String, Object> boardOut = new LinkedHashMap<>();
            if (bm.get("x") instanceof Number x) boardOut.put("xMm", round(x.doubleValue()));
            if (bm.get("y") instanceof Number y) boardOut.put("yMm", round(y.doubleValue()));
            if (bm.get("width") instanceof Number w) boardOut.put("widthMm", round(w.doubleValue()));
            if (bm.get("depth") instanceof Number d) boardOut.put("depthMm", round(d.doubleValue()));
            if (bm.get("outline") instanceof List<?> outline && !outline.isEmpty()) {
                boardOut.put("outline", outline);
            }
            out.put("board", boardOut);
        }
        if (plan.get("levels") instanceof List<?> lv && !lv.isEmpty()) {
            List<Object> levelsOut = new ArrayList<>();
            for (Object lo : lv) {
                Map<String, Object> lm = (Map<String, Object>) lo;
                Map<String, Object> loOut = new LinkedHashMap<>();
                if (lm.get("id") instanceof String lid) loOut.put("id", lid);
                loOut.put("name", lm.get("name"));
                loOut.put("heightMm", round(((Number) lm.get("heightMm")).doubleValue()));
                levelsOut.add(loOut);
            }
            out.put("levels", levelsOut);
        }
        if (plan.get("groups") instanceof List<?> grps && !grps.isEmpty()) {
            List<Object> groupsOut = new ArrayList<>();
            for (Object go : grps) {
                Map<String, Object> gm = (Map<String, Object>) go;
                Map<String, Object> gOut = new LinkedHashMap<>();
                gOut.put("id", gm.get("id"));
                gOut.put("name", gm.get("name"));
                if (gm.get("color") instanceof String c && c.matches("#[0-9a-fA-F]{6}")) {
                    gOut.put("colorHex", c.toLowerCase(Locale.ROOT));
                }
                List<String> tids = new ArrayList<>();
                if (gm.get("trackIds") instanceof List<?> rawTids) {
                    for (Object tid : rawTids) {
                        if (tid != null && !String.valueOf(tid).isBlank()) tids.add(String.valueOf(tid));
                    }
                }
                gOut.put("trackIds", tids);
                groupsOut.add(gOut);
            }
            out.put("groups", groupsOut);
        }
        if (!customTracksOut.isEmpty()) {
            out.put("customTracks", customTracksOut);
        }

        List<Object> tracksOut = new ArrayList<>();
        Map<String, double[]> trackPos = new LinkedHashMap<>();
        for (Object to : (List<Object>) plan.get("tracks")) {
            Map<String, Object> t = (Map<String, Object>) to;
            String tid = String.valueOf(t.get("id"));
            String art = String.valueOf(t.get("article"));
            double tx = ((Number) t.get("x")).doubleValue();
            double ty = ((Number) t.get("y")).doubleValue();
            double trot = ((Number) t.get("rotDeg")).doubleValue();
            trackPos.put(tid, new double[]{tx, ty});
            String trackRef;
            if (customArticles.contains(art)) {
                trackRef = "custom:" + art;
            } else if (merged != null) {
                trackRef = toOmrailCatalogId(merged.sourceOf(art).id()) + ":" + art;
            } else {
                trackRef = toOmrailCatalogId(catalogRefs.get(0)) + ":" + art;
            }
            Map<String, Object> pt = new LinkedHashMap<>();
            pt.put("id", tid);
            pt.put("trackRef", trackRef);
            Map<String, Object> pose = new LinkedHashMap<>();
            pose.put("x", round(tx));
            pose.put("y", round(ty));
            pose.put("headingDeg", round(trot));
            pt.put("pose", pose);
            Double bend = t.get("bendDeg") instanceof Number bn && Math.abs(bn.doubleValue()) > 1e-9 ? bn.doubleValue() : null;
            Double len = t.get("lengthMm") instanceof Number ln && ln.doubleValue() > 0 ? ln.doubleValue() : null;
            List<de.gleisplaner.core.plan.PlacedTrack.FlexPt> flexPts = null;
            Double flexEnd = t.get("endDeg") instanceof Number ed ? ed.doubleValue() : null;
            if (t.get("points") instanceof List<?> pts && !pts.isEmpty()) {
                flexPts = new ArrayList<>();
                for (Object pto : pts) {
                    Map<String, Object> pm = (Map<String, Object>) pto;
                    double px = ((Number) pm.get("x")).doubleValue();
                    double py = ((Number) pm.get("y")).doubleValue();
                    flexPts.add(new de.gleisplaner.core.plan.PlacedTrack.FlexPt(px, py));
                }
            }
            // Emit exact resolved line/arc segments for flex, bent, or adjustable tracks (single canonical override)
            if (merged != null && !customArticles.contains(art) && (flexPts != null || bend != null || len != null)) {
                try {
                    de.gleisplaner.core.plan.PlacedTrack coreTrack = new de.gleisplaner.core.plan.PlacedTrack(
                            tid, art, tx, ty, trot, bend, null, flexPts, flexEnd, null, null, null, len
                    );
                    TrackType resolved = merged.typeOf(coreTrack);
                    if (!resolved.paths().isEmpty()) {
                        List<Object> segsOut = new ArrayList<>();
                        for (Segment seg : resolved.paths().getFirst().segments()) {
                            segsOut.add(exportSegment(seg));
                        }
                        if (!segsOut.isEmpty()) pt.put("segments", segsOut);
                    }
                } catch (RuntimeException ignored) {
                }
            }
            tracksOut.add(pt);
        }
        out.put("tracks", tracksOut);

        if (plan.get("connections") instanceof List<?> conns && !conns.isEmpty()) {
            List<Object> connsOut = new ArrayList<>();
            for (Object co : conns) {
                Map<String, Object> cm = (Map<String, Object>) co;
                Map<String, Object> c = new LinkedHashMap<>();
                c.put("a", exportTrackEnd((Map<String, Object>) cm.get("a")));
                c.put("b", exportTrackEnd((Map<String, Object>) cm.get("b")));
                connsOut.add(c);
            }
            out.put("connections", connsOut);
        }

        if (plan.get("heightPoints") instanceof List<?> hps && !hps.isEmpty()) {
            List<Object> hpOut = new ArrayList<>();
            for (Object hpo : hps) {
                Map<String, Object> hm = (Map<String, Object>) hpo;
                Map<String, Object> h = new LinkedHashMap<>();
                h.put("trackId", hm.get("trackId"));
                if (hm.get("z") instanceof Number z) h.put("heightMm", round(z.doubleValue()));
                else if (hm.get("heightMm") instanceof Number z2) h.put("heightMm", round(z2.doubleValue()));
                if (hm.get("s") instanceof Number s) h.put("offsetMm", round(s.doubleValue()));
                if (hm.get("path") instanceof Number p) h.put("pathId", "p" + p.intValue());
                hpOut.add(h);
            }
            out.put("heightPoints", hpOut);
        }

        // Map trackId -> blockId while exporting digital layer so schedules can reference blockId cleanly
        Map<String, String> trackToBlock = new LinkedHashMap<>();
        if (profiles.contains("digital") && plan.get("digital") instanceof Map<?, ?> dm) {
            List<Map<String, Object>> connsList = plan.get("connections") instanceof List<?> cl
                    ? (List<Map<String, Object>>) cl : List.of();
            out.put("digital", exportDigitalLayer((Map<String, Object>) dm, connsList, trackToBlock));
        }

        Map<String, Map<String, Object>> buildingById = new LinkedHashMap<>();
        if (plan.get("buildings") instanceof List<?> rawBlds) {
            for (Object bo : rawBlds) {
                Map<String, Object> bm = (Map<String, Object>) bo;
                buildingById.put(String.valueOf(bm.get("id")), bm);
            }
        }

        if (profiles.contains("rolling-stock") && plan.get("trains") instanceof List<?> trs && !trs.isEmpty()) {
            List<Object> trainsOut = new ArrayList<>();
            for (Object tro : trs) {
                Map<String, Object> tm = (Map<String, Object>) tro;
                Map<String, Object> tr = new LinkedHashMap<>();
                tr.put("id", tm.get("id"));
                tr.put("name", tm.get("name"));
                if (tm.get("dccAddress") instanceof Number addr) tr.put("dccAddress", addr.intValue());
                Set<Integer> flippedSet = new java.util.HashSet<>();
                if (tm.get("flipped") instanceof List<?> fl) {
                    for (Object fx : fl) {
                        if (fx instanceof Number fn) flippedSet.add(fn.intValue());
                    }
                }
                List<Map<String, Object>> resolvedVehicles = new ArrayList<>();
                List<?> rawVehs = (List<?>) tm.get("vehicles");
                for (int vi = 0; vi < rawVehs.size(); vi++) {
                    String rawRef = String.valueOf(rawVehs.get(vi));
                    int slash = rawRef.indexOf('/');
                    String baseArt = slash < 0 ? rawRef : rawRef.substring(0, slash);
                    String gid = vehicleArticleToId.get(baseArt);
                    Map<String, Object> tv = new LinkedHashMap<>();
                    tv.put("ref", gid != null ? gid : rawRef);
                    if (flippedSet.contains(vi)) tv.put("reversed", true);
                    resolvedVehicles.add(tv);
                }
                tr.put("vehicles", resolvedVehicles);
                if (tm.get("schedule") instanceof Map<?, ?> schedRaw) {
                    tr.put("schedule", exportSchedule((Map<String, Object>) schedRaw, buildingById, trackPos, trackToBlock));
                }
                trainsOut.add(tr);
            }
            out.put("trains", trainsOut);
        }

        if (profiles.contains("scenery") && !buildingById.isEmpty()) {
            List<Object> buildingsOut = new ArrayList<>();
            for (Map<String, Object> bm : buildingById.values()) {
                Map<String, Object> b = new LinkedHashMap<>();
                b.put("id", bm.get("id"));
                if (bm.get("name") instanceof String n) b.put("name", n);
                if (bm.get("kind") instanceof String k) b.put("kind", k);
                if (bm.get("points") instanceof List<?> pts) b.put("footprint", pts);
                if (bm.get("heightMm") instanceof Number h) b.put("heightMm", round(h.doubleValue()));
                if (bm.get("station") instanceof String st) b.put("station", st);
                buildingsOut.add(b);
            }
            Map<String, Object> scenery = new LinkedHashMap<>();
            scenery.put("buildings", buildingsOut);
            out.put("scenery", scenery);
        }

        writeJson(dstPath, out);
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> exportSchedule(
            Map<String, Object> raw,
            Map<String, Map<String, Object>> buildingById,
            Map<String, double[]> trackPos,
            Map<String, String> trackToBlock
    ) {
        Map<String, Object> s = new LinkedHashMap<>();
        String mode = raw.get("end") instanceof String e ? e : "STOP";
        s.put("mode", mode);
        if (raw.get("autoSwitches") instanceof Boolean asw) s.put("autoSwitches", asw);
        if (raw.get("allowReverse") instanceof Boolean rev) s.put("allowReverse", rev);
        List<Object> stopsOut = new ArrayList<>();
        if (raw.get("stops") instanceof List<?> rawStops) {
            for (Object so : rawStops) {
                Map<String, Object> sm = (Map<String, Object>) so;
                Map<String, Object> st = new LinkedHashMap<>();
                String bid = sm.get("buildingId") instanceof String b ? b : null;
                Map<String, Object> bldg = bid != null ? buildingById.get(bid) : null;
                String nearestTrack = findNearestTrack(bldg, trackPos);
                String blockId = nearestTrack != null ? trackToBlock.get(nearestTrack) : null;
                if (blockId != null) {
                    st.put("blockId", blockId);
                    if (nearestTrack != null) st.put("trackId", nearestTrack);
                } else if (nearestTrack != null) {
                    st.put("trackId", nearestTrack);
                }
                if (bldg != null && bldg.get("name") instanceof String bName) st.put("name", bName);
                if (sm.get("dwellSeconds") instanceof Number dw) st.put("dwellSeconds", dw.intValue());
                if (sm.get("speedPercent") instanceof Number sp) st.put("speedPercent", sp.intValue());
                if (st.containsKey("blockId") || st.containsKey("trackId")) {
                    stopsOut.add(st);
                }
            }
        }
        s.put("stops", stopsOut);
        return s;
    }

    @SuppressWarnings("unchecked")
    private static String findNearestTrack(Map<String, Object> bldg, Map<String, double[]> trackPos) {
        if (bldg == null || !(bldg.get("points") instanceof List<?> pts) || pts.isEmpty()) return null;
        double cx = 0, cy = 0;
        for (Object po : pts) {
            Map<String, Object> p = (Map<String, Object>) po;
            cx += ((Number) p.get("x")).doubleValue();
            cy += ((Number) p.get("y")).doubleValue();
        }
        cx /= pts.size();
        cy /= pts.size();
        String best = null;
        double bestD2 = Double.POSITIVE_INFINITY;
        for (Map.Entry<String, double[]> e : trackPos.entrySet()) {
            double dx = e.getValue()[0] - cx;
            double dy = e.getValue()[1] - cy;
            double d2 = dx * dx + dy * dy;
            if (d2 < bestD2) {
                bestD2 = d2;
                best = e.getKey();
            }
        }
        return best;
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> exportDigitalLayer(
            Map<String, Object> dm,
            List<Map<String, Object>> connections,
            Map<String, String> trackToBlock
    ) {
        Map<String, Object> out = new LinkedHashMap<>();
        Set<String> singleKeys = new LinkedHashSet<>();
        if (dm.get("singles") instanceof List<?> singles) {
            for (Object so : singles) {
                singleKeys.add(jointKey((Map<String, Object>) so));
            }
        }
        Set<String> isolatedKeys = new LinkedHashSet<>();
        if (dm.get("isolations") instanceof List<?> isos && !isos.isEmpty()) {
            List<Object> isosOut = new ArrayList<>();
            for (Object io : isos) {
                Map<String, Object> jm = (Map<String, Object>) io;
                String jk = jointKey(jm);
                isolatedKeys.add(jk);
                Map<String, Object> j = new LinkedHashMap<>();
                j.put("a", exportTrackEnd((Map<String, Object>) jm.get("a")));
                j.put("b", exportTrackEnd((Map<String, Object>) jm.get("b")));
                j.put("rails", singleKeys.contains(jk) ? "SINGLE" : "BOTH");
                isosOut.add(j);
            }
            out.put("isolations", isosOut);
        }
        if (dm.get("feeders") instanceof List<?> feeders && !feeders.isEmpty()) {
            out.put("feeders", feeders);
        }
        if (dm.get("blocks") instanceof List<?> blocks && !blocks.isEmpty()) {
            // Build undirected adjacency graph excluding isolated joints
            Map<String, Set<String>> adj = new LinkedHashMap<>();
            for (Map<String, Object> conn : connections) {
                if (isolatedKeys.contains(jointKey(conn))) continue;
                Map<String, Object> a = (Map<String, Object>) conn.get("a");
                Map<String, Object> b = (Map<String, Object>) conn.get("b");
                String ta = String.valueOf(a.get("trackId"));
                String tb = String.valueOf(b.get("trackId"));
                adj.computeIfAbsent(ta, k -> new LinkedHashSet<>()).add(tb);
                adj.computeIfAbsent(tb, k -> new LinkedHashSet<>()).add(ta);
            }
            List<Object> bOut = new ArrayList<>();
            int idx = 1;
            for (Object bo : blocks) {
                Map<String, Object> bm = (Map<String, Object>) bo;
                String anchor = String.valueOf(bm.get("anchor"));
                Set<String> visited = new java.util.LinkedHashSet<>();
                java.util.ArrayDeque<String> q = new java.util.ArrayDeque<>();
                visited.add(anchor);
                q.add(anchor);
                while (!q.isEmpty()) {
                    String cur = q.poll();
                    for (String nxt : adj.getOrDefault(cur, Set.of())) {
                        if (visited.add(nxt)) q.add(nxt);
                    }
                }
                String blkId = "blk" + idx++;
                for (String tid : visited) trackToBlock.putIfAbsent(tid, blkId);
                Map<String, Object> b = new LinkedHashMap<>();
                b.put("id", blkId);
                b.put("trackIds", new ArrayList<>(visited));
                if (bm.get("name") instanceof String n) b.put("name", n);
                if (bm.get("feedback") instanceof Number fb) b.put("feedbackAddress", fb.intValue());
                bOut.add(b);
            }
            out.put("blocks", bOut);
        }
        if (dm.get("turnouts") instanceof List<?> turnouts && !turnouts.isEmpty()) {
            List<Object> tOut = new ArrayList<>();
            for (Object to : turnouts) {
                Map<String, Object> tm = (Map<String, Object>) to;
                Map<String, Object> t = new LinkedHashMap<>();
                t.put("trackId", tm.get("trackId"));
                if (tm.get("address") instanceof Number addr) t.put("address", addr.intValue());
                if (tm.get("motor") instanceof Boolean motor) t.put("motorized", motor);
                tOut.add(t);
            }
            out.put("turnouts", tOut);
        }
        if (dm.get("signals") instanceof List<?> signals && !signals.isEmpty()) {
            List<Object> sOut = new ArrayList<>();
            for (Object so : signals) {
                Map<String, Object> sm = (Map<String, Object>) so;
                Map<String, Object> s = new LinkedHashMap<>();
                s.put("id", sm.get("id"));
                s.put("at", exportTrackEnd((Map<String, Object>) sm.get("at")));
                s.put("signalSystem", "de-hv:system");
                s.put("signalType", switch (String.valueOf(sm.get("type"))) {
                    case "HAUPT", "HAUPT2" -> "MAIN";
                    case "VOR" -> "DISTANT";
                    case "SPERR" -> "SHUNT";
                    default -> String.valueOf(sm.get("type"));
                });
                if (sm.get("style") instanceof String st) {
                    s.put("style", "FORM".equals(st) ? "SEMAPHORE" : "LIGHT");
                }
                if (Boolean.TRUE.equals(sm.get("distant"))) s.put("distantOnMast", true);
                if (sm.get("address") instanceof Number addr) s.put("address", addr.intValue());
                if (sm.get("name") instanceof String n) s.put("name", n);
                sOut.add(s);
            }
            out.put("signals", sOut);
        }
        if (dm.get("routes") instanceof List<?> routes && !routes.isEmpty()) {
            List<Object> rOut = new ArrayList<>();
            for (Object ro : routes) {
                Map<String, Object> rm = (Map<String, Object>) ro;
                Map<String, Object> r = new LinkedHashMap<>();
                r.put("id", rm.get("id"));
                if (rm.get("name") instanceof String n) r.put("name", n);
                r.put("from", exportTrackEnd((Map<String, Object>) rm.get("from")));
                r.put("to", exportTrackEnd((Map<String, Object>) rm.get("to")));
                List<Object> settingsOut = new ArrayList<>();
                if (rm.get("settings") instanceof List<?> stgs) {
                    for (Object stgo : stgs) {
                        Map<String, Object> sm = (Map<String, Object>) stgo;
                        Map<String, Object> st = new LinkedHashMap<>();
                        st.put("trackId", sm.get("trackId"));
                        int pi = ((Number) sm.get("path")).intValue();
                        st.put("stateId", pi == 0 ? "straight" : pi == 1 ? "diverging" : "path-" + pi);
                        st.put("pathId", "p" + pi);
                        settingsOut.add(st);
                    }
                }
                r.put("settings", settingsOut);
                rOut.add(r);
            }
            out.put("routes", rOut);
        }
        return out;
    }

    @SuppressWarnings("unchecked")
    private static String jointKey(Map<String, Object> joint) {
        Map<String, Object> a = (Map<String, Object>) joint.get("a");
        Map<String, Object> b = (Map<String, Object>) joint.get("b");
        String ka = a.get("trackId") + "/" + a.get("connector");
        String kb = b.get("trackId") + "/" + b.get("connector");
        return ka.compareTo(kb) <= 0 ? ka + "|" + kb : kb + "|" + ka;
    }

    private static Map<String, Object> exportTrackEnd(Map<String, Object> end) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("trackId", end.get("trackId"));
        m.put("port", end.get("connector"));
        return m;
    }

    private static Double numOrNull(Object o) {
        return o instanceof Number n ? n.doubleValue() : null;
    }

    private static String mapScaleCode(String raw) {
        if (raw == null) return "OTHER";
        return switch (raw.trim()) {
            case "1:160", "N" -> "N";
            case "1:87", "H0", "HO" -> "H0";
            case "1:120", "TT" -> "TT";
            case "1:220", "Z" -> "Z";
            case "1:45", "1:43.5", "0", "O" -> "0";
            case "1:32", "1" -> "1";
            case "1:22.5", "G", "IIm" -> "G";
            default -> "OTHER";
        };
    }

    private static int parseScaleRatio(String raw) {
        if (raw == null) return 160;
        int idx = raw.indexOf(':');
        if (idx >= 0) {
            try {
                return Integer.parseInt(raw.substring(idx + 1).trim());
            } catch (NumberFormatException ignored) {
            }
        }
        return switch (mapScaleCode(raw)) {
            case "Z" -> 220;
            case "N" -> 160;
            case "TT" -> 120;
            case "H0" -> 87;
            case "0" -> 45;
            case "1" -> 32;
            default -> 160;
        };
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

    private static String sanitizeTrackNote(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String s = raw;
        s = s.replaceAll("(?i)Peco Streamline baut die Strecke aus Flexgleis:\\s*Länge,\\s*Bogen oder\\s*„Verbinden mit\\s*…“\\s*in der Auswahl\\.?\\s*", "Flexgleis. ");
        s = s.replaceAll("(?i)Frei verlegbar:\\s*Länge,\\s*Bogen oder\\s*„Verbinden mit\\s*…“\\s*in der Auswahl\\.?\\s*", "");
        s = s.replaceAll("(?i)Länge in der Auswahl einstellen oder\\s*„Lücke füllen“\\.?\\s*", "");
        s = s.replaceAll("(?i)Stückliste\\s+(?:rechnet|in)\\s+Stangen\\s+à\\s*", "Lieferlänge ");
        s = s.replaceAll("(?i)\\s*Wird als\\s+(?:Brücke|Viadukt|Bahnübergang)\\s+gezeichnet(?:,\\s*wo\\s+(?:sie|es)\\s+liegt\\s*[–-]\\s*das Gelände bleibt unverändert)?\\.?", "");
        s = s.replaceAll("(?i);\\s*das Signal selbst ist nicht dargestellt\\.?", " (kanonische Geometrie beschreibt nur das Gleisstück).");
        s = s.replaceAll("(?i)\\s*–\\s*ferngesteuert über eine Zubehöradresse\\s*\\(Auswahl\\)", " (1 Zubehöradresse)");
        s = s.replaceAll("(?i)\\s*\\(Auswahl\\)", "");
        s = s.replaceAll("(?i)Im Plan als 20 mm langes(?:\\s+Gleis)?stück(?:\\s+mit Prellbock)?\\s+angenommen\\.?", "Kanonische Geometrie als 20 mm langes Endstück modelliert.");
        s = s.replaceAll("(?i),?\\s*die Gleishöhen bleiben wie geplant\\.?", ".");
        s = s.replaceAll("(?i)\\(nicht abgebildet\\)", "(in der 2D-Geometrie nicht modelliert)");
        s = s.replaceAll("(?i)Die Überhöhung(?:\\s*\\(Kurvenneigung\\))?\\s*ist nicht abgebildet", "Überhöhung (Kurvenneigung) ist in der 2D-Geometrie nicht modelliert");
        s = s.replaceAll("(?i);\\s*laut Märklin vorübergehend nicht lieferbar", "");
        s = s.replaceAll("(?i)\\s*\\(älterer Artikel,\\s*evtl\\.\\s*nur noch gebraucht erhältlich\\)", "");
        s = s.replaceAll("\\s{2,}", " ").replaceAll("\\s+([.,;])", "$1").replaceAll("\\.{2,}", ".").trim();
        return s.isEmpty() ? null : s;
    }

    private static void appendIndent(StringBuilder sb, int spaces) {
        for (int i = 0; i < spaces; i++) sb.append(' ');
    }
}
