package az.apexcoach.api.telemetry;

public record TelemetryPointSnapshot(
        double lapDistance,
        double speed,
        double throttle,
        double brake,
        double steeringAngle,
        double posX,
        double posZ
) {
    public TelemetryPointSnapshot(
            double lapDistance,
            double speed,
            double throttle,
            double brake,
            double steeringAngle
    ) {
        this(
                lapDistance,
                speed,
                throttle,
                brake,
                steeringAngle,
                0,
                0
        );
    }
}