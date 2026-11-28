package az.apexcoach.api.simulation.internal.raceroom;

import az.apexcoach.api.simulation.SimulationPayload;
import az.apexcoach.api.simulation.SimulationType;
import org.springframework.stereotype.Component;

@Component
public class RaceRoomPacketMapper {

    // RaceRoom packet mapping
    public Object map(byte[] raw) {
        byte[] payload = SimulationPayload.requireBytes(raw, SimulationType.RACE_ROOM);

        throw new UnsupportedOperationException(
                "RaceRoom packet mapping not implemented yet (%d bytes received)".formatted(payload.length));
    }
}