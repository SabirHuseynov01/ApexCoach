package az.apexcoach.api.analysis;

import az.apexcoach.api.analysis.CornerComparisonDTO.CornerReading;
import az.apexcoach.api.analysis.internal.CornerDetector;
import az.apexcoach.api.analysis.internal.TimeLossAnalyzer;
import az.apexcoach.api.telemetry.TelemetryLapPort;
import az.apexcoach.api.telemetry.TelemetryPointSnapshot;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import shared.error.ConflictException;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static java.lang.Math.*;

@Service
@RequiredArgsConstructor
public class CornerComparisonService {

    private static final double BRAKE = 0.10;

    private static final double THROTTLE = 0.80;

    private static final double APPROACH = 250;

    private static final double RUN_OUT = 150;

    private static final double MAX_GAP = 30;

    private final TelemetryLapPort laps;

    private final CornerDetector detector;

    @Transactional(readOnly = true)
    public List<CornerComparisonDTO> compare(
            String email,
            UUID referenceId,
            UUID targetId
    ) {

        if (referenceId.equals(targetId)) {
            throw new ConflictException(
                    "Choose two different laps"
            );
        }

        UUID file = laps.requireOwnedLap(
                referenceId,
                email
        );

        if (!file.equals(
                laps.requireOwnedLap(targetId, email)
        )) {

            throw new ConflictException(
                    "Choose two laps from the same session"
            );
        }

        var ref = laps.getPoints(referenceId);

        var target = laps.getPoints(targetId);

        var rows = align(
                readings(ref),
                readings(target)
        );

        return TimeLossAnalyzer.measure(
                rows,
                ref,
                target
        );
    }

    List<CornerReading> readings(
            List<TelemetryPointSnapshot> p
    ) {

        var turns = detector.detect(p);

        List<CornerReading> result =
                new ArrayList<>();

        int pivot = 0;

        for (int i = 0; i < turns.size(); i++) {

            var c = turns.get(i);

            double from =
                    c.entryDistance() - APPROACH;

            double to =
                    c.exitDistance() + RUN_OUT;

            if (i > 0) {
                from = max(
                        from,
                        turns.get(i - 1).exitDistance()
                );
            }

            if (i + 1 < turns.size()) {
                to = min(
                        to,
                        turns.get(i + 1).entryDistance()
                );
            }

            while (
                    pivot < p.size()
                            && p.get(pivot).lapDistance()
                            < c.apexDistance()
            ) {
                pivot++;
            }

            Double brake = null;

            Double throttle = null;

            for (int j = pivot - 1; j > 0; j--) {

                var a = p.get(j - 1);

                var b = p.get(j);

                if (
                        b.lapDistance() < from
                                || gap(a, b)
                ) {
                    break;
                }

                if (
                        a.brake() < BRAKE
                                && b.brake() >= BRAKE
                ) {

                    brake = b.lapDistance();

                    break;
                }
            }

            for (
                    int j = max(1, pivot);
                    j < p.size();
                    j++
            ) {

                var a = p.get(j - 1);

                var b = p.get(j);

                if (
                        b.lapDistance() > to
                                || gap(a, b)
                ) {
                    break;
                }

                if (
                        a.throttle() < THROTTLE
                                && b.throttle() >= THROTTLE
                ) {

                    throttle = b.lapDistance();

                    break;
                }
            }

            result.add(
                    new CornerReading(
                            c,
                            brake,
                            throttle
                    )
            );
        }

        return result;
    }

    private boolean gap(
            TelemetryPointSnapshot a,
            TelemetryPointSnapshot b
    ) {

        double distance =
                b.lapDistance() - a.lapDistance();

        return distance <= 0
                || distance > MAX_GAP;
    }

    List<CornerComparisonDTO> align(
            List<CornerReading> ref,
            List<CornerReading> target
    ) {

        List<CornerComparisonDTO> rows =
                new ArrayList<>();

        int i = 0;

        int j = 0;

        while (
                i < ref.size()
                        || j < target.size()
        ) {

            var a = i < ref.size()
                    ? ref.get(i)
                    : null;

            var b = j < target.size()
                    ? target.get(j)
                    : null;

            if (
                    a != null
                            && b != null
                            && matches(
                            a.corner(),
                            b.corner()
                    )
            ) {

                rows.add(
                        new CornerComparisonDTO(
                                a,
                                b,

                                delta(
                                        a.brakeAt(),
                                        b.brakeAt()
                                ),

                                b.corner().minimumSpeed()
                                        - a.corner().minimumSpeed(),

                                delta(
                                        a.throttleAt(),
                                        b.throttleAt()
                                ),

                                null
                        )
                );

                i++;

                j++;

            } else if (
                    b == null
                            || (
                            a != null
                                    && a.corner().exitDistance()
                                    <= b.corner().exitDistance()
                    )
            ) {

                rows.add(
                        new CornerComparisonDTO(
                                a,
                                null,
                                null,
                                null,
                                null,
                                null
                        )
                );

                i++;

            } else {

                rows.add(
                        new CornerComparisonDTO(
                                null,
                                b,
                                null,
                                null,
                                null,
                                null
                        )
                );

                j++;
            }
        }

        return rows;
    }

    private boolean matches(
            CornerDTO a,
            CornerDTO b
    ) {

        double overlap =
                min(
                        a.exitDistance(),
                        b.exitDistance()
                )
                        - max(
                        a.entryDistance(),
                        b.entryDistance()
                );

        double length = max(
                a.exitDistance() - a.entryDistance(),
                b.exitDistance() - b.entryDistance()
        );

        return a.direction().equals(b.direction())

                && overlap > length / 2

                && abs(
                a.apexDistance()
                        - b.apexDistance()
        ) <= min(60, length / 2);
    }

    private Double delta(
            Double ref,
            Double target
    ) {

        return ref == null || target == null
                ? null
                : target - ref;
    }
}