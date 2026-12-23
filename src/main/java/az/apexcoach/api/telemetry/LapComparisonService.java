package az.apexcoach.api.telemetry;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import shared.error.ConflictException;
import shared.error.NotFoundException;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class LapComparisonService {

    private static final double BRAKE_THRESHOLD = 0.1;
    private static final double THROTTLE_THRESHOLD = 0.8;

    private final LapRepository lapRepository;
    private final TelemetryPointRepository telemetryPointRepository;

    @Transactional(readOnly = true)
    public LapComparisonDTO compare(String email, UUID referenceLapId, UUID targetLapId) {
        if (referenceLapId.equals(targetLapId)) {
            throw new ConflictException("Choose two different laps to compare");
        }

        requireOwnedLap(referenceLapId, email);
        requireOwnedLap(targetLapId, email);
        List<Sample> reference = samples(referenceLapId);
        List<Sample> target = samples(targetLapId);

        if (reference.size() < 2 || target.size() < 2) {
            throw new ConflictException("Both laps need at least two telemetry samples to compare");
        }

        List<AlignedSample> aligned = alignByDistance(reference, target);

        if (aligned.size() < 2) {
            throw new ConflictException("The laps do not have enough overlapping distance to compare");
        }

        int n = aligned.size();
        double[] distance = new double[n];
        double[] referenceTime = new double[n];
        double[] targetTime = new double[n];
        double[] delta = new double[n];
        double[] referenceSpeed = new double[n];
        double[] targetSpeed = new double[n];
        double[] referenceThrottle = new double[n];
        double[] targetThrottle = new double[n];
        double[] referenceBrake = new double[n];
        double[] targetBrake = new double[n];

        for (int i = 0; i < n; i++) {
            AlignedSample point = aligned.get(i);
            distance[i] = point.reference().distance();
            referenceTime[i] = point.reference().lapTime();
            targetTime[i] = point.target().lapTime();
            delta[i] = targetTime[i] - referenceTime[i];
            referenceSpeed[i] = point.reference().speed();
            targetSpeed[i] = point.target().speed();
            referenceThrottle[i] = point.reference().throttle();
            targetThrottle[i] = point.target().throttle();
            referenceBrake[i] = point.reference().brake();
            targetBrake[i] = point.target().brake();
        }

        return new LapComparisonDTO(
                referenceLapId,
                targetLapId,
                n,
                distance,
                referenceTime,
                targetTime,
                delta,
                referenceSpeed,
                targetSpeed,
                referenceThrottle,
                targetThrottle,
                referenceBrake,
                targetBrake,
                onsetDelta(aligned, Sample::brake, BRAKE_THRESHOLD),
                minimumSpeedDelta(aligned),
                onsetDelta(aligned, Sample::throttle, THROTTLE_THRESHOLD)
        );
    }

    private LapEntity requireOwnedLap(UUID lapId, String email) {
        LapEntity lap = lapRepository.findById(lapId)
                .orElseThrow(() -> new NotFoundException("Lap not found"));

        if (!lap.getTelemetryFile().getUser().getEmail().equals(email)) {
            throw new NotFoundException("Lap not found");
        }

        return lap;
    }

    private List<Sample> samples(UUID lapId) {
        List<Sample> result = new ArrayList<>(
                telemetryPointRepository.findByLapIdOrderBySessionTimeAsc(lapId)
                        .stream()
                        .map(point -> new Sample(
                                point.getLapDistance(),
                                point.getLapTime(),
                                point.getSpeed(),
                                point.getThrottle(),
                                point.getBrake()
                        ))
                        .toList()
        );

        result.sort(Comparator.comparingDouble(Sample::distance));
        return result;
    }

    private List<AlignedSample> alignByDistance(List<Sample> reference, List<Sample> target) {
        List<AlignedSample> aligned = new ArrayList<>();
        int upper = 1;
        double targetStart = target.get(0).distance();
        double targetEnd = target.get(target.size() - 1).distance();

        for (Sample point : reference) {
            if (point.distance() < targetStart || point.distance() > targetEnd) {
                continue;
            }

            while (upper < target.size() - 1
                    && target.get(upper).distance() < point.distance()) {
                upper++;
            }

            Sample before = target.get(upper - 1);
            Sample after = target.get(upper);
            double span = after.distance() - before.distance();
            double ratio = span <= 0
                    ? 0
                    : (point.distance() - before.distance()) / span;

            aligned.add(new AlignedSample(
                    point,
                    new Sample(
                            point.distance(),
                            interpolate(before.lapTime(), after.lapTime(), ratio),
                            interpolate(before.speed(), after.speed(), ratio),
                            interpolate(before.throttle(), after.throttle(), ratio),
                            interpolate(before.brake(), after.brake(), ratio)
                    )
            ));
        }

        return aligned;
    }

    private Double onsetDelta(
            List<AlignedSample> samples,
            SampleChannel channel,
            double threshold
    ) {
        double maxValue = samples.stream()
                .mapToDouble(point -> Math.max(
                        channel.get(point.reference()),
                        channel.get(point.target())
                ))
                .max()
                .orElse(0);

        // Accept telemetry channels represented either as 0..1 or 0..100.
        double effectiveThreshold = maxValue > 1.5 ? threshold * 100 : threshold;

        Double referenceDistance = onsetDistance(samples, channel, effectiveThreshold, true);
        Double targetDistance = onsetDistance(samples, channel, effectiveThreshold, false);

        return referenceDistance == null || targetDistance == null
                ? null
                : targetDistance - referenceDistance;
    }

    private Double onsetDistance(
            List<AlignedSample> samples,
            SampleChannel channel,
            double threshold,
            boolean reference
    ) {
        for (AlignedSample point : samples) {
            double value = channel.get(reference ? point.reference() : point.target());

            if (value >= threshold) {
                return point.reference().distance();
            }
        }

        return null;
    }

    private Double minimumSpeedDelta(List<AlignedSample> samples) {
        double referenceMinimum = samples.stream()
                .mapToDouble(point -> point.reference().speed())
                .min()
                .orElse(Double.NaN);

        double targetMinimum = samples.stream()
                .mapToDouble(point -> point.target().speed())
                .min()
                .orElse(Double.NaN);

        return Double.isNaN(referenceMinimum) || Double.isNaN(targetMinimum)
                ? null
                : targetMinimum - referenceMinimum;
    }

    private double interpolate(double from, double to, double ratio) {
        return from + (to - from) * ratio;
    }

    private record Sample(
            double distance,
            double lapTime,
            double speed,
            double throttle,
            double brake
    ) {}

    private record AlignedSample(Sample reference, Sample target) {}

    @FunctionalInterface
    private interface SampleChannel {
        double get(Sample sample);
    }
}