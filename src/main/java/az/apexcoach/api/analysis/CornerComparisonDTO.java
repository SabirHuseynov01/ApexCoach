package az.apexcoach.api.analysis;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(
        description = "Target minus reference. Metres for pedals, km/h for speed. Null means unavailable."
)
public record CornerComparisonDTO(

        CornerReading reference,

        CornerReading target,

        Double brakeDelta,

        Double minimumSpeedDelta,

        Double throttleDelta

) {

    public record CornerReading(

            CornerDTO corner,

            Double brakeAt,

            Double throttleAt

    ) {
    }
}