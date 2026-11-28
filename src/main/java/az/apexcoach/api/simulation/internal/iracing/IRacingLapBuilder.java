package az.apexcoach.api.simulation.internal.iracing;

import az.apexcoach.api.simulation.NormalizedLap;
import az.apexcoach.api.simulation.SimulationPayload;
import az.apexcoach.api.simulation.SimulationType;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class IRacingLapBuilder {

    // iRacing lap building
    public List<NormalizedLap> build(Object packets) {
        List<?> mappedPackets = SimulationPayload.requirePackets(packets, SimulationType.IRACING);

        throw new UnsupportedOperationException(
                "iRacing lap building not implemented yet (%d mapped packet(s))".formatted(mappedPackets.size()));
    }
}