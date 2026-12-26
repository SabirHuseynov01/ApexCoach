package az.apexcoach.api.simulation.internal.generic;

import shared.error.TelemetryParseException;

import java.util.List;
import java.util.Set;

final class TelemetryValidator {

    private static final List<String> REQUIRED = List.of(
            "time", "lap", "laptime", "distance", "speed", "throttle", "brake");
    static final Set<String> OPTIONAL = Set.of(
            "rpm", "gear", "clutch", "steering", "latg", "longg", "vertg",
            "x", "y", "z", "yaw", "pitch", "roll");

    static boolean known(String key) {
        return REQUIRED.contains(key) || OPTIONAL.contains(key) || key.equals("valid");
    }

    static void requireColumns(Set<String> columns) {
        var missing = REQUIRED.stream().filter(k -> !columns.contains(k)).toList();
        if (!missing.isEmpty()) {
            throw new TelemetryParseException("Missing CSV columns: " + String.join(", ", missing));
        }
    }

    static double number(int line, String key, String value) {
        if (key.equals("valid")) {
            if (value.equalsIgnoreCase("true")) return 1;
            if (value.equalsIgnoreCase("false")) return 0;
        }
        double n;
        try {
            n = Double.parseDouble(value);
        } catch (NumberFormatException ex) {
            throw error(line, key, "expected a number");
        }
        boolean ok = Double.isFinite(n) && switch (key) {
            case "time", "laptime", "distance", "speed", "rpm" -> n >= 0;
            case "lap" -> n >= 1 && n == (int) n;
            case "gear" -> n >= -1 && n == (int) n;
            case "valid" -> n == 0 || n == 1;
            case "throttle", "brake", "clutch" -> n >= 0 && n <= 100;
            default -> true;
        };
        if (!ok) throw error(line, key, "invalid or out of range");
        return n;
    }

    static TelemetryParseException error(int line, String key, String reason) {
        return new TelemetryParseException("Line " + line + ", " + key + ": " + reason);
    }

    private TelemetryValidator() {}
}
