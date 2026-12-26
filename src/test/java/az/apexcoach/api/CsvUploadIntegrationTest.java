package az.apexcoach.api;

import az.apexcoach.api.identity.AuthResponse;
import az.apexcoach.api.telemetry.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "spring.datasource.url=jdbc:tc:postgresql:16:///apex_phase1_test",
        "spring.datasource.driver-class-name=org.testcontainers.jdbc.ContainerDatabaseDriver",
        "spring.datasource.username=test",
        "spring.datasource.password=test",
        "apexcoach.security.jwt-secret=only-for-apexcoach-integration-tests-12345"
})
class CsvUploadIntegrationTest {
    private static final String ROOT = "/api/v1/telemetry";
    private RestClient api;

    @DynamicPropertySource
    static void localTestDatabase(DynamicPropertyRegistry registry) {
        String port = System.getenv("APEX_LAB_PORT");
        if (port == null) return; // Default: PostgreSQL via Testcontainers.
        int number = Integer.parseInt(port);
        registry.add("spring.datasource.url",
                () -> "jdbc:postgresql://127.0.0.1:" + number + "/apex_phase1_test");
        registry.add("spring.datasource.driver-class-name", () -> "org.postgresql.Driver");
        registry.add("spring.datasource.username", () -> "apex_lab");
        registry.add("spring.datasource.password", () -> System.getenv("APEX_LAB_PASSWORD"));
    }

    @BeforeEach
    void register(@Value("${local.server.port}") int port) {
        var client = RestClient.builder().baseUrl("http://127.0.0.1:" + port)
                .defaultStatusHandler(HttpStatusCode::isError, (req, res) -> {});
        var auth = client.build().post().uri("/api/v1/identity/register")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("email", UUID.randomUUID() + "@apexcoach.test",
                        "password", "Example123!", "displayName", "Test Driver"))
                .retrieve().toEntity(AuthResponse.class);
        assertEquals(201, auth.getStatusCode().value());
        api = client.defaultHeaders(h -> h.setBearerAuth(auth.getBody().accessToken())).build();
    }

    @Test
    void sampleSurvivesUploadAndReadBack() throws IOException {
        var body = upload(Files.readString(Path.of("samples/sample-telemetry.csv")))
                .body(TelemetryUploadResponse.class);
        assertEquals(6, body.lapCount());
        var q = body.quality();
        assertTrue(q.hasPosition());
        assertTrue(q.hasGForce());
        assertTrue(q.hasLapValidity());
        assertEquals(9, q.sampleRateHz());
        assertEquals(0, q.missingFieldCount());
        assertEquals(1, q.invalidLapCount());

        var laps = get(ROOT + "/" + body.telemetryFileId() + "/laps", LapDTO[].class);
        assertEquals(6, laps.length);
        for (int i = 0; i < laps.length; i++) {
            assertEquals(i + 1, laps[i].lapNumber());
            assertEquals(i < 5, laps[i].valid());
        }
        var trace = get(ROOT + "/laps/" + laps[0].id() + "/trace", LapTraceDTO.class);
        assertEquals(515, trace.sourcePointCount());
        assertEquals(2570, trace.distance()[514]);
        assertEquals(59.813942, trace.lapTime()[514], 1e-6);
    }

    @Test
    void storesNormalizedValuesAndExcludesFasterInvalidLap() {
        var result = upload("""
                time,lap,lapTime,distance,speedMps,throttlePct,brake,valid
                0,1,0,0,50,100,0,true
                1,1,1,40,45,0,1,true
                1.2,1,1.2,40,40,25,0.5,true
                2,2,0,0,50,100,0,true
                3,2,1,40,40,25,0.5,false
                """).toEntity(TelemetryUploadResponse.class);
        assertEquals(201, result.getStatusCode().value());
        var q = result.getBody().quality();
        assertEquals(1, q.duplicateDistances());
        assertEquals(65, q.missingFieldCount());
        assertFalse(q.hasPosition());
        var file = get(ROOT, TelemetryFileDTO[].class)[0];
        assertEquals(1.2, file.bestLapTime(), 1e-9);
        var laps = get(ROOT + "/" + file.id() + "/laps", LapDTO[].class);
        var trace = get(ROOT + "/laps/" + laps[0].id() + "/trace", LapTraceDTO.class);
        assertEquals(2, trace.sourcePointCount());
        assertArrayEquals(new double[]{180, 144}, trace.speed(), 1e-9);
        assertArrayEquals(new double[]{1, 0.25}, trace.throttle(), 1e-9);
        assertArrayEquals(new double[]{0, 0.5}, trace.brake(), 1e-9);
    }

    @Test
    void badSecondLapReturns422AndLeavesNoSession() {
        var result = upload("""
                time,lap,lapTime,distance,speed,throttle,brake
                0,1,0,0,100,1,0
                1,1,1,30,120,1,0
                2,2,0,0,100,1,0
                3,2,1,30,NaN,1,0
                """).toEntity(String.class);
        assertEquals(422, result.getStatusCode().value());
        assertTrue(result.getHeaders().getContentType().isCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
        assertTrue(result.getBody().contains("Line 5, speed:"));
        assertEquals(0, get(ROOT, TelemetryFileDTO[].class).length);
    }

    @Test
    void comparisonTracesShowTwentyMetresLaterThrottleAtTurnTwo() throws IOException {
        var file = upload(Files.readString(Path.of("samples/sample-telemetry.csv")))
                .body(TelemetryUploadResponse.class);
        var laps = get(ROOT + "/" + file.telemetryFileId() + "/laps", LapDTO[].class);
        var c = get(ROOT + "/laps/" + laps[0].id() + "/compare/" + laps[2].id(),
                LapComparisonDTO.class);
        assertEquals(515, c.pointCount());
        assertEquals(0.243408, c.deltaTime()[514], 1e-6);

        int ref = turnTwoPickup(c.distance(), c.referenceThrottle());
        int target = turnTwoPickup(c.distance(), c.targetThrottle());
        assertEquals(935, c.distance()[ref]);
        assertEquals(955, c.distance()[target]);

        var trace = get(ROOT + "/laps/" + laps[0].id() + "/trace", LapTraceDTO.class);
        assertArrayEquals(c.distance(), trace.distance(), 1e-6);
        assertEquals(302.263, trace.posX()[ref], 1e-3);
        assertEquals(499.637, trace.posZ()[ref], 1e-3);
        System.out.println("T2 delta (m) = " + (c.distance()[target] - c.distance()[ref])
                + ", lap onset delta (m) = " + c.throttleApplicationDistanceDelta());
    }

    private int turnTwoPickup(double[] distance, double[] throttle) {
        for (int i = 1; i < distance.length; i++) {
            if (distance[i] >= 900 && distance[i] <= 1000
                    && throttle[i - 1] < 0.8 && throttle[i] >= 0.8) {
                return i;
            }
        }
        return fail("No throttle pickup at T2");
    }

    private RestClient.ResponseSpec upload(String csv) {
        var form = new LinkedMultiValueMap<String, Object>();
        form.add("simulationType", "GENERIC_CSV");
        form.add("file", new ByteArrayResource(csv.getBytes(StandardCharsets.UTF_8)) {
            @Override
            public String getFilename() {
                return "test.csv";
            }
        });
        return api.post().uri(ROOT + "/upload").contentType(MediaType.MULTIPART_FORM_DATA)
                .body(form).retrieve();
    }

    private <T> T get(String uri, Class<T> type) {
        var response = api.get().uri(uri).retrieve().toEntity(type);
        assertEquals(200, response.getStatusCode().value(), uri);
        assertNotNull(response.getBody());
        return response.getBody();
    }
}