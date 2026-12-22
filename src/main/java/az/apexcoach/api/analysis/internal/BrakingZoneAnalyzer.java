package az.apexcoach.api.analysis.internal;

import az.apexcoach.api.analysis.DrivingMetricType;
import az.apexcoach.api.telemetry.TelemetryPointSnapshot;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Finds every braking zone of a lap and reports where it is, how hard the driver braked and how
 * much speed was shed. Brake pressure is expected as a ratio from 0 to 1.
 */
@Component
public class BrakingZoneAnalyzer {

    private static final double BRAKE_ON = 0.2;
    private static final int MIN_SAMPLES = 3;
    private static final double MIN_LENGTH_METRES = 10.0;

    private static final double LIGHT_PRESSURE = 0.6;
    private static final double LARGE_SPEED_LOSS = 0.25;

    public List<DrivingMetric> analyze(List<TelemetryPointSnapshot> points) {
        List<DrivingMetric> metrics = new ArrayList<>();
        int zoneNumber = 0;
        int index = 0;

        while (index < points.size()) {
            if (points.get(index).brake() < BRAKE_ON) {
                index++;
                continue;
            }

            int start = index;
            while (index < points.size() && points.get(index).brake() >= BRAKE_ON) {
                index++;
            }

            List<TelemetryPointSnapshot> zone = points.subList(start, index);

            if (!isRealZone(zone)) {
                continue;
            }

            zoneNumber++;
            metrics.add(describe(zoneNumber, zone));
        }

        return metrics;
    }

    private boolean isRealZone(List<TelemetryPointSnapshot> zone) {
        double length = zone.getLast().lapDistance() - zone.getFirst().lapDistance();
        return zone.size() >= MIN_SAMPLES && length >= MIN_LENGTH_METRES;
    }

    private DrivingMetric describe(int number, List<TelemetryPointSnapshot> zone) {
        double peakPressure = zone.stream().mapToDouble(TelemetryPointSnapshot::brake).max().orElse(0);
        double entrySpeed = zone.getFirst().speed();
        double minimumSpeed = zone.stream().mapToDouble(TelemetryPointSnapshot::speed).min().orElse(entrySpeed);
        double speedLoss = entrySpeed > 0 ? (entrySpeed - minimumSpeed) / entrySpeed : 0;

        boolean scrubbing = peakPressure < LIGHT_PRESSURE && speedLoss > LARGE_SPEED_LOSS;

        String message = scrubbing
                ? String.format(Locale.ROOT,
                "Braking zone %d: you shed %.0f%% of your speed with light pedal pressure (peak %.0f%%). "
                        + "Try braking later and harder, then release the pedal progressively.",
                number, speedLoss * 100, peakPressure * 100)
                : String.format(Locale.ROOT,
                "Braking zone %d: speed drops from %.0f to %.0f with a peak pressure of %.0f%%.",
                number, entrySpeed, minimumSpeed, peakPressure * 100);

        return new DrivingMetric(
                DrivingMetricType.BRAKING,
                "Braking zone " + number,
                peakPressure,
                "ratio",
                scrubbing ? "WARN" : "INFO",
                message,
                zone.getFirst().lapDistance(),
                zone.getLast().lapDistance()
        );
    }
}