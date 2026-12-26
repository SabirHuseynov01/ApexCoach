package az.apexcoach.api.simulation.internal.generic;

import az.apexcoach.api.simulation.NormalizedTelemetry;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import shared.error.TelemetryParseException;

import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.*;

class CsvImportTest {

    private static final String HEADER = "time,lap,lapTime,distance,speed,throttle,brake\n";
    private final GenericCsvAdapter adapter =
            new GenericCsvAdapter(new GenericCsvParser(), new GenericCsvLapBuilder());

    private NormalizedTelemetry parse(String csv) {
        return adapter.parse(csv.getBytes(StandardCharsets.UTF_8));
    }

    @Test
    void acceptsBomAliasesQuotedFieldsAndTrailingBlanks() {
        var session = parse("\uFEFFSession_Time,Lap Number,lapTime,lapDistance,speedMps,"
                + "throttle,brakePct,note,rpm\n"
                + "0,1,0,0,\"50\",1,0.5,\"a,b\",\n"
                + "0.5,1,0.5,25,50,80,0,ok,7200\n");

        var first = session.laps().getFirst().points().getFirst();
        assertEquals(180, first.speed());
        assertEquals(0.01, first.throttle(), 1e-9);
        assertEquals(0.005, first.brake(), 1e-9);
        assertEquals(0, first.rpm());
        var q = session.quality();
        assertEquals(25, q.missingFieldCount()); // 12 absent columns × 2 rows + 1 blank
        assertTrue(q.incompleteChannels().contains("rpm"));
        assertFalse(q.hasPosition());
        assertFalse(q.hasGForce());
        assertFalse(q.hasLapValidity());
        assertEquals(2, q.sampleRateHz());
    }

    @Test
    void lastDuplicateWinsButAnInvalidFlagSurvives() {
        var session = parse(HEADER.strip() + ",valid\n" + """
                0,1,0,0,100,1,0,true
                1,1,1,25,90,0,1,false
                1.2,1,1.2,25,80,0,1,true
                2,2,0,0,110,1,0,1
                3,2,1,30,115,1,0,1
                """);
        var first = session.laps().getFirst();
        assertEquals(2, first.points().size());
        assertEquals(80, first.points().getLast().speed());
        assertEquals(1.2, first.lapTime(), 1e-9);
        assertFalse(first.isValid());
        assertTrue(session.laps().getLast().isValid());
        assertEquals(1, session.quality().duplicateDistances());
        assertEquals(1, session.quality().invalidLapCount());
    }

    @ParameterizedTest
    @CsvSource({"1,100,true", "1.01,100,false", "1,101,false"})
    void checksBothStartLimits(double time, double distance, boolean valid) {
        var session = parse(HEADER + time + ",1," + time + "," + distance + ",100,1,0\n"
                + "2,1,2,130,100,1,0\n");
        assertEquals(valid, session.laps().getFirst().isValid());
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "0.9,2,2,20,90,1,0 | time",
            "2,2,0.5,20,90,1,0 | lapTime",
            "2,2,2,9,90,1,0    | distance",
            "2,1,2,20,90,1,0   | lap",
            "1,2,2,20,90,1,0   | time/lapTime",
            "2,2,1,20,90,1,0   | time/lapTime"
    })
    void rejectsBrokenOrder(String row, String field) {
        var ex = assertThrows(TelemetryParseException.class,
                () -> parse(HEADER + "1,2,1,10,100,1,0\n" + row));
        assertTrue(ex.getMessage().startsWith("Line 3, " + field + ":"));
    }

    @Test
    void rejectsMalformedFilesBeforeBuildingLaps() {
        rejects(HEADER, "no telemetry rows");
        rejects(HEADER.replace("speed,", ""), "Missing CSV columns: speed");
        rejects(HEADER.strip() + ",speedMph\n", "duplicate column");
        rejects(HEADER + "0,1,0,0,100,1", "expected 7 columns");
        rejects(HEADER + "0,1,0,0,\"100,1,0", "unclosed quote");
        rejects(HEADER + "0,1,0,0,100,1,0\n1,1,1,0,90,1,0", "two distinct distances");
    }

    private void rejects(String csv, String reason) {
        var ex = assertThrows(TelemetryParseException.class, () -> parse(csv));
        assertTrue(ex.getMessage().contains(reason), ex.getMessage());
    }
}