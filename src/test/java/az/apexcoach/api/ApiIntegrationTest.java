package az.apexcoach.api;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.wait.strategy.Wait;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.rabbitmq.RabbitMQContainer;

import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * End-to-end integration tests against the same services as docker-compose.yaml:
 * PostgreSQL 16 (with Liquibase migrations), Redis 7 and RabbitMQ 4.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Testcontainers
class ApiIntegrationTest {

    private static final String CSV_SAMPLE = """
            time,lap,lapTime,distance,speed,rpm,gear,throttle,brake,clutch,steering,latG,longG,vertG,x,y,z,yaw,pitch,roll
            0.0,1,0.0,0.0,210.5,7200,4,1.0,0.0,0.0,-3.5,0.42,0.11,0.02,10.0,20.0,30.0,0.5,0.01,0.02
            0.5,1,0.5,12.4,245.8,8100,5,0.95,0.0,0.0,-1.2,0.51,0.08,0.03,12.5,22.0,31.5,0.6,0.01,0.02
            0.9,1,0.9,23.7,248.1,8250,5,0.92,0.0,0.0,0.4,0.38,0.05,0.02,14.8,23.7,32.9,0.7,0.01,0.02
            1.4,2,0.0,0.0,180.3,6400,3,0.7,0.1,0.0,-6.1,0.22,0.31,0.01,20.1,25.4,35.2,0.9,0.02,0.01
            1.9,2,0.5,45.2,199.9,7000,4,0.8,0.0,0.0,-2.8,0.33,0.14,0.02,22.6,27.1,36.8,1.0,0.02,0.01
            """;

    @Container
    static final PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:16");

    @Container
    static final RabbitMQContainer rabbitmq = new RabbitMQContainer("rabbitmq:4-management");

    @Container
    static final GenericContainer<?> redis = new GenericContainer<>("redis:7-alpine")
            .withExposedPorts(6379)
            .waitingFor(Wait.forListeningPort());

    @DynamicPropertySource
    static void containerProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
        registry.add("spring.data.redis.host", redis::getHost);
        registry.add("spring.data.redis.port", () -> redis.getMappedPort(6379));
        registry.add("spring.rabbitmq.host", rabbitmq::getHost);
        registry.add("spring.rabbitmq.port", rabbitmq::getAmqpPort);
        registry.add("spring.rabbitmq.username", rabbitmq::getAdminUsername);
        registry.add("spring.rabbitmq.password", rabbitmq::getAdminPassword);
    }

    @Value("${local.server.port}")
    private int port;

    private RestClient restClient;

    @BeforeEach
    void setUp() {
        restClient = RestClient.builder()
                .baseUrl("http://localhost:" + port)
                .defaultStatusHandler(HttpStatusCode::isError, (request, response) -> {
                })
                .build();
    }

    @Test
    void openApiContractAndSwaggerUiArePublic() {
        ResponseEntity<String> apiDocs = restClient.get().uri("/v3/api-docs")
                .retrieve().toEntity(String.class);

        assertEquals(HttpStatus.OK, apiDocs.getStatusCode());
        String body = apiDocs.getBody();
        assertNotNull(body);
        assertTrue(body.contains("\"openapi\""));
        assertTrue(body.contains("/api/v1/identity/register"));
        assertTrue(body.contains("/api/v1/telemetry/upload"));
        assertTrue(body.contains("/api/v1/analysis/laps/{lapId}"));
        assertTrue(body.contains("bearerAuth"));

        ResponseEntity<String> swaggerUi = restClient.get().uri("/swagger-ui/index.html")
                .retrieve().toEntity(String.class);

        assertEquals(HttpStatus.OK, swaggerUi.getStatusCode());
    }

    @Test
    void corsPreflightAllowsConfiguredOriginOnly() {
        ResponseEntity<String> allowed = restClient.options()
                .uri("/api/v1/telemetry/upload")
                .header(HttpHeaders.ORIGIN, "http://localhost:5173")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "authorization,content-type")
                .retrieve().toEntity(String.class);

        assertEquals(HttpStatus.OK, allowed.getStatusCode());
        assertEquals("http://localhost:5173",
                allowed.getHeaders().getFirst(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));

        ResponseEntity<String> rejected = restClient.options()
                .uri("/api/v1/telemetry/upload")
                .header(HttpHeaders.ORIGIN, "http://evil.example.com")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
                .retrieve().toEntity(String.class);

        assertEquals(HttpStatus.FORBIDDEN, rejected.getStatusCode());
        assertNull(rejected.getHeaders().getFirst(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));
    }

    @Test
    void registerLoginAndMeWork() {
        String email = uniqueEmail();
        String token = register(email);

        ResponseEntity<String> me = restClient.get().uri("/api/v1/identity/me")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .retrieve().toEntity(String.class);

        assertEquals(HttpStatus.OK, me.getStatusCode());
        assertTrue(me.getBody().contains(email));

        ResponseEntity<String> login = restClient.post().uri("/api/v1/identity/login")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("email", email, "password", "Password123!"))
                .retrieve().toEntity(String.class);

        assertEquals(HttpStatus.OK, login.getStatusCode());
        assertTrue(login.getBody().contains("\"accessToken\""));
    }

    @Test
    void duplicateRegistrationReturnsProblemDetail409() {
        String email = uniqueEmail();
        register(email);

        ResponseEntity<String> response = restClient.post().uri("/api/v1/identity/register")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("email", email, "password", "Password123!", "displayName", "Test Driver"))
                .retrieve().toEntity(String.class);

        assertProblem(response, HttpStatus.CONFLICT);
        assertTrue(response.getBody().contains("Email is already registered"));
    }

    @Test
    void validationErrorsUseProblemDetail400() {
        ResponseEntity<String> response = restClient.post().uri("/api/v1/identity/register")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("email", "not-an-email", "password", "short", "displayName", "x"))
                .retrieve().toEntity(String.class);

        assertProblem(response, HttpStatus.BAD_REQUEST);
        assertTrue(response.getBody().contains("email"));
        assertTrue(response.getBody().contains("password"));
    }

    @Test
    void invalidCredentialsReturnProblemDetail401() {
        ResponseEntity<String> response = restClient.post().uri("/api/v1/identity/login")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("email", uniqueEmail(), "password", "Password123!"))
                .retrieve().toEntity(String.class);

        assertProblem(response, HttpStatus.UNAUTHORIZED);
    }

    @Test
    void missingTokenReturnsProblemDetail401() {
        ResponseEntity<String> response = restClient.get().uri("/api/v1/identity/me")
                .retrieve().toEntity(String.class);

        assertProblem(response, HttpStatus.UNAUTHORIZED);
        assertTrue(response.getBody().contains("Authentication is required"));
    }

    @Test
    void csvUploadAnalysisAndCoachingFlowWorks() {
        String token = register(uniqueEmail());

        ResponseEntity<String> upload = upload(token, "GENERIC_CSV", "sample.csv", CSV_SAMPLE);

        assertEquals(HttpStatus.CREATED, upload.getStatusCode());
        assertTrue(upload.getBody().contains("\"lapCount\":2"));
        String telemetryFileId = extract(upload.getBody(), "\"telemetryFileId\"\\s*:\\s*\"([^\"]+)\"");

        ResponseEntity<String> laps = restClient.get()
                .uri("/api/v1/telemetry/{id}/laps", telemetryFileId)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .retrieve().toEntity(String.class);

        assertEquals(HttpStatus.OK, laps.getStatusCode());
        String lapsBody = laps.getBody();
        assertNotNull(lapsBody);
        assertTrue(lapsBody.contains("\"formattedLapTime\":\"00:00.900\""));
        assertTrue(lapsBody.contains("\"formattedLapTime\":\"00:00.500\""));

        String lapId = extract(lapsBody, "\"id\"\\s*:\\s*\"([^\"]+)\"");

        ResponseEntity<String> analyzed = restClient.post()
                .uri("/api/v1/analysis/laps/{lapId}", lapId)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .retrieve().toEntity(String.class);

        assertEquals(HttpStatus.OK, analyzed.getStatusCode());
        assertTrue(analyzed.getBody().contains("\"status\":\"COMPLETED\""));
        assertTrue(analyzed.getBody().contains("\"metrics\""));
        assertTrue(analyzed.getBody().contains("\"name\""));

        ResponseEntity<String> analysis = restClient.get()
                .uri("/api/v1/analysis/laps/{lapId}", lapId)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .retrieve().toEntity(String.class);

        assertEquals(HttpStatus.OK, analysis.getStatusCode());
        assertTrue(analysis.getBody().contains("\"status\":\"COMPLETED\""));

        ResponseEntity<String> coaching = restClient.post().uri("/api/v1/coaching/laps")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("lapId", lapId))
                .retrieve().toEntity(String.class);

        assertEquals(HttpStatus.OK, coaching.getStatusCode());
        assertTrue(coaching.getBody().contains("\"summary\""));
        assertTrue(coaching.getBody().contains("\"actionItems\""));
    }

    @Test
    void invalidCsvReturnsProblemDetail422() {
        String token = register(uniqueEmail());

        ResponseEntity<String> response = upload(
                token,
                "GENERIC_CSV",
                "bad.csv",
                "lapNumber,lapTime,speed\n1,not-a-number,100\n"
        );

        assertProblem(response, HttpStatus.UNPROCESSABLE_CONTENT);
    }

    @Test
    void unsupportedSimulationReturnsProblemDetail501() {
        String token = register(uniqueEmail());

        ResponseEntity<String> response = upload(token, "IRACING", "session.ibt", "dummy-bytes");

        assertProblem(response, HttpStatus.NOT_IMPLEMENTED);
    }

    @Test
    void unknownLapReturnsProblemDetail404() {
        String token = register(uniqueEmail());

        ResponseEntity<String> response = restClient.post()
                .uri("/api/v1/analysis/laps/{lapId}", UUID.randomUUID())
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .retrieve().toEntity(String.class);

        assertProblem(response, HttpStatus.NOT_FOUND);
        assertTrue(response.getBody().contains("Lap not found"));
    }

    @Test
    void healthEndpointIsUpWithAllContainers() {
        ResponseEntity<String> response = restClient.get().uri("/actuator/health")
                .retrieve().toEntity(String.class);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertTrue(response.getBody().contains("\"status\":\"UP\""));
    }

    @Test
    void fileListAndLapTraceWork() {
        String token = register(uniqueEmail());

        ResponseEntity<String> empty = restClient.get().uri("/api/v1/telemetry")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .retrieve().toEntity(String.class);

        assertEquals(HttpStatus.OK, empty.getStatusCode());
        assertEquals("[]", empty.getBody());

        ResponseEntity<String> upload = upload(token, "GENERIC_CSV", "sample.csv", CSV_SAMPLE);
        assertEquals(HttpStatus.CREATED, upload.getStatusCode());
        String telemetryFileId = extract(upload.getBody(), "\"telemetryFileId\"\\s*:\\s*\"([^\"]+)\"");

        ResponseEntity<String> files = restClient.get().uri("/api/v1/telemetry")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .retrieve().toEntity(String.class);

        assertEquals(HttpStatus.OK, files.getStatusCode());
        assertTrue(files.getBody().contains(telemetryFileId));
        assertTrue(files.getBody().contains("\"fileName\":\"sample.csv\""));
        assertTrue(files.getBody().contains("\"lapCount\":2"));
        assertTrue(files.getBody().contains("\"formattedBestLapTime\""));

        ResponseEntity<String> laps = restClient.get()
                .uri("/api/v1/telemetry/{id}/laps", telemetryFileId)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .retrieve().toEntity(String.class);
        String lapId = extract(laps.getBody(), "\"id\"\\s*:\\s*\"([^\"]+)\"");

        ResponseEntity<String> trace = restClient.get()
                .uri("/api/v1/telemetry/laps/{lapId}/trace", lapId)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .retrieve().toEntity(String.class);

        assertEquals(HttpStatus.OK, trace.getStatusCode(), "body=" + trace.getBody());
        assertTrue(trace.getBody().contains("\"pointCount\":3"));
        assertTrue(trace.getBody().contains("\"sourcePointCount\":3"));
        assertTrue(trace.getBody().contains("\"distance\":[0.0,12.4,23.7]"));
    }

    @Test
    void traceOfAnotherUsersLapReturns404() {
        String owner = register(uniqueEmail());
        String intruder = register(uniqueEmail());

        ResponseEntity<String> upload = upload(owner, "GENERIC_CSV", "sample.csv", CSV_SAMPLE);
        String telemetryFileId = extract(upload.getBody(), "\"telemetryFileId\"\\s*:\\s*\"([^\"]+)\"");
        ResponseEntity<String> laps = restClient.get()
                .uri("/api/v1/telemetry/{id}/laps", telemetryFileId)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner)
                .retrieve().toEntity(String.class);
        String lapId = extract(laps.getBody(), "\"id\"\\s*:\\s*\"([^\"]+)\"");

        ResponseEntity<String> response = restClient.get()
                .uri("/api/v1/telemetry/laps/{lapId}/trace", lapId)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + intruder)
                .retrieve().toEntity(String.class);

        assertProblem(response, HttpStatus.NOT_FOUND);

        ResponseEntity<String> intruderFiles = restClient.get().uri("/api/v1/telemetry")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + intruder)
                .retrieve().toEntity(String.class);

        assertEquals("[]", intruderFiles.getBody());
    }

    private String register(String email) {
        ResponseEntity<String> response = restClient.post().uri("/api/v1/identity/register")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("email", email, "password", "Password123!", "displayName", "Test Driver"))
                .retrieve().toEntity(String.class);

        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        return extract(response.getBody(), "\"accessToken\"\\s*:\\s*\"([^\"]+)\"");
    }

    private ResponseEntity<String> upload(String token, String simulationType, String fileName, String content) {
        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        form.add("simulationType", simulationType);
        form.add("file", new ByteArrayResource(content.getBytes(StandardCharsets.UTF_8)) {
            @Override
            public String getFilename() {
                return fileName;
            }
        });

        return restClient.post()
                .uri("/api/v1/telemetry/upload")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(form)
                .retrieve()
                .toEntity(String.class);
    }

    private void assertProblem(ResponseEntity<String> response, HttpStatus expectedStatus) {
        assertEquals(expectedStatus, response.getStatusCode(), "body=" + response.getBody());

        MediaType contentType = response.getHeaders().getContentType();
        assertNotNull(contentType);
        assertTrue(contentType.isCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON),
                "Expected application/problem+json but got " + contentType);

        String body = response.getBody();
        assertNotNull(body);
        assertTrue(body.contains("\"type\""));
        assertTrue(body.contains("\"title\""));
        assertTrue(body.contains("\"detail\""));
        assertTrue(body.contains("\"instance\""));
        assertTrue(body.contains("\"timestamp\""));
        assertTrue(Pattern.compile("\"status\"\\s*:\\s*" + expectedStatus.value()).matcher(body).find(),
                "Expected status " + expectedStatus.value() + " in " + body);
        assertFalse(body.contains("\"properties\""));
    }

    private static String extract(String body, String regex) {
        assertNotNull(body);
        Matcher matcher = Pattern.compile(regex).matcher(body);
        assertTrue(matcher.find(), "Pattern not found in response: " + body);
        return matcher.group(1);
    }

    private static String uniqueEmail() {
        return "driver-" + UUID.randomUUID() + "@apexcoach.test";
    }
}