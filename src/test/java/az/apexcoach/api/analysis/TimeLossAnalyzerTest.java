package az.apexcoach.api.analysis;

import az.apexcoach.api.analysis.CornerComparisonDTO.CornerReading;
import az.apexcoach.api.analysis.internal.CornerDetector;
import az.apexcoach.api.analysis.internal.TimeLossAnalyzer;
import az.apexcoach.api.simulation.internal.generic.*;
import az.apexcoach.api.telemetry.TelemetryLapPort;
import az.apexcoach.api.telemetry.TelemetryPointSnapshot;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class TimeLossAnalyzerTest {

    private static final double EPS = 1e-8;

    private TelemetryPointSnapshot point(
            double d,
            double time
    ) {

        return new TelemetryPointSnapshot(
                d,
                100,
                0,
                0,
                0,
                d,
                0,
                time
        );
    }

    private CornerComparisonDTO row(
            int n,
            double start,
            double exit
    ) {

        var turn = new CornerDTO(
                n,
                "LEFT",
                start,
                (start + exit) / 2,
                exit,
                100
        );

        var r = new CornerReading(
                turn,
                null,
                null
        );

        return new CornerComparisonDTO(
                r,
                r,
                0.0,
                0.0,
                0.0,
                null
        );
    }

    @Test
    void interpolatesBothEndsAndIgnoresEarlierDelay() {

        var a = List.of(
                point(0, 0),
                point(20, 2),
                point(40, 4),
                point(60, 6)
        );

        var b = List.of(
                point(0, 3),
                point(10, 4),
                point(30, 7),
                point(50, 9),
                point(60, 10)
        );

        var rows = List.of(
                row(1, 15, 35),
                row(2, 45, 55)
        );

        var first = TimeLossAnalyzer
                .measure(rows, a, b)
                .getFirst()
                .timing();

        assertEquals(
                15,
                first.startDistance(),
                EPS
        );

        assertEquals(
                45,
                first.endDistance(),
                EPS
        );

        assertEquals(
                3,
                first.referenceSeconds(),
                EPS
        );

        assertEquals(
                3.75,
                first.targetSeconds(),
                EPS
        );

        assertEquals(
                0.75,
                first.lossSeconds(),
                EPS
        );

        assertEquals(
                -0.75,
                TimeLossAnalyzer
                        .measure(rows, b, a)
                        .getFirst()
                        .timing()
                        .lossSeconds(),
                EPS
        );
    }

    @Test
    void adjacentZonesShareOnlyTheBoundary() {

        var a = IntStream.rangeClosed(0, 40)
                .mapToObj(i -> point(10 * i, i))
                .toList();

        var b = IntStream.rangeClosed(0, 40)
                .mapToObj(i -> point(10 * i, 2 * i))
                .toList();

        var rows = TimeLossAnalyzer.measure(
                List.of(
                        row(1, 20, 80),
                        row(2, 120, 180)
                ),
                a,
                b
        );

        var first = rows.getFirst().timing();

        var last = rows.getLast().timing();

        assertEquals(
                120,
                first.endDistance(),
                EPS
        );

        assertEquals(
                first.endDistance(),
                last.startDistance(),
                EPS
        );

        assertEquals(
                330,
                last.endDistance(),
                EPS
        );

        assertEquals(
                31,
                first.lossSeconds()
                        + last.lossSeconds(),
                EPS
        );
    }

    @Test
    void unmatchedTurnStillStopsRunOut() {

        var a = List.of(
                point(0, 0),
                point(20, 1),
                point(40, 2),
                point(60, 3)
        );

        var missing = new CornerComparisonDTO(
                row(2, 45, 55).reference(),
                null,
                null,
                null,
                null,
                null
        );

        var rows = TimeLossAnalyzer.measure(
                List.of(
                        row(1, 5, 30),
                        missing
                ),
                a,
                a
        );

        assertEquals(
                45,
                rows.getFirst().timing().endDistance(),
                EPS
        );

        assertEquals(
                0,
                rows.getFirst().timing().lossSeconds(),
                EPS
        );

        assertNull(
                rows.getLast().timing()
        );
    }

    @Test
    void refusesGapsInvalidClocksAndIncompleteCoverage() {

        var rows = List.of(
                row(1, 5, 50)
        );

        var a = List.of(
                point(0, 0),
                point(20, 1),
                point(40, 2),
                point(60, 3)
        );

        for (var bad : List.of(

                List.of(
                        point(0, 0),
                        point(10, 1),
                        point(50, 2),
                        point(60, 3)
                ),

                List.of(
                        point(0, 0),
                        point(20, 2),
                        point(40, 1),
                        point(60, 3)
                ),

                List.of(
                        point(0, 0),
                        point(20, Double.NaN),
                        point(40, 2),
                        point(60, 3)
                ),

                a.subList(1, 4),

                a.subList(0, 3),

                a.subList(0, 0)
        )) {

            assertNull(
                    TimeLossAnalyzer
                            .measure(rows, a, bad)
                            .getFirst()
                            .timing()
            );
        }
    }

    @Test
    void sampleLapThreeSeparatesTurnTwoFromFinishDelta()
            throws IOException {

        var csv = new GenericCsvAdapter(
                new GenericCsvParser(),
                new GenericCsvLapBuilder()
        );

        var laps = csv.parse(
                Files.readAllBytes(
                        Path.of("samples/sample-telemetry.csv")
                )
        ).laps();

        var port = mock(TelemetryLapPort.class);

        UUID ref = UUID.randomUUID();

        UUID target = UUID.randomUUID();

        UUID file = UUID.randomUUID();

        when(
                port.requireOwnedLap(
                        any(),
                        eq("me")
                )
        ).thenReturn(file);

        for (int i : List.of(0, 2)) {

            var points = laps.get(i)
                    .points()
                    .stream()
                    .map(p -> new TelemetryPointSnapshot(
                            p.lapDistance(),
                            p.speed(),
                            p.throttle(),
                            p.brake(),
                            p.steeringAngle(),
                            p.posX(),
                            p.posZ(),
                            p.lapTime()
                    ))
                    .toList();

            when(
                    port.getPoints(
                            i == 0 ? ref : target
                    )
            ).thenReturn(points);
        }

        var service = new CornerComparisonService(
                port,
                new CornerDetector()
        );

        var t2 = service.compare(
                "me",
                ref,
                target
        ).get(1);

        assertEquals(
                20,
                t2.throttleDelta(),
                EPS
        );

        assertEquals(
                675,
                t2.timing().startDistance(),
                EPS
        );

        assertEquals(
                1085,
                t2.timing().endDistance(),
                EPS
        );

        assertEquals(
                0.202970,
                t2.timing().lossSeconds(),
                EPS
        );

        assertEquals(
                0.243408,
                laps.get(2).lapTime()
                        - laps.getFirst().lapTime(),
                EPS
        );
    }
}