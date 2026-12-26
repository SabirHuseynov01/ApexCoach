package az.apexcoach.api.telemetry;

public record TelemetryPointSnapshot(

        double lapDistance,

        double speed,

        double throttle,

        double brake,

        double steeringAngle,

        double posX,

        double posZ,

        double lapTime

) {

    public TelemetryPointSnapshot(
            double distance,
            double speed,
            double throttle,
            double brake,
            double steering,
            double x,
            double z
    ) {
        this(
                distance,
                speed,
                throttle,
                brake,
                steering,
                x,
                z,
                Double.NaN
        );
    }

    public TelemetryPointSnapshot(
            double distance,
            double speed,
            double throttle,
            double brake,
            double steering
    ) {
        this(
                distance,
                speed,
                throttle,
                brake,
                steering,
                0,
                0
        );
    }
}