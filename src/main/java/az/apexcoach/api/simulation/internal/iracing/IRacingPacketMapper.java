package az.apexcoach.api.simulation.internal.iracing;

import az.apexcoach.api.simulation.SimulationPayload;
import az.apexcoach.api.simulation.SimulationType;
import org.springframework.stereotype.Component;

@Component
public class IRacingPacketMapper {

    // iRacing packet mapping
    public Object map(byte[] raw) {
        byte[] payload = SimulationPayload.requireBytes(raw, SimulationType.IRACING);

        throw new UnsupportedOperationException(
                "iRacing packet mapping not implemented yet (%d bytes received)".formatted(payload.length));
    }
}