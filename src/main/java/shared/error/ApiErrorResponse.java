package shared.error;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;

import java.net.URI;
import java.time.Instant;

/**
 * Builds the single RFC 9457 error body used by the whole API.
 * Every error response (MVC controllers and security filters) is a {@link ProblemDetail}
 * with the same fields: type, title, status, detail, instance and timestamp.
 */
public final class ApiErrorResponse {

    private static final String TYPE_PREFIX = "https://api.apexcoach.az/problems/";

    private ApiErrorResponse() {
    }

    public static ProblemDetail of(HttpStatus status, String title, String detail, String requestUri) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setTitle(title);
        problem.setType(URI.create(TYPE_PREFIX + slug(title)));
        problem.setInstance(URI.create(requestUri));
        problem.setProperty("timestamp", Instant.now());
        return problem;
    }

    private static String slug(String title) {
        return title.toLowerCase().replace(' ', '-');
    }
}