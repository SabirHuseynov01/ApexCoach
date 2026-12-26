package az.apexcoach.api.simulation.internal.generic;

import az.apexcoach.api.simulation.*;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.UUID;

@Component
public class GenericCsvAdapter implements SimulationTelemetryAdapter {

    private final GenericCsvParser csvParser;
    private final GenericCsvLapBuilder lapBuilder;

    public GenericCsvAdapter(GenericCsvParser csvParser, GenericCsvLapBuilder lapBuilder) {
        this.csvParser = csvParser;
        this.lapBuilder = lapBuilder;
    }

    @Override
    public SimulationType supports() {
        return SimulationType.GENERIC_CSV;
    }

    @Override
    public TelemetrySource source() {
        return TelemetrySource.FILE_UPLOAD;
    }

    @Override
    public boolean isAvailable() {
        return true;
    }

    @Override
    public NormalizedTelemetry parse(byte[] rawTelemetry) {
        var result = lapBuilder.build(csvParser.parse(rawTelemetry));
        return new NormalizedTelemetry(
                UUID.randomUUID(), supports(), source(), Instant.now(),
                new NormalizedSession("Uploaded session", "PRACTICE", null, null,
                        "Unknown track", "Unknown car", "Unknown"),
                new TrackInfo("Unknown track", null, null),
                new CarInfo("Unknown car", null, null),
                new DriverInfo("Unknown driver", null),
                new WeatherInfo("Unknown", null, null),
                result.quality(), result.laps());
    }
}
