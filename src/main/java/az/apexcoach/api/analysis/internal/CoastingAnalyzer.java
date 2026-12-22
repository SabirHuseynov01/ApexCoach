package az.apexcoach.api.analysis.internal;

import az.apexcoach.api.analysis.DrivingMetricType;
import az.apexcoach.api.telemetry.TelemetryPointSnapshot;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Finds stretches where the driver is on neither the throttle nor the brake. A short gap between
 * braking and accelerating is normal, a long one costs time.
 */
@Component
public class CoastingAnalyzer {

    private static final double PEDAL_OFF = 0.05;
    private static final double MIN_LENGTH_METRES = 25.0;
    private static final double WARN_LENGTH_METRES = 50.0;

    public List<DrivingMetric> analyze(List<TelemetryPointSnapshot> points) {
        List<DrivingMetric> metrics = new ArrayList<>();
        int zoneNumber = 0;
        int index = 0;

        while (index < points.size()) {
            if (!isCoasting(points.get(index))) {
                index++;
                continue;
            }

            int start = index;
            while (index < points.size() && isCoasting(points.get(index))) {
                index++;
            }

            double from = points.get(start).lapDistance();
            double to = points.get(index - 1).lapDistance();
            double length = to - from;

            if (length < MIN_LENGTH_METRES) {
                continue;
            }

            zoneNumber++;
            metrics.add(describe(zoneNumber, from, to, length));
        }

        return metrics;
    }

    private boolean isCoasting(TelemetryPointSnapshot point) {
        return point.throttle() < PEDAL_OFF && point.brake() < PEDAL_OFF;
    }

    private DrivingMetric describe(int number, double from, double to, double length) {
        boolean tooLong = length >= WARN_LENGTH_METRES;

        String message = tooLong
                ? String.format(Locale.ROOT,
                "Coasting zone %d: %.0f m with neither throttle nor brake. "
                        + "Get back on the throttle sooner, or brake later.",
                number, length)
                : String.format(Locale.ROOT,
                "Coasting zone %d: a short %.0f m gap between braking and throttle.",
                number, length);

        return new DrivingMetric(
                DrivingMetricType.THROTTLE,
                "Coasting zone " + number,
                length,
                "m",
                tooLong ? "WARN" : "INFO",
                message,
                from,
                to
        );
    }
}