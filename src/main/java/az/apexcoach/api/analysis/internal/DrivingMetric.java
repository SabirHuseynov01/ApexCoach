package az.apexcoach.api.analysis.internal;

import az.apexcoach.api.analysis.DrivingMetricDTO;
import az.apexcoach.api.analysis.DrivingMetricType;

public record DrivingMetric(
        DrivingMetricType type,
        String name,
        Double value,
        String unit,
        String severity,
        String message,
        Double startDistance,
        Double endDistance
) {

    /** A lap-wide metric that does not belong to a specific place on the track. */
    public DrivingMetric(
            DrivingMetricType type,
            String name,
            Double value,
            String unit,
            String severity,
            String message
    ) {
        this(type, name, value, unit, severity, message, null, null);
    }

    public DrivingMetricDTO toDto() {
        return new DrivingMetricDTO(type, name, value, unit, severity, message, startDistance, endDistance);
    }
}