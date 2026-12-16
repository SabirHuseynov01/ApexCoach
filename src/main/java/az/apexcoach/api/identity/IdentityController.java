package az.apexcoach.api.identity;

import az.apexcoach.api.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Identity", description = "User registration, login and profile")
@RestController
@RequestMapping("/api/v1/identity")
@RequiredArgsConstructor
public class IdentityController {

    private final IdentityService identityService;

    @Operation(summary = "Register a new user", description = "Creates a user and returns a JWT access token.")
    @SecurityRequirements
    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(identityService.register(request));
    }

    @Operation(summary = "Log in", description = "Returns a JWT access token for valid credentials.")
    @SecurityRequirements
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(identityService.login(request));
    }

    @Operation(summary = "Get the current user", description = "Returns the profile of the authenticated user.")
    @GetMapping("/me")
    public ResponseEntity<UserDTO> me(@CurrentUser String email) {
        return ResponseEntity.ok(identityService.getCurrentUser(email));
    }
}