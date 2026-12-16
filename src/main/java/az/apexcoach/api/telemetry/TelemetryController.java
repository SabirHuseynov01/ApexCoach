package az.apexcoach.api.telemetry;

import az.apexcoach.api.security.CurrentUser;
import az.apexcoach.api.simulation.SimulationType;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@Tag(name = "Telemetry", description = "Upload telemetry files and read their laps")
@RestController
@RequestMapping("/api/v1/telemetry")
@RequiredArgsConstructor
public class TelemetryController {

    private final TelemetryService telemetryService;

    @Operation(
            summary = "Upload a telemetry file",
            description = "Uploads a telemetry file for the current user and stores its laps. "
                    + "GENERIC_CSV is supported today; other simulation types return 501."
    )
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<TelemetryUploadResponse> upload(
            @CurrentUser String email,
            @Parameter(description = "Telemetry source format", required = true)
            @RequestParam("simulationType") SimulationType simulationType,
            @Parameter(description = "Telemetry file content", required = true)
            @RequestPart("file") MultipartFile file
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(telemetryService.upload(email, simulationType, file));
    }

    @Operation(summary = "List laps of a telemetry file")
    @GetMapping("/{telemetryFileId}/laps")
    public ResponseEntity<List<LapDTO>> getLaps(
            @CurrentUser String email,
            @PathVariable UUID telemetryFileId
    ) {
        return ResponseEntity.ok(telemetryService.getLaps(email, telemetryFileId));
    }
}