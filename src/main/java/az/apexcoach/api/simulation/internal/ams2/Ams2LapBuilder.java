package az.apexcoach.api.simulation.internal.ams2;

import az.apexcoach.api.simulation.NormalizedLap;
import az.apexcoach.api.simulation.SimulationPayload;
import az.apexcoach.api.simulation.SimulationType;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class Ams2LapBuilder {

    // AMS2 lap building
    public List<NormalizedLap> build(Object packets) {
        List<?> mappedPackets = SimulationPayload.requirePackets(packets, SimulationType.AUTOMOBILISTA_2);

        throw new UnsupportedOperationException(
                "AMS2 lap building not implemented yet (%d mapped packet(s))".formatted(mappedPackets.size()));
    }
}