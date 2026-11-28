package az.apexcoach.api.simulation.internal.acc;

import az.apexcoach.api.simulation.NormalizedLap;
import az.apexcoach.api.simulation.SimulationPayload;
import az.apexcoach.api.simulation.SimulationType;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class AccLapBuilder {

    // ACC lap building
    public List<NormalizedLap> build(Object packets) {
        List<?> mappedPackets = SimulationPayload.requirePackets(packets, SimulationType.ASSETTO_CORSA_COMPETIZIONE);

        throw new UnsupportedOperationException(
                "ACC lap building not implemented yet (%d mapped packet(s))".formatted(mappedPackets.size()));
    }
}