package az.apexcoach.api.analysis;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(
        description = "Estimated turn in the X/Z plane. Distances in metres, speed in km/h."
)
public record CornerDTO(

        int number,

        String direction,

        double entryDistance,

        @Schema(
                description = "Estimated midpoint of the accumulated heading change"
        )
        double apexDistance,

        double exitDistance,

        double minimumSpeed

) {
}