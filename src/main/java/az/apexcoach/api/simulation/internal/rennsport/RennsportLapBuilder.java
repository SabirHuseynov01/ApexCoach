package az.apexcoach.api.simulation.internal.rennsport;

import az.apexcoach.api.simulation.NormalizedLap;
import az.apexcoach.api.simulation.SimulationPayload;
import az.apexcoach.api.simulation.SimulationType;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class RennsportLapBuilder {

    // Rennsport lap building
    public List<NormalizedLap> build(Object packets) {
        List<?> mappedPackets = SimulationPayload.requirePackets(packets, SimulationType.RENNSPORT);

        throw new UnsupportedOperationException(
                "Rennsport lap building not implemented yet (%d mapped packet(s))".formatted(mappedPackets.size()));
    }
}