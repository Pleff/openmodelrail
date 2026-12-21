import java.nio.file.Path;
import java.util.Map;

/** Run from the repository root with track-core and the compiled exporter on the classpath. */
public final class FunctionRolesTest {
    public static void main(String[] args) throws Exception {
        Map<String, String> roles = ExportFromRailplanner.loadFunctionRoles(Path.of("."));
        check(roles, "  LU\u0308FTERGERÄUSCH ", "FAN_SOUND");
        check(roles, "Druckluft   ablassen", "AIR_RELEASE");
        check(roles, "Kupplungsgeräusch", "COUPLING_SOUND");
        check(roles, "Stromabnehmergeräusch", "PANTOGRAPH_SOUND");
        check(roles, "Stromabnehmer steuern", "PANTOGRAPH");
        check(roles, "Führerstandstür", "CAB_DOOR");
        check(roles, "Handbremse", "HANDBRAKE");
        check(roles, "Ansage", "ANNOUNCEMENT");
        check(roles, "Führerstandsansage", "CAB_ANNOUNCEMENT");
        check(roles, "Signalton tief", "SIGNAL_SOUND");
        check(roles, "Geräuschfunktion", "OTHER");
        check(roles, "Dampflok", "OTHER");
        check(roles, "Ankuppeln / Abkuppeln", "OTHER");
        System.out.println("OK: " + roles.size() + " decoder function labels");
    }

    private static void check(Map<String, String> roles, String label, String expected) {
        String actual = ExportFromRailplanner.inferFunctionRole(label, roles);
        if (!expected.equals(actual)) throw new AssertionError(label + ": " + actual);
    }
}
