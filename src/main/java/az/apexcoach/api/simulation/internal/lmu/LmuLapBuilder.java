package az.apexcoach.api.simulation.internal.lmu;

import az.apexcoach.api.simulation.NormalizedLap;
import az.apexcoach.api.simulation.SimulationPayload;
import az.apexcoach.api.simulation.SimulationType;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class LmuLapBuilder {

    // LMU lap building
    public List<NormalizedLap> build(Object packets) {
        List<?> mappedPackets = SimulationPayload.requirePackets(packets, SimulationType.LE_MANS_ULTIMATE);

        throw new UnsupportedOperationException(
                "LMU lap building not implemented yet (%d mapped packet(s))".formatted(mappedPackets.size()));
    }
}