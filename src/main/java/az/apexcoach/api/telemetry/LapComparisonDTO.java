package az.apexcoach.api.telemetry;

import io.swagger.v3.oas.annotations.media.Schema;

import java.util.UUID;

/** Columnar telemetry and driving differences aligned to reference lap distance. */
@Schema(description = "Two laps aligned by distance, with target-minus-reference delta time and coaching differences")
public record LapComparisonDTO(
        UUID referenceLapId,
        UUID targetLapId,
        int pointCount,
        double[] distance,
        double[] referenceLapTime,
        double[] targetLapTime,
        double[] deltaTime,
        double[] referenceSpeed,
        double[] targetSpeed,
        double[] referenceThrottle,
        double[] targetThrottle,
        double[] referenceBrake,
        double[] targetBrake,
        Double brakingDistanceDelta,
        Double minimumSpeedDelta,
        Double throttleApplicationDistanceDelta
) {}