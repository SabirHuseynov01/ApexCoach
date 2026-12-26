package az.apexcoach.api.analysis;

import az.apexcoach.api.analysis.internal.CornerDetector;
import az.apexcoach.api.security.CurrentUser;
import az.apexcoach.api.telemetry.TelemetryLapPort;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@Tag(name = "Analysis")
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/analysis/laps")
public class CornerController {

    private final TelemetryLapPort laps;

    private final CornerDetector detector;

    private final CornerComparisonService comparison;

    @Operation(
            summary = "Detect corners from the lap trajectory"
    )
    @GetMapping("/{lapId}/corners")
    @Transactional(readOnly = true)
    public List<CornerDTO> corners(
            @CurrentUser String email,
            @PathVariable UUID lapId
    ) {

        laps.requireOwnedLap(lapId, email);

        return detector.detect(
                laps.getPoints(lapId)
        );
    }

    @Operation(
            summary = "Compare turns of two laps in the same telemetry file"
    )
    @GetMapping(
            "/{referenceId}/corners/compare/{targetId}"
    )
    public List<CornerComparisonDTO> compareCorners(
            @CurrentUser String email,
            @PathVariable UUID referenceId,
            @PathVariable UUID targetId
    ) {

        return comparison.compare(
                email,
                referenceId,
                targetId
        );
    }
}