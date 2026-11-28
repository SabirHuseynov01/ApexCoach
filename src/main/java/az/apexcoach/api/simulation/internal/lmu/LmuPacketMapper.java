package az.apexcoach.api.simulation.internal.lmu;

import az.apexcoach.api.simulation.SimulationPayload;
import az.apexcoach.api.simulation.SimulationType;
import org.springframework.stereotype.Component;

@Component
public class LmuPacketMapper {

    // LMU packet mapping
    public Object map(byte[] raw) {
        byte[] payload = SimulationPayload.requireBytes(raw, SimulationType.LE_MANS_ULTIMATE);

        throw new UnsupportedOperationException(
                "LMU packet mapping not implemented yet (%d bytes received)".formatted(payload.length));
    }
}