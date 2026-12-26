package az.apexcoach.api.analysis.internal;

import az.apexcoach.api.analysis.CornerComparisonDTO;
import az.apexcoach.api.analysis.CornerComparisonDTO.CornerReading;
import az.apexcoach.api.analysis.CornerComparisonDTO.ZoneTiming;
import az.apexcoach.api.telemetry.TelemetryPointSnapshot;

import java.util.ArrayList;
import java.util.List;

import static java.lang.Math.max;
import static java.lang.Math.min;

public final class TimeLossAnalyzer {

    private static final double RUN_OUT = 150;

    private static final double MAX_GAP = 30;

    private TimeLossAnalyzer() {
    }

    public static List<CornerComparisonDTO> measure(
            List<CornerComparisonDTO> rows,
            List<TelemetryPointSnapshot> ref,
            List<TelemetryPointSnapshot> target
    ) {

        var result = new ArrayList<>(rows);

        double limit = min(
                lastDistance(ref),
                lastDistance(target)
        );

        // Work backwards so even an unmatched turn
        // can stop the preceding zone.
        for (int i = rows.size() - 1; i >= 0; i--) {

            var row = rows.get(i);

            var a = row.reference();

            var b = row.target();

            double start = min(
                    startOf(a),
                    startOf(b)
            );

            ZoneTiming timing = null;

            if (a != null && b != null) {

                double exit = max(
                        a.corner().exitDistance(),
                        b.corner().exitDistance()
                );

                double end = min(
                        exit + RUN_OUT,
                        limit
                );

                if (end >= exit && end > start) {

                    double r = elapsed(
                            ref,
                            start,
                            end
                    );

                    double t = elapsed(
                            target,
                            start,
                            end
                    );

                    if (
                            Double.isFinite(r)
                                    && Double.isFinite(t)
                    ) {

                        timing = new ZoneTiming(
                                start,
                                end,
                                r,
                                t,
                                t - r
                        );
                    }
                }
            }

            result.set(
                    i,
                    new CornerComparisonDTO(
                            a,
                            b,
                            row.brakeDelta(),
                            row.minimumSpeedDelta(),
                            row.throttleDelta(),
                            timing
                    )
            );

            limit = min(limit, start);
        }

        return result;
    }

    private static double startOf(
            CornerReading reading
    ) {

        if (reading == null) {
            return Double.POSITIVE_INFINITY;
        }

        double entry =
                reading.corner().entryDistance();

        return reading.brakeAt() == null
                ? entry
                : min(
                entry,
                reading.brakeAt()
        );
    }

    private static double lastDistance(
            List<TelemetryPointSnapshot> p
    ) {

        if (p.size() < 2) {
            return Double.NaN;
        }

        double previous =
                Double.NEGATIVE_INFINITY;

        for (var sample : p) {

            double d = sample.lapDistance();

            if (
                    !Double.isFinite(d)
                            || d <= previous
            ) {
                return Double.NaN;
            }

            previous = d;
        }

        return previous;
    }

    private static double elapsed(
            List<TelemetryPointSnapshot> p,
            double start,
            double end
    ) {

        if (
                p.getFirst().lapDistance() > start
                        || p.getLast().lapDistance() < end
        ) {
            return Double.NaN;
        }

        int lo = 0;

        int hi = p.size() - 1;

        while (hi - lo > 1) {

            int mid = (lo + hi) >>> 1;

            if (p.get(mid).lapDistance() <= start) {
                lo = mid;
            } else {
                hi = mid;
            }
        }

        double seconds = 0;

        for (int i = lo + 1; i < p.size(); i++) {

            var a = p.get(i - 1);

            var b = p.get(i);

            double ds =
                    b.lapDistance() - a.lapDistance();

            double dt =
                    b.lapTime() - a.lapTime();

            if (
                    ds > MAX_GAP
                            || !Double.isFinite(dt)
                            || dt <= 0
            ) {
                return Double.NaN;
            }

            // Linear interpolation:
            // count only the part of this segment
            // that belongs to the zone.
            double covered =
                    min(end, b.lapDistance())
                            - max(start, a.lapDistance());

            seconds += dt * (covered / ds);

            if (b.lapDistance() >= end) {
                return seconds;
            }
        }

        return Double.NaN;
    }
}