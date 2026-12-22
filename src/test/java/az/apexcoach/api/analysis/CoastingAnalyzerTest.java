package az.apexcoach.api.analysis;

import az.apexcoach.api.analysis.internal.CoastingAnalyzer;
import az.apexcoach.api.analysis.internal.DrivingMetric;
import az.apexcoach.api.telemetry.TelemetryPointSnapshot;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CoastingAnalyzerTest {

    private final CoastingAnalyzer analyzer = new CoastingAnalyzer();

    @Test
    void warnsAboutLongCoastingAndReportsWhereItHappens() {
        List<TelemetryPointSnapshot> lap = new ArrayList<>();
        onThrottle(lap, 0, 90);
        coasting(lap, 100, 200);
        onThrottle(lap, 210, 300);

        List<DrivingMetric> zones = analyzer.analyze(lap);

        assertAll(
                () -> assertEquals(1, zones.size()),
                () -> assertEquals(DrivingMetricType.THROTTLE, zones.getFirst().type()),
                () -> assertEquals("Coasting zone 1", zones.getFirst().name()),
                () -> assertEquals(100.0, zones.getFirst().value()),
                () -> assertEquals("m", zones.getFirst().unit()),
                () -> assertEquals("WARN", zones.getFirst().severity()),
                () -> assertEquals(100.0, zones.getFirst().startDistance()),
                () -> assertEquals(200.0, zones.getFirst().endDistance()),
                () -> assertTrue(zones.getFirst().message().contains("100 m"))
        );
    }

    @Test
    void reportsAMediumGapAsInformation() {
        List<TelemetryPointSnapshot> lap = new ArrayList<>();
        onThrottle(lap, 0, 90);
        coasting(lap, 100, 130);
        onThrottle(lap, 140, 200);

        List<DrivingMetric> zones = analyzer.analyze(lap);

        assertAll(
                () -> assertEquals(1, zones.size()),
                () -> assertEquals("INFO", zones.getFirst().severity()),
                () -> assertEquals(30.0, zones.getFirst().value())
        );
    }

    @Test
    void ignoresShortGapsBetweenBrakeAndThrottle() {
        List<TelemetryPointSnapshot> lap = new ArrayList<>();
        onThrottle(lap, 0, 90);
        coasting(lap, 100, 120);
        onThrottle(lap, 130, 200);

        assertEquals(0, analyzer.analyze(lap).size());
    }

    @Test
    void numbersSeveralZonesInOrder() {
        List<TelemetryPointSnapshot> lap = new ArrayList<>();
        coasting(lap, 0, 60);
        onThrottle(lap, 70, 90);
        coasting(lap, 100, 170);

        List<DrivingMetric> zones = analyzer.analyze(lap);

        assertAll(
                () -> assertEquals(2, zones.size()),
                () -> assertEquals("Coasting zone 1", zones.getFirst().name()),
                () -> assertEquals("Coasting zone 2", zones.get(1).name())
        );
    }

    @Test
    void handlesLapWithoutTelemetry() {
        assertEquals(0, analyzer.analyze(List.of()).size());
    }

    private void onThrottle(List<TelemetryPointSnapshot> lap, int from, int to) {
        for (int distance = from; distance <= to; distance += 10) {
            lap.add(new TelemetryPointSnapshot(distance, 200, 1.0, 0.0, 0.0));
        }
    }

    private void coasting(List<TelemetryPointSnapshot> lap, int from, int to) {
        for (int distance = from; distance <= to; distance += 10) {
            lap.add(new TelemetryPointSnapshot(distance, 150, 0.0, 0.0, 0.0));
        }
    }
}