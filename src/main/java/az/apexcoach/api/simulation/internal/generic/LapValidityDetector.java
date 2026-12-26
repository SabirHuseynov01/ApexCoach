package az.apexcoach.api.simulation.internal.generic;

import az.apexcoach.api.simulation.NormalizedLap;
import az.apexcoach.api.simulation.NormalizedTelemetryPoint;
import shared.error.TelemetryParseException;

import java.util.List;

final class LapValidityDetector {

    static NormalizedLap finish(int lap, boolean sourceValid, List<NormalizedTelemetryPoint> points) {
        if (points.size() < 2) {
            throw new TelemetryParseException("Lap " + lap + " needs at least two distinct distances");
        }
        var first = points.getFirst();
        var last = points.getLast();
        // Allow a delayed first sample. This cannot certify a finish without track metadata.
        boolean nearStart = first.lapTime() <= 1 && first.lapDistance() <= 100;
        return new NormalizedLap(lap, last.lapTime(), null, null, null,
                sourceValid && nearStart, false, false, List.copyOf(points));
    }

    private LapValidityDetector() {}
}
