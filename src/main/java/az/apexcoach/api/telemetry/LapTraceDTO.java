package az.apexcoach.api.telemetry;

import io.swagger.v3.oas.annotations.media.Schema;

import java.util.UUID;

/**
 * Columnar telemetry trace of one lap. Every array has {@code pointCount} entries and the
 * same index refers to the same sample in all arrays, ordered by session time.
 */
@Schema(description = "Columnar telemetry channels of a lap; arrays are index-aligned")
public record LapTraceDTO(
        UUID lapId,
        @Schema(description = "Number of samples returned in each array")
        int pointCount,
        @Schema(description = "Number of samples stored for the lap before downsampling")
        int sourcePointCount,
        double[] distance,
        double[] lapTime,
        double[] speed,
        double[] rpm,
        int[] gear,
        double[] throttle,
        double[] brake,
        double[] steeringAngle,
        double[] lateralG,
        double[] longitudinalG,
        double[] posX,
        double[] posY,
        double[] posZ
) {}