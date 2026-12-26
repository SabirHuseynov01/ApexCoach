package az.apexcoach.api.simulation.internal.generic;

import java.util.HashSet;
import java.util.Set;

// One instance per upload. Infer pedal scales per column, never per sample.
final class TelemetryNormalizer {

    private final Set<String> percent = new HashSet<>();
    private double speedFactor = 1;

    String register(String key) {
        if (key.equals("speedmps") || key.equals("speedmph")) {
            speedFactor = key.equals("speedmps") ? 3.6 : 1.609344;
            return "speed";
        }
        if (key.equals("throttlepct") || key.equals("brakepct") || key.equals("clutchpct")) {
            String pedal = key.substring(0, key.length() - 3);
            percent.add(pedal);
            return pedal;
        }
        return key;
    }

    void observe(String key, double n) {
        if (n > 1 && (key.equals("throttle") || key.equals("brake") || key.equals("clutch"))) {
            percent.add(key);
        }
    }

    double speed(double raw, int line) {
        double kmh = raw * speedFactor;
        if (!Double.isFinite(kmh)) throw TelemetryValidator.error(line, "speed", "conversion overflow");
        return kmh;
    }

    double pedal(String key, double raw) {
        return percent.contains(key) ? raw / 100 : raw;
    }
}
