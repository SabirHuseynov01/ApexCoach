package az.apexcoach.api.telemetry;

import az.apexcoach.api.identity.UserEntity;
import az.apexcoach.api.telemetry.internal.TelemetryFileEntity;
import org.junit.jupiter.api.Test;
import shared.error.ConflictException;
import shared.error.NotFoundException;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class LapComparisonServiceTest {
    private static final String EMAIL = "driver@apexcoach.test";
    private final LapRepository laps = mock(LapRepository.class);
    private final TelemetryPointRepository points = mock(TelemetryPointRepository.class);
    private final LapComparisonService service = new LapComparisonService(laps, points);
    private final UUID ref = UUID.randomUUID();
    private final UUID target = UUID.randomUUID();

    @Test
    void interpolatesOnlyInsideOverlapAndUsesTargetMinusReference() {
        lap(ref, EMAIL);
        lap(target, EMAIL);
        samples(ref, point(0, 0, 180, 1, 0), point(100, 1, 100, 0, 1),
                point(150, 2, 80, 1, 0), point(200, 3, 110, 1, 0),
                point(250, 4, 130, 1, 0));
        samples(target, point(100, 1, 120, 0, 0), point(200, 3.5, 90, 1, 0));

        var c = service.compare(EMAIL, ref, target);
        assertArrayEquals(new double[]{100, 150, 200}, c.distance());
        assertArrayEquals(new double[]{1, 2.25, 3.5}, c.targetLapTime(), 1e-9);
        assertArrayEquals(new double[]{0, 0.25, 0.5}, c.deltaTime(), 1e-9);
        assertArrayEquals(new double[]{120, 105, 90}, c.targetSpeed(), 1e-9);
        assertEquals(0.5, c.targetThrottle()[1], 1e-9);
        assertEquals(10, c.minimumSpeedDelta(), 1e-9);
        assertEquals(50, c.throttleApplicationDistanceDelta(), 1e-9);
        assertNull(c.brakingDistanceDelta());
    }

    @Test
    void earlierBrakingHasNegativeSign() {
        lap(ref, EMAIL);
        lap(target, EMAIL);
        samples(ref, point(0, 0, 120, 0, 0), point(14, 0.5, 115, 0, 0.1));
        samples(target, point(0, 0, 120, 0, 0.1), point(14, 0.5, 110, 0, 0.5));
        assertEquals(-14, service.compare(EMAIL, ref, target).brakingDistanceDelta(), 1e-9);
        assertEquals(14, service.compare(EMAIL, target, ref).brakingDistanceDelta(), 1e-9);
    }

    @Test
    void rejectsSingleSharedDistance() {
        lap(ref, EMAIL);
        lap(target, EMAIL);
        samples(ref, point(0, 0, 100, 1, 0), point(10, 1, 100, 1, 0));
        samples(target, point(10, 1, 100, 1, 0), point(20, 2, 100, 1, 0));
        assertThrows(ConflictException.class, () -> service.compare(EMAIL, ref, target));
    }

    @Test
    void refusesSelfComparisonBeforeReadingData() {
        assertThrows(ConflictException.class, () -> service.compare(EMAIL, ref, ref));
        verifyNoInteractions(laps, points);
    }

    @Test
    void hidesAnotherDriversLapBeforeLoadingPoints() {
        lap(ref, EMAIL);
        lap(target, "other@apexcoach.test");
        assertThrows(NotFoundException.class, () -> service.compare(EMAIL, ref, target));
        verifyNoInteractions(points);
    }

    private void lap(UUID id, String email) {
        var user = UserEntity.builder().email(email).build();
        var file = TelemetryFileEntity.builder().user(user).build();
        var lap = LapEntity.builder().id(id).telemetryFile(file).build();
        when(laps.findById(id)).thenReturn(Optional.of(lap));
    }

    private void samples(UUID id, TelemetryPointEntity... data) {
        when(points.findByLapIdOrderBySessionTimeAsc(id)).thenReturn(List.of(data));
    }

    private TelemetryPointEntity point(double distance, double time, double speed,
                                       double throttle, double brake) {
        return TelemetryPointEntity.builder().lapDistance(distance).lapTime(time)
                .speed(speed).throttle(throttle).brake(brake).build();
    }
}