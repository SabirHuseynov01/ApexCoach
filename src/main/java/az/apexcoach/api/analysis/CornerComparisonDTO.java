package az.apexcoach.api.analysis;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(
        description = "Target minus reference. Metres for pedals, km/h for speed."
)
public record CornerComparisonDTO(

        CornerReading reference,

        CornerReading target,

        Double brakeDelta,

        Double minimumSpeedDelta,

        Double throttleDelta,

        @Schema(
                description = "Shared distance interval, or null if timing is unavailable"
        )
        ZoneTiming timing

) {

    public record CornerReading(

            CornerDTO corner,

            Double brakeAt,

            Double throttleAt

    ) {
    }

    public record ZoneTiming(

            double startDistance,

            double endDistance,

            double referenceSeconds,

            double targetSeconds,

            @Schema(
                    description = "Positive means time lost by the target, negative means time gained"
            )
            double lossSeconds

    ) {
    }
}