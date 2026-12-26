package az.apexcoach.api.telemetry.internal;

import az.apexcoach.api.telemetry.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import shared.error.NotFoundException;

import java.util.List;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class TelemetryLapPortAdapter implements TelemetryLapPort {

    private final LapRepository lapRepository;

    private final TelemetryPointRepository telemetryPointRepository;

    @Override
    @Transactional(readOnly = true)
    public UUID requireOwnedLap(
            UUID lapId,
            String email
    ) {

        var lap = lapRepository.findById(lapId)
                .orElseThrow(
                        () -> new NotFoundException("Lap not found")
                );

        var file = lap.getTelemetryFile();

        if (!file.getUser().getEmail().equals(email)) {
            throw new NotFoundException("Lap not found");
        }

        return file.getId();
    }

    @Override
    @Transactional(readOnly = true)
    public List<TelemetryPointSnapshot> getPoints(
            UUID lapId
    ) {

        return telemetryPointRepository
                .findByLapIdOrderBySessionTimeAsc(lapId)
                .stream()
                .map(p -> new TelemetryPointSnapshot(
                        p.getLapDistance(),
                        p.getSpeed(),
                        p.getThrottle(),
                        p.getBrake(),
                        p.getSteeringAngle(),
                        p.getPosX(),
                        p.getPosZ(),
                        p.getLapTime()
                ))
                .toList();
    }
}