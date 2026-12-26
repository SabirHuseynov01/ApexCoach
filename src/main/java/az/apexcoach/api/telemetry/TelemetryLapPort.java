package az.apexcoach.api.telemetry;

import java.util.List;
import java.util.UUID;

public interface TelemetryLapPort {

    /**
     * Checks ownership and returns the telemetry file ID.
     */
    UUID requireOwnedLap(UUID lapId, String email);

    List<TelemetryPointSnapshot> getPoints(UUID lapId);
}