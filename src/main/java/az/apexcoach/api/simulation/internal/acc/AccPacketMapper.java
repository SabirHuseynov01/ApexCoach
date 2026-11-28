package az.apexcoach.api.simulation.internal.acc;

import az.apexcoach.api.simulation.SimulationPayload;
import az.apexcoach.api.simulation.SimulationType;
import org.springframework.stereotype.Component;

@Component
public class AccPacketMapper {

    // ACC packet mapping
    public Object map(byte[] raw) {
        byte[] payload = SimulationPayload.requireBytes(raw, SimulationType.ASSETTO_CORSA_COMPETIZIONE);

        throw new UnsupportedOperationException(
                "ACC packet mapping not implemented yet (%d bytes received)".formatted(payload.length));
    }
}