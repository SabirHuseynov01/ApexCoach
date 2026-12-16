package az.apexcoach.api.analysis;

import az.apexcoach.api.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@Tag(name = "Analysis", description = "Rule-based lap analysis")
@RestController
@RequestMapping("/api/v1/analysis")
@RequiredArgsConstructor
public class AnalysisController {

    private final AnalysisService analysisService;

    @Operation(summary = "Analyze a lap", description = "Runs the analyzers on a lap and stores the result.")
    @PostMapping("/laps/{lapId}")
    public ResponseEntity<LapAnalysisDTO> analyze(
            @CurrentUser String email,
            @PathVariable UUID lapId
    ) {
        return ResponseEntity.ok(analysisService.analyzeLap(email, lapId));
    }

    @Operation(summary = "Get the stored analysis of a lap")
    @GetMapping("/laps/{lapId}")
    public ResponseEntity<LapAnalysisDTO> getAnalysis(
            @CurrentUser String email,
            @PathVariable UUID lapId
    ) {
        return ResponseEntity.ok(analysisService.getAnalysis(email, lapId));
    }
}