package az.apexcoach.api.simulation.internal.generic;

import az.apexcoach.api.simulation.*;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

import static az.apexcoach.api.simulation.internal.generic.TelemetryValidator.error;

@Component
public class GenericCsvLapBuilder {

    record Result(List<NormalizedLap> laps, TelemetryQuality quality) {}

    Result build(GenericCsvParser.Data data) {
        List<NormalizedLap> laps = new ArrayList<>();
        List<NormalizedTelemetryPoint> points = new ArrayList<>();
        int lap = 0, duplicates = 0;
        boolean valid = true;
        double lastTime = -1;
        for (var row : data.rows()) {
            int line = row.line();
            int number = (int) data.get(row, "lap");
            NormalizedTelemetryPoint point = point(data, row);
            if (number < lap) throw error(line, "lap", "lap numbers must not decrease");
            if (point.sessionTime() < lastTime) throw error(line, "time", "session time went backwards");
            if (number != lap) {
                if (!points.isEmpty()) laps.add(LapValidityDetector.finish(lap, valid, points));
                points = new ArrayList<>();
                lap = number;
                valid = true;
            } else {
                var previous = points.getLast();
                if (point.lapTime() < previous.lapTime()) {
                    throw error(line, "lapTime", "lap time went backwards");
                }
                if (point.lapDistance() < previous.lapDistance()) {
                    throw error(line, "distance", "distance went backwards within the lap");
                }
                if (point.lapDistance() == previous.lapDistance()) {
                    points.removeLast();
                    duplicates++;
                } else if (point.sessionTime() == lastTime || point.lapTime() == previous.lapTime()) {
                    throw error(line, "time/lapTime", "both clocks must advance with distance");
                }
            }
            if (data.columns().containsKey("valid") && data.get(row, "valid") == 0) valid = false;
            points.add(point);
            lastTime = point.sessionTime();
        }
        laps.add(LapValidityDetector.finish(lap, valid, points));
        var quality = TelemetryQuality.measure(laps, data.incomplete(), data.missing(),
                duplicates, data.columns().containsKey("valid"));
        return new Result(List.copyOf(laps), quality);
    }

    private NormalizedTelemetryPoint point(GenericCsvParser.Data d, GenericCsvParser.Row r) {
        var units = d.units();
        return new NormalizedTelemetryPoint(
                d.get(r, "time"), d.get(r, "laptime"), d.get(r, "distance"),
                units.speed(d.get(r, "speed"), r.line()), d.get(r, "rpm"), (int) d.get(r, "gear"),
                units.pedal("throttle", d.get(r, "throttle")),
                units.pedal("brake", d.get(r, "brake")),
                units.pedal("clutch", d.get(r, "clutch")),
                d.get(r, "steering"), d.get(r, "latg"), d.get(r, "longg"), d.get(r, "vertg"),
                d.get(r, "x"), d.get(r, "y"), d.get(r, "z"),
                d.get(r, "yaw"), d.get(r, "pitch"), d.get(r, "roll"), TyreInfo.empty());
    }
}
