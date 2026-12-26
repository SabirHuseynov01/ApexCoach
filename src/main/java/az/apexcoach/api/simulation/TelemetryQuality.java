package az.apexcoach.api.simulation;

import java.util.Collections;
import java.util.List;
import java.util.Set;

public record TelemetryQuality(
        boolean hasPosition, boolean hasGForce, boolean hasTyreData, boolean hasWeather,
        boolean hasSectorTimes, boolean hasLapValidity, int sampleRateHz, int missingFieldCount,
        List<String> incompleteChannels, int duplicateDistances, int invalidLapCount
) {
    public TelemetryQuality(boolean position, boolean gForce, boolean tyres, boolean weather,
                            boolean sectors, boolean validity, int rate, int missing) {
        this(position, gForce, tyres, weather, sectors, validity, rate, missing, List.of(), 0, 0);
    }

    public static TelemetryQuality measure(List<NormalizedLap> laps, Set<String> incomplete,
                                           int missing, int duplicates, boolean sourceValidity) {
        int intervals = 0, invalid = 0;
        double seconds = 0;
        boolean moved = false;
        for (var lap : laps) {
            if (!lap.isValid()) invalid++;
            var points = lap.points();
            var first = points.getFirst();
            intervals += points.size() - 1;
            seconds += points.getLast().sessionTime() - first.sessionTime();
            moved |= points.stream().anyMatch(p -> p.posX() != first.posX() || p.posZ() != first.posZ());
        }
        int rate = seconds > 0 ? (int) Math.min(Integer.MAX_VALUE, Math.round(intervals / seconds)) : 0;
        return new TelemetryQuality(
                moved && Collections.disjoint(incomplete, Set.of("x", "z")),
                Collections.disjoint(incomplete, Set.of("latg", "longg")),
                false, false, false, sourceValidity, rate, missing,
                incomplete.stream().sorted().toList(), duplicates, invalid);
    }
}
