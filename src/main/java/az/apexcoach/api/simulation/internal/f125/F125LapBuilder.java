package az.apexcoach.api.simulation.internal.f125;

import az.apexcoach.api.simulation.NormalizedLap;
import az.apexcoach.api.simulation.SimulationPayload;
import az.apexcoach.api.simulation.SimulationType;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class F125LapBuilder {

    // F1 25 lap building
    public List<NormalizedLap> build(Object packets) {
        List<?> mappedPackets = SimulationPayload.requirePackets(packets, SimulationType.F1_25);

        throw new UnsupportedOperationException(
                "F1 25 lap building not implemented yet (%d mapped packet(s))".formatted(mappedPackets.size()));
    }
}