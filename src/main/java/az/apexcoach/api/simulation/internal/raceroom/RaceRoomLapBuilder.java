package az.apexcoach.api.simulation.internal.raceroom;

import az.apexcoach.api.simulation.NormalizedLap;
import az.apexcoach.api.simulation.SimulationPayload;
import az.apexcoach.api.simulation.SimulationType;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class RaceRoomLapBuilder {

    // RaceRoom lap building
    public List<NormalizedLap> build(Object packets) {
        List<?> mappedPackets = SimulationPayload.requirePackets(packets, SimulationType.RACE_ROOM);

        throw new UnsupportedOperationException(
                "RaceRoom lap building not implemented yet (%d mapped packet(s))".formatted(mappedPackets.size()));
    }
}