package az.apexcoach.api.analysis.internal;

import az.apexcoach.api.analysis.CornerDTO;
import az.apexcoach.api.telemetry.TelemetryPointSnapshot;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

import static java.lang.Math.*;

@Component
public class CornerDetector {

    private static final double WINDOW = 10;

    private static final double MAX_GAP = 30;

    private static final double MIN_CURVATURE = 0.003;

    private static final double MIN_LENGTH = 20;

    private static final double MIN_TURN = toRadians(15);

    public List<CornerDTO> detect(
            List<TelemetryPointSnapshot> points
    ) {
        List<CornerDTO> result = new ArrayList<>();

        int start = 0;

        for (int i = 1; i <= points.size(); i++) {

            if (i == points.size()
                    || !connected(
                    points.get(i - 1),
                    points.get(i)
            )) {

                if (i - start >= 5) {
                    scan(
                            points.subList(start, i),
                            result
                    );
                }

                start = i;
            }
        }

        return result;
    }

    private boolean connected(
            TelemetryPointSnapshot a,
            TelemetryPointSnapshot b
    ) {
        double ds =
                b.lapDistance() - a.lapDistance();

        double chord = hypot(
                b.posX() - a.posX(),
                b.posZ() - a.posZ()
        );

        return ds > 0
                && ds <= MAX_GAP
                && chord > 0
                && chord <= ds * 1.5 + 1;
    }

    private void scan(
            List<TelemetryPointSnapshot> p,
            List<CornerDTO> out
    ) {
        double[] k = new double[p.size()];

        int left = 0;
        int right = 1;

        for (int i = 1; i < p.size() - 1; i++) {

            double d = p.get(i).lapDistance();

            while (
                    left + 1 < i
                            && d - p.get(left + 1)
                            .lapDistance() >= WINDOW
            ) {
                left++;
            }

            while (
                    right < p.size()
                            && p.get(right).lapDistance()
                            - d < WINDOW
            ) {
                right++;
            }

            if (right == p.size()) {
                break;
            }

            if (d - p.get(left).lapDistance() < WINDOW) {
                continue;
            }

            var a = p.get(left);
            var b = p.get(i);
            var c = p.get(right);

            double ux = b.posX() - a.posX();
            double uz = b.posZ() - a.posZ();

            double vx = c.posX() - b.posX();
            double vz = c.posZ() - b.posZ();

            double angle = atan2(
                    ux * vz - uz * vx,
                    ux * vx + uz * vz
            );

            k[i] = 2 * angle
                    / (c.lapDistance() - a.lapDistance());
        }

        int i = 0;

        while (i < k.length) {

            if (abs(k[i]) < MIN_CURVATURE) {
                i++;
                continue;
            }

            int first = i++;

            double sign = signum(k[first]);

            while (
                    i < k.length
                            && sign * k[i] >= MIN_CURVATURE
            ) {
                i++;
            }

            describe(
                    p,
                    k,
                    first,
                    i - 1,
                    out
            );
        }
    }

    private void describe(
            List<TelemetryPointSnapshot> p,
            double[] k,
            int first,
            int last,
            List<CornerDTO> out
    ) {
        double entry =
                p.get(first).lapDistance();

        double exit =
                p.get(last).lapDistance();

        if (last - first < 2
                || exit - entry < MIN_LENGTH) {
            return;
        }

        double turn = 0;

        double minimum = p.get(first).speed();

        for (int i = first + 1; i <= last; i++) {

            turn += change(p, k, i);

            minimum = min(
                    minimum,
                    p.get(i).speed()
            );
        }

        if (turn < MIN_TURN) {
            return;
        }

        double remaining = turn / 2;

        for (int i = first + 1; i <= last; i++) {

            double step = change(p, k, i);

            if (remaining <= step) {

                double from =
                        p.get(i - 1).lapDistance();

                double apex = from
                        + (p.get(i).lapDistance() - from)
                        * remaining / step;

                out.add(
                        new CornerDTO(
                                out.size() + 1,
                                k[first] > 0
                                        ? "LEFT"
                                        : "RIGHT",
                                entry,
                                apex,
                                exit,
                                minimum
                        )
                );

                return;
            }

            remaining -= step;
        }
    }

    private double change(
            List<TelemetryPointSnapshot> p,
            double[] k,
            int i
    ) {
        double ds =
                p.get(i).lapDistance()
                        - p.get(i - 1).lapDistance();

        return (
                abs(k[i - 1])
                        + abs(k[i])
        ) * ds / 2;
    }
}