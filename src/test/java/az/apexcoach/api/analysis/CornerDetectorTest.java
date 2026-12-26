package az.apexcoach.api.analysis;

import az.apexcoach.api.analysis.internal.CornerDetector;
import az.apexcoach.api.simulation.internal.generic.*;
import az.apexcoach.api.telemetry.TelemetryPointSnapshot;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

import static java.lang.Math.*;
import static org.junit.jupiter.api.Assertions.*;

class CornerDetectorTest {

    private final CornerDetector detector =
            new CornerDetector();

    @Test
    void detectsAllSixSampleLaps() throws IOException {

        var parser = new GenericCsvAdapter(
                new GenericCsvParser(),
                new GenericCsvLapBuilder()
        );

        var session = parser.parse(
                Files.readAllBytes(
                        Path.of("samples/sample-telemetry.csv")
                )
        );

        assertEquals(6, session.laps().size());

        double[] entry = {
                350,
                780,
                1635,
                2065
        };

        double[] exit = {
                430,
                935,
                1715,
                2220
        };

        for (int lap = 0; lap < 6; lap++) {

            var points = session.laps()
                    .get(lap)
                    .points()
                    .stream()
                    .map(p -> new TelemetryPointSnapshot(
                            p.lapDistance(),
                            p.speed(),
                            p.throttle(),
                            p.brake(),
                            p.steeringAngle(),
                            p.posX(),
                            p.posZ()
                    ))
                    .toList();

            var turns = detector.detect(points);

            assertEquals(4, turns.size());

            for (int i = 0; i < 4; i++) {

                var c = turns.get(i);

                assertEquals(
                        i + 1,
                        c.number()
                );

                assertEquals(
                        "LEFT",
                        c.direction()
                );

                assertEquals(
                        entry[i],
                        c.entryDistance(),
                        5
                );

                assertEquals(
                        exit[i],
                        c.exitDistance(),
                        5
                );

                assertEquals(
                        (entry[i] + exit[i]) / 2,
                        c.apexDistance(),
                        5
                );
            }

            assertEquals(
                    lap == 3 ? 75.6 : 90,
                    turns.get(2).minimumSpeed(),
                    0.01
            );
        }
    }

    @Test
    void separatesOppositeTurnsAtFullThrottle() {

        var points =
                new ArrayList<TelemetryPointSnapshot>();

        double x = 0;
        double z = 0;
        double heading = 0;

        for (int d = 0; d <= 200; d += 2) {

            points.add(
                    new TelemetryPointSnapshot(
                            d,
                            160,
                            1,
                            0,
                            0,
                            x,
                            z
                    )
            );

            if (d >= 30 && d < 100) {
                heading += 0.04;
            }

            if (d >= 100 && d < 170) {
                heading -= 0.04;
            }

            x += 2 * cos(heading);

            z += 2 * sin(heading);
        }

        assertEquals(
                List.of("LEFT", "RIGHT"),
                detector.detect(points)
                        .stream()
                        .map(CornerDTO::direction)
                        .toList()
        );
    }

    @Test
    void ignoresMissingPositionsAndStraightLineBraking() {

        var points =
                new ArrayList<TelemetryPointSnapshot>();

        assertTrue(
                detector.detect(points).isEmpty()
        );

        for (int d = 0; d < 300; d += 5) {

            points.add(
                    new TelemetryPointSnapshot(
                            d,
                            120,
                            0,
                            1,
                            0,
                            d,
                            0
                    )
            );
        }

        assertTrue(
                detector.detect(points).isEmpty()
        );

        points.replaceAll(
                p -> new TelemetryPointSnapshot(
                        p.lapDistance(),
                        120,
                        0,
                        1,
                        0
                )
        );

        assertTrue(
                detector.detect(points).isEmpty()
        );
    }
}