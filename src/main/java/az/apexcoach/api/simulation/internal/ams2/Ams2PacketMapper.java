package az.apexcoach.api.simulation.internal.ams2;

import az.apexcoach.api.simulation.SimulationPayload;
import az.apexcoach.api.simulation.SimulationType;
import org.springframework.stereotype.Component;

@Component
public class Ams2PacketMapper {

    // AMS2 packet mapping
    public Object map(byte[] raw) {
        byte[] payload = SimulationPayload.requireBytes(raw, SimulationType.AUTOMOBILISTA_2);

        throw new UnsupportedOperationException(
                "AMS2 packet mapping not implemented yet (%d bytes received)".formatted(payload.length));
    }
}