package az.apexcoach.api.analysis;

import az.apexcoach.api.analysis.CornerComparisonDTO.CornerReading;
import az.apexcoach.api.analysis.internal.CornerDetector;
import az.apexcoach.api.simulation.internal.generic.*;
import az.apexcoach.api.telemetry.TelemetryLapPort;
import az.apexcoach.api.telemetry.TelemetryPointSnapshot;
import org.junit.jupiter.api.Test;
import shared.error.ConflictException;
import shared.error.NotFoundException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class CornerComparisonServiceTest {

    private final TelemetryLapPort laps =
            mock(TelemetryLapPort.class);

    private final CornerComparisonService service =
            new CornerComparisonService(
                    laps,
                    new CornerDetector()
            );

    @Test
    void sampleReproducesThreeIndependentDifferences()
            throws IOException {

        var csv = new GenericCsvAdapter(
                new GenericCsvParser(),
                new GenericCsvLapBuilder()
        );

        var session = csv.parse(
                Files.readAllBytes(
                        Path.of("samples/sample-telemetry.csv")
                )
        );

        var data = session.laps()
                .stream()
                .map(lap -> service.readings(
                        lap.points()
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
                                .toList()
                ))
                .toList();

        var ref = data.getFirst();

        var braking = service.align(
                ref,
                data.get(1)
        );

        assertEquals(
                4,
                braking.size()
        );

        assertEquals(
                -15,
                braking.getFirst().brakeDelta(),
                1e-6
        );

        var t2 = service.align(
                ref,
                data.get(2)
        ).get(1);

        assertEquals(
                935,
                t2.reference().throttleAt(),
                1e-6
        );

        assertEquals(
                955,
                t2.target().throttleAt(),
                1e-6
        );

        assertEquals(
                20,
                t2.throttleDelta(),
                1e-6
        );

        assertEquals(
                -20,
                service.align(data.get(2), ref)
                        .get(1)
                        .throttleDelta(),
                1e-6
        );

        assertEquals(
                -14.4,
                service.align(ref, data.get(3))
                        .get(2)
                        .minimumSpeedDelta(),
                1e-6
        );
    }

    private CornerReading turn(
            int number,
            String direction,
            double start
    ) {

        var c = new CornerDTO(
                number,
                direction,
                start,
                start + 40,
                start + 80,
                100
        );

        return new CornerReading(
                c,
                null,
                null
        );
    }

    @Test
    void missingTurnDoesNotShiftTheNextMatch() {

        var rows = service.align(

                List.of(
                        turn(1, "LEFT", 100),
                        turn(2, "LEFT", 300)
                ),

                List.of(
                        turn(1, "LEFT", 305)
                )
        );

        assertEquals(
                2,
                rows.size()
        );

        assertNull(
                rows.getFirst().target()
        );

        assertEquals(
                2,
                rows.getLast()
                        .reference()
                        .corner()
                        .number()
        );

        assertEquals(
                1,
                rows.getLast()
                        .target()
                        .corner()
                        .number()
        );

        assertNull(
                rows.getLast().brakeDelta()
        );

        assertNull(
                rows.getLast().throttleDelta()
        );

        assertEquals(
                0,
                rows.getLast().minimumSpeedDelta(),
                1e-6
        );
    }

    @Test
    void rejectsOppositeDirectionsAndWeakOverlap() {

        var ref = List.of(
                turn(1, "LEFT", 100)
        );

        assertEquals(
                2,
                service.align(
                        ref,
                        List.of(
                                turn(1, "RIGHT", 100)
                        )
                ).size()
        );

        assertEquals(
                2,
                service.align(
                        ref,
                        List.of(
                                turn(1, "LEFT", 150)
                        )
                ).size()
        );

        assertTrue(
                service.align(
                        List.of(),
                        List.of()
                ).isEmpty()
        );
    }

    @Test
    void constantFullThrottleHasNoPickup() {

        var detector = mock(CornerDetector.class);

        List<TelemetryPointSnapshot> points = List.of(

                new TelemetryPointSnapshot(
                        100, 140, 1, 0, 0
                ),

                new TelemetryPointSnapshot(
                        120, 140, 1, 0, 0
                ),

                new TelemetryPointSnapshot(
                        140, 140, 1, 0, 0
                ),

                new TelemetryPointSnapshot(
                        160, 140, 1, 0, 0
                )
        );

        when(detector.detect(points))
                .thenReturn(
                        List.of(
                                turn(
                                        1,
                                        "LEFT",
                                        100
                                ).corner()
                        )
                );

        var row = new CornerComparisonService(
                laps,
                detector
        ).readings(points).getFirst();

        assertNull(row.throttleAt());

        assertNull(row.brakeAt());
    }

    @Test
    void rejectsInvalidPairsBeforeReadingPoints() {

        UUID a = UUID.randomUUID();

        UUID b = UUID.randomUUID();

        assertThrows(
                ConflictException.class,
                () -> service.compare("me", a, a)
        );

        when(laps.requireOwnedLap(a, "me"))
                .thenReturn(UUID.randomUUID());

        when(laps.requireOwnedLap(b, "me"))
                .thenReturn(UUID.randomUUID())
                .thenThrow(
                        new NotFoundException("Lap not found")
                );

        assertThrows(
                ConflictException.class,
                () -> service.compare("me", a, b)
        );

        assertThrows(
                NotFoundException.class,
                () -> service.compare("me", a, b)
        );

        verify(laps, never()).getPoints(any());
    }
}