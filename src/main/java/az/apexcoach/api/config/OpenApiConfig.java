package az.apexcoach.api.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;


@Configuration
public class OpenApiConfig {

    public static final String BEARER_SCHEME = "bearerAuth";

    @Bean
    public OpenAPI apexCoachOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("ApexCoach API")
                        .version("v1")
                        .description("""
                                REST contract for the ApexCoach frontend.

                                1. Call `POST /api/v1/identity/register` or `POST /api/v1/identity/login` to get a JWT.
                                2. Send `Authorization: Bearer <token>` on every protected endpoint.
                                3. All errors use RFC 9457 ProblemDetail with `application/problem+json`.
                                """))
                .servers(List.of(new Server().url("/").description("Current host")))
                .components(new Components().addSecuritySchemes(
                        BEARER_SCHEME,
                        new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("JWT access token returned by the identity endpoints")
                ))
                .addSecurityItem(new SecurityRequirement().addList(BEARER_SCHEME));
    }
}