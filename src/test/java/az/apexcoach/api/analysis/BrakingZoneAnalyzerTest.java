package az.apexcoach.api.analysis;

import az.apexcoach.api.analysis.internal.BrakingZoneAnalyzer;
import az.apexcoach.api.analysis.internal.DrivingMetric;
import az.apexcoach.api.telemetry.TelemetryPointSnapshot;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class BrakingZoneAnalyzerTest {

    private final BrakingZoneAnalyzer analyzer = new BrakingZoneAnalyzer();

    @Test
    void findsEachBrakingZoneWithItsLocation() {
        List<TelemetryPointSnapshot> lap = new ArrayList<>();
        straight(lap, 0, 90, 250);
        braking(lap, 100, 160, 250, 100, 1.0);
        straight(lap, 170, 290, 100);
        braking(lap, 300, 340, 250, 120, 0.9);

        List<DrivingMetric> zones = analyzer.analyze(lap);

        assertAll(
                () -> assertEquals(2, zones.size()),
                () -> assertEquals(DrivingMetricType.BRAKING, zones.getFirst().type()),
                () -> assertEquals("Braking zone 1", zones.getFirst().name()),
                () -> assertEquals(100.0, zones.getFirst().startDistance()),
                () -> assertEquals(160.0, zones.getFirst().endDistance()),
                () -> assertEquals(1.0, zones.getFirst().value()),
                () -> assertEquals("ratio", zones.getFirst().unit()),
                () -> assertEquals("INFO", zones.getFirst().severity()),
                () -> assertEquals("Braking zone 2", zones.get(1).name()),
                () -> assertEquals(300.0, zones.get(1).startDistance()),
                () -> assertEquals(340.0, zones.get(1).endDistance()),
                () -> assertEquals(0.9, zones.get(1).value())
        );
    }

    @Test
    void warnsWhenALotOfSpeedIsShedWithLightPressure() {
        List<TelemetryPointSnapshot> lap = new ArrayList<>();
        straight(lap, 0, 90, 200);
        braking(lap, 100, 200, 200, 100, 0.4);

        List<DrivingMetric> zones = analyzer.analyze(lap);

        assertAll(
                () -> assertEquals(1, zones.size()),
                () -> assertEquals("WARN", zones.getFirst().severity()),
                () -> assertTrue(zones.getFirst().message().contains("light pedal pressure"))
        );
    }

    @Test
    void doesNotWarnOnLightPressureWhenSpeedBarelyChanges() {
        List<TelemetryPointSnapshot> lap = new ArrayList<>();
        braking(lap, 100, 160, 200, 180, 0.4);

        assertEquals("INFO", analyzer.analyze(lap).getFirst().severity());
    }

    @Test
    void ignoresLightTouchesShortTapsAndVeryShortZones() {
        List<TelemetryPointSnapshot> lap = new ArrayList<>();
        // Below the brake-on threshold.
        for (int d = 0; d <= 100; d += 10) {
            lap.add(point(d, 200, 1.0, 0.1));
        }
        // A two-sample tap.
        lap.add(point(110, 200, 0.0, 1.0));
        lap.add(point(120, 200, 0.0, 1.0));
        lap.add(point(130, 200, 1.0, 0.0));
        // Three samples, but only 4 metres long.
        lap.add(point(200, 200, 0.0, 1.0));
        lap.add(point(202, 190, 0.0, 1.0));
        lap.add(point(204, 180, 0.0, 1.0));
        lap.add(point(300, 200, 1.0, 0.0));

        assertEquals(0, analyzer.analyze(lap).size());
    }

    @Test
    void handlesLapWithoutTelemetry() {
        assertEquals(0, analyzer.analyze(List.of()).size());
    }

    private void straight(List<TelemetryPointSnapshot> lap, int from, int to, double speed) {
        for (int distance = from; distance <= to; distance += 10) {
            lap.add(point(distance, speed, 1.0, 0.0));
        }
    }

    private void braking(List<TelemetryPointSnapshot> lap, int from, int to, double entrySpeed,
                         double exitSpeed, double pressure) {
        int steps = (to - from) / 10;
        for (int i = 0; i <= steps; i++) {
            double speed = entrySpeed + (exitSpeed - entrySpeed) * i / steps;
            lap.add(point(from + i * 10, speed, 0.0, pressure));
        }
    }

    private TelemetryPointSnapshot point(double distance, double speed, double throttle, double brake) {
        return new TelemetryPointSnapshot(distance, speed, throttle, brake, 0.0);
    }
}