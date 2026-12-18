package az.apexcoach.api.telemetry;

import az.apexcoach.api.simulation.SimulationType;

import java.time.Instant;
import java.util.UUID;

public record TelemetryFileDTO(
        UUID id,
        SimulationType simulationType,
        String fileName,
        long fileSizeBytes,
        int lapCount,
        Double bestLapTime,
        String formattedBestLapTime,
        Instant uploadedAt
) {}