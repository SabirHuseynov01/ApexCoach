package az.apexcoach.api.simulation.internal.generic;

import java.util.Locale;

final class GenericCsvColumnMapper {

    static String map(String header) {
        String key = header.toLowerCase(Locale.ROOT).replaceAll("[ _()\\[\\]-]", "");
        return switch (key) {
            case "time", "sessiontime" -> "time";
            case "lap", "lapnumber" -> "lap";
            case "distance", "lapdistance" -> "distance";
            case "speedkmh", "speedkm/h", "speedkph" -> "speed";
            case "speedm/s", "speedms" -> "speedmps";
            case "steeringangle" -> "steering";
            case "lateralg" -> "latg";
            case "longitudinalg" -> "longg";
            case "verticalg" -> "vertg";
            case "posx", "posy", "posz" -> key.substring(3);
            case "isvalid", "lapvalid" -> "valid";
            default -> key.replace("%", "pct").replace("percent", "pct");
        };
    }

    private GenericCsvColumnMapper() {}
}
