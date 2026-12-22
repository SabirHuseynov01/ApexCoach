package az.apexcoach.api.analysis;

/**
 * One finding of a lap analysis. {@code startDistance} and {@code endDistance} (metres from the
 * start of the lap) are set when the finding belongs to a place on the track and are
 * {@code null} for lap-wide metrics.
 */
public record DrivingMetricDTO(
        DrivingMetricType type,
        String name,
        Double value,
        String unit,
        String severity,
        String message,
        Double startDistance,
        Double endDistance
) {}