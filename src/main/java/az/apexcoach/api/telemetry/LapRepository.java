package az.apexcoach.api.telemetry;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface LapRepository extends JpaRepository<LapEntity, UUID> {

    List<LapEntity> findByTelemetryFileIdOrderByLapNumberAsc(UUID telemetryFileId);

    /**
     * Lap count and best valid lap time per telemetry file, in one query (no N+1).
     * Files without laps are simply absent from the result.
     */
    @Query("""
            select l.telemetryFile.id as telemetryFileId,
                   count(l) as lapCount,
                   min(case when l.valid = true and l.lapTime > 0 then l.lapTime end) as bestLapTime
            from LapEntity l
            where l.telemetryFile.id in :fileIds
            group by l.telemetryFile.id
            """)
    List<FileLapStats> summarizeByTelemetryFileIds(@Param("fileIds") Collection<UUID> fileIds);

    interface FileLapStats {
        UUID getTelemetryFileId();

        long getLapCount();

        Double getBestLapTime();
    }
}