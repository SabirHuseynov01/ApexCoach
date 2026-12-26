import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;

import static java.lang.Math.*;

// From the repository root: java samples/TelemetrySampleGenerator.java
public class TelemetrySampleGenerator {
    private static final int[] STRAIGHT = {700, 350, 700, 350};
    private static final int[] TURN = {80, 155, 80, 155};
    private static final int LENGTH = 2570;
    private static final int STEP = 5;
    private static final double LIMIT = 58;

    record State(double speed, double curvature, double throttle, double brake, double acceleration) {}

    private static double cornerSpeed(int lap, int turn) {
        double speed = turn % 2 == 0 ? 25 : 34;
        return lap == 4 && turn == 2 ? speed - 4 : speed;
    }

    private static State at(int lap, int distance) {
        int d = (distance + 350) % LENGTH;
        int turn = 0;
        while (d >= STRAIGHT[turn] + TURN[turn]) {
            d -= STRAIGHT[turn] + TURN[turn];
            turn++;
        }
        double entry = cornerSpeed(lap, turn);
        int remaining = STRAIGHT[turn] - d;
        if (remaining <= 0) {
            return new State(entry, PI / (2 * TURN[turn]), 0.24, 0, 0);
        }
        int previous = (turn + 3) % 4;
        double exit = cornerSpeed(lap, previous);
        int delay = lap == 3 && previous == 1 ? 20 : 0;
        double accel = lap == 5 ? 5.2 : 5.5;
        double decel = lap == 2 && turn == 0 ? 9 : 10;
        double accelerating = sqrt(exit * exit + 2 * accel * max(0, d - delay));
        double braking = sqrt(entry * entry + 2 * decel * remaining);
        if (braking < min(LIMIT, accelerating)) {
            return new State(braking, 0, 0, decel / 12, -decel);
        }
        if (d < delay) return new State(exit, 0, 0, 0, 0);
        return new State(min(LIMIT, accelerating), 0, 1, 0, accelerating < LIMIT ? accel : 0);
    }

    public static void main(String[] args) throws IOException {
        Path file = Path.of("samples", "sample-telemetry.csv");
        try (var out = Files.newBufferedWriter(file)) {
            out.write("time,lap,lapTime,distance,speed,rpm,gear,throttle,brake,clutch,"
                    + "steering,latG,longG,vertG,x,y,z,yaw,pitch,roll,valid\n");
            double start = 0;
            for (int lap = 1; lap <= 6; lap++) {
                double time = 0, x = 0, z = 0, yaw = 0;
                State previous = at(lap, 0);
                for (int d = 0; d <= LENGTH; d += STEP) {
                    State s = at(lap, d);
                    if (d > 0) {
                        time += 2.0 * STEP / (previous.speed + s.speed);
                        double angle = previous.curvature * STEP;
                        x += STEP * cos(yaw + angle / 2);
                        z += STEP * sin(yaw + angle / 2);
                        yaw += angle;
                    }
                    double kmh = s.speed * 3.6;
                    int gear = 1 + (int) (kmh / 35);
                    out.write(String.format(Locale.ROOT,
                            "%.6f,%d,%.6f,%d,%.3f,%d,%d,%.4f,%.4f,0,%.3f,%.3f,%.3f,0,%.3f,0,%.3f,%.4f,0,0,%b%n",
                            start + time, lap, time, d, kmh, (int) (6000 + kmh % 35 * 100), gear,
                            s.throttle, s.brake, toDegrees(atan(2.8 * s.curvature)),
                            s.speed * s.speed * s.curvature / 9.81, s.acceleration / 9.81,
                            x, z, yaw, lap != 6));
                    previous = s;
                }
                start += time;
            }
        }
    }
}
