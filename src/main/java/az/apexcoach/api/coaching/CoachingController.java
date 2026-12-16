package az.apexcoach.api.coaching;

import az.apexcoach.api.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Coaching", description = "Rule-based coaching from a stored lap analysis")
@RestController
@RequestMapping("/api/v1/coaching")
@RequiredArgsConstructor
public class CoachingController {

    private final CoachingService coachingService;

    @Operation(summary = "Get coaching for a lap", description = "Builds action items from the stored lap analysis.")
    @PostMapping("/laps")
    public ResponseEntity<CoachingResponse> coach(
            @CurrentUser String email,
            @Valid @RequestBody CoachingRequest request
    ) {
        return ResponseEntity.ok(coachingService.coach(email, request.lapId()));
    }
}