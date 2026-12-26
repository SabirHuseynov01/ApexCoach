package az.apexcoach.api.telemetry;


import az.apexcoach.api.identity.UserEntity;
import az.apexcoach.api.identity.UserLookupPort;

import az.apexcoach.api.simulation.NormalizedLap;
import az.apexcoach.api.simulation.NormalizedTelemetry;
import az.apexcoach.api.simulation.SimulationType;
import az.apexcoach.api.simulation.SimulationTelemetryService;
import az.apexcoach.api.telemetry.internal.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import shared.error.NotFoundException;
import shared.error.UnsupportedSimulationException;
import shared.utils.TimeUtils;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TelemetryService {

    private static final int MIN_TRACE_POINTS = 100;
    private static final int MAX_TRACE_POINTS = 5000;

    private final TelemetryFileRepository telemetryFileRepository;
    private final LapRepository lapRepository;
    private final TelemetryPointRepository telemetryPointRepository;
    private final UserLookupPort userLookupPort;
    private final SimulationTelemetryService simulationTelemetryService;
    private final CsvTelemetryParser csvTelemetryParser;

    @Transactional
    public TelemetryUploadResponse upload(String email, SimulationType simulationType, MultipartFile file) {
        UserEntity user = userLookupPort.requireUser(email);

        if (!simulationTelemetryService.supports(simulationType)) {
            throw new UnsupportedSimulationException(
                    "Telemetry upload is not supported for: " + simulationType);
        }

        byte[] content;

        try {
            content = file.getBytes();
        } catch (IOException e) {
            throw new NotFoundException("Unable to read uploaded file");
        }

        NormalizedTelemetry normalized = parseUpload(simulationType, content);

        TelemetryFileEntity telemetryFile = TelemetryFileEntity.builder()
                .user(user)
                .simulationType(simulationType)
                .fileName(file.getOriginalFilename())
                .fileSizeBytes(file.getSize())
                .uploadedAt(Instant.now())
                .build();

        telemetryFileRepository.save(telemetryFile);

        List<LapEntity> lapEntities = normalized.laps().stream()
                .map(lap -> toLapEntity(telemetryFile, lap))
                .toList();

        lapRepository.saveAll(lapEntities);

        return new TelemetryUploadResponse(
                telemetryFile.getId(),
                simulationType,
                telemetryFile.getFileName(),
                lapEntities.size(),
                telemetryFile.getUploadedAt(),
                normalized.quality()
        );
    }

    @Transactional(readOnly = true)
    public List<LapDTO> getLaps(String email, UUID telemetryFileId) {
        TelemetryFileEntity telemetryFile = telemetryFileRepository.findById(telemetryFileId)
                .orElseThrow(() -> new NotFoundException("Telemetry file not found"));

        if (!telemetryFile.getUser().getEmail().equals(email)) {
            throw new NotFoundException("Telemetry file not found");
        }

        return lapRepository
                .findByTelemetryFileIdOrderByLapNumberAsc(telemetryFileId)
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TelemetryFileDTO> getFiles(String email) {
        List<TelemetryFileEntity> files = telemetryFileRepository.findByUserEmailOrderByUploadedAtDesc(email);

        if (files.isEmpty()) {
            return List.of();
        }

        Map<UUID, LapRepository.FileLapStats> statsByFile = lapRepository
                .summarizeByTelemetryFileIds(files.stream().map(TelemetryFileEntity::getId).toList())
                .stream()
                .collect(Collectors.toMap(LapRepository.FileLapStats::getTelemetryFileId, Function.identity()));

        return files.stream()
                .map(file -> toFileDto(file, statsByFile.get(file.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public LapTraceDTO getTrace(String email, UUID lapId, int maxPoints) {
        LapEntity lap = lapRepository.findById(lapId)
                .orElseThrow(() -> new NotFoundException("Lap not found"));

        if (!lap.getTelemetryFile().getUser().getEmail().equals(email)) {
            throw new NotFoundException("Lap not found");
        }

        List<TelemetryPointEntity> points = telemetryPointRepository.findByLapIdOrderBySessionTimeAsc(lapId);
        int limit = Math.min(Math.max(maxPoints, MIN_TRACE_POINTS), MAX_TRACE_POINTS);
        int[] picked = TraceDownsampler.indices(points.size(), limit);
        int n = picked.length;

        double[] distance = new double[n];
        double[] lapTime = new double[n];
        double[] speed = new double[n];
        double[] rpm = new double[n];
        int[] gear = new int[n];
        double[] throttle = new double[n];
        double[] brake = new double[n];
        double[] steeringAngle = new double[n];
        double[] lateralG = new double[n];
        double[] longitudinalG = new double[n];
        double[] posX = new double[n];
        double[] posY = new double[n];
        double[] posZ = new double[n];

        for (int i = 0; i < n; i++) {
            TelemetryPointEntity p = points.get(picked[i]);
            distance[i] = p.getLapDistance();
            lapTime[i] = p.getLapTime();
            speed[i] = p.getSpeed();
            rpm[i] = p.getRpm();
            gear[i] = p.getGear();
            throttle[i] = p.getThrottle();
            brake[i] = p.getBrake();
            steeringAngle[i] = p.getSteeringAngle();
            lateralG[i] = p.getLateralG();
            longitudinalG[i] = p.getLongitudinalG();
            posX[i] = p.getPosX();
            posY[i] = p.getPosY();
            posZ[i] = p.getPosZ();
        }

        return new LapTraceDTO(
                lapId, n, points.size(),
                distance, lapTime, speed, rpm, gear, throttle, brake,
                steeringAngle, lateralG, longitudinalG, posX, posY, posZ
        );
    }

    private TelemetryFileDTO toFileDto(TelemetryFileEntity file, LapRepository.FileLapStats stats) {
        Double bestLapTime = stats == null ? null : stats.getBestLapTime();

        return new TelemetryFileDTO(
                file.getId(),
                file.getSimulationType(),
                file.getFileName(),
                file.getFileSizeBytes(),
                stats == null ? 0 : (int) stats.getLapCount(),
                bestLapTime,
                TimeUtils.formatLapTime(bestLapTime),
                file.getUploadedAt()
        );
    }

    private NormalizedTelemetry parseUpload(SimulationType simulationType, byte[] content) {
        if (simulationType == SimulationType.GENERIC_CSV) {
            return csvTelemetryParser.parse(content);
        }

        return simulationTelemetryService.parse(simulationType, content);
    }

    private LapEntity toLapEntity(TelemetryFileEntity telemetryFile, NormalizedLap lap) {
        LapEntity lapEntity = LapEntity.builder()
                .telemetryFile(telemetryFile)
                .lapNumber(lap.lapNumber())
                .lapTime(lap.lapTime())
                .sector1Time(lap.sector1Time())
                .sector2Time(lap.sector2Time())
                .sector3Time(lap.sector3Time())
                .valid(lap.isValid())
                .build();

        List<TelemetryPointEntity> points = lap.points().stream()
                .map(point -> toPointEntity(lapEntity, point))
                .toList();

        lapEntity.getPoints().addAll(points);

        return lapEntity;
    }

    private TelemetryPointEntity toPointEntity(LapEntity lap, az.apexcoach.api.simulation.NormalizedTelemetryPoint p) {
        return TelemetryPointEntity.builder()
                .lap(lap)
                .sessionTime(p.sessionTime())
                .lapTime(p.lapTime())
                .lapDistance(p.lapDistance())
                .speed(p.speed())
                .rpm(p.rpm())
                .gear(p.gear())
                .throttle(p.throttle())
                .brake(p.brake())
                .clutch(p.clutch())
                .steeringAngle(p.steeringAngle())
                .lateralG(p.lateralG())
                .longitudinalG(p.longitudinalG())
                .verticalG(p.verticalG())
                .posX(p.posX())
                .posY(p.posY())
                .posZ(p.posZ())
                .yaw(p.yaw())
                .pitch(p.pitch())
                .roll(p.roll())
                .build();
    }

    private LapDTO toDto(LapEntity lap) {
        return new LapDTO(
                lap.getId(),
                lap.getLapNumber(),
                lap.getLapTime(),
                TimeUtils.formatLapTime(lap.getLapTime()),
                lap.getSector1Time(),
                lap.getSector2Time(),
                lap.getSector3Time(),
                lap.isValid()
        );
    }
}
