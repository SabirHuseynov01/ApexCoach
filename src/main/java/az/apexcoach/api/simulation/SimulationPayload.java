package az.apexcoach.api.simulation;

import shared.error.ValidationException;

import java.util.List;


public final class SimulationPayload {

    private SimulationPayload() {
    }

    public static byte[] requireBytes(byte[] raw, SimulationType simulationType) {
        if (raw == null || raw.length == 0) {
            throw new ValidationException(simulationType + " telemetry payload is empty");
        }

        return raw;
    }

    public static List<?> requirePackets(Object packets, SimulationType simulationType) {
        if (!(packets instanceof List<?> mappedPackets) || mappedPackets.isEmpty()) {
            throw new ValidationException(simulationType + " packet payload is empty");
        }

        return mappedPackets;
    }
}