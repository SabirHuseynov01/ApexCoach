package az.apexcoach.api.simulation.internal.rennsport;

import az.apexcoach.api.simulation.SimulationPayload;
import az.apexcoach.api.simulation.SimulationType;
import org.springframework.stereotype.Component;

@Component
public class RennsportPacketMapper {

    // Rennsport packet mapping
    public Object map(byte[] raw) {
        byte[] payload = SimulationPayload.requireBytes(raw, SimulationType.RENNSPORT);

        throw new UnsupportedOperationException(
                "Rennsport packet mapping not implemented yet (%d bytes received)".formatted(payload.length));
    }
}