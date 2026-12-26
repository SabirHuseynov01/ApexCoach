package az.apexcoach.api.simulation.internal.generic;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import shared.error.TelemetryParseException;

import static org.junit.jupiter.api.Assertions.*;

class CsvRulesTest {

    @ParameterizedTest
    @CsvSource({
            "speed,100,100",
            "Speed (km/h),100,100",
            "speedMps,50,180",
            "speedMph,100,160.9344"
    })
    void convertsSpeedToKmh(String header, double raw, double expected) {
        var units = new TelemetryNormalizer();
        assertEquals("speed", units.register(GenericCsvColumnMapper.map(header)));
        assertEquals(expected, units.speed(raw, 2), 1e-6);
    }

    @Test
    void pedalScaleIsPerColumnAndPerUpload() {
        var units = new TelemetryNormalizer();
        units.observe("throttle", 1);
        units.observe("throttle", 80);
        units.register("clutchpct");

        assertEquals(0.01, units.pedal("throttle", 1), 1e-9);
        assertEquals(0.80, units.pedal("throttle", 80), 1e-9);
        assertEquals(0.005, units.pedal("clutch", 0.5), 1e-9);
        assertEquals(1.0, units.pedal("brake", 1));
        assertEquals(1.0, new TelemetryNormalizer().pedal("throttle", 1));
    }

    @ParameterizedTest
    @CsvSource({
            "speed,''", "speed,NaN", "speed,Infinity", "speed,-1",
            "lap,0", "lap,1.5", "gear,-2", "valid,2",
            "brake,-0.01", "throttle,101", "clutch,abc"
    })
    void invalidCellNamesItsLineAndColumn(String key, String value) {
        var ex = assertThrows(TelemetryParseException.class,
                () -> TelemetryValidator.number(7, key, value));
        assertTrue(ex.getMessage().startsWith("Line 7, " + key + ":"));
    }

    @Test
    void rejectsOverflowDuringConversion() {
        var units = new TelemetryNormalizer();
        units.register("speedmps");
        assertThrows(TelemetryParseException.class, () -> units.speed(Double.MAX_VALUE, 2));
    }
}