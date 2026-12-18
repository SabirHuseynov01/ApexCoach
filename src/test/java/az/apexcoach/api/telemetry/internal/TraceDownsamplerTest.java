package az.apexcoach.api.telemetry.internal;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TraceDownsamplerTest {

    @Test
    void returnsAllIndicesWhenWithinLimit() {
        assertArrayEquals(new int[]{0, 1, 2}, TraceDownsampler.indices(3, 100));
        assertArrayEquals(new int[]{0, 1, 2}, TraceDownsampler.indices(3, 3));
    }

    @Test
    void returnsEmptyForNoSamples() {
        assertEquals(0, TraceDownsampler.indices(0, 100).length);
    }

    @Test
    void keepsFirstAndLastAndStaysWithinLimit() {
        int[] picked = TraceDownsampler.indices(5400, 2000);

        assertEquals(2000, picked.length);
        assertEquals(0, picked[0]);
        assertEquals(5399, picked[picked.length - 1]);
    }

    @Test
    void indicesAreStrictlyIncreasing() {
        int[] picked = TraceDownsampler.indices(10_001, 1_999);

        for (int i = 1; i < picked.length; i++) {
            assertTrue(picked[i] > picked[i - 1], "index " + i + " is not increasing");
        }
    }

    @Test
    void tinyLimitStillKeepsBothEnds() {
        assertArrayEquals(new int[]{0, 9}, TraceDownsampler.indices(10, 1));
    }
}