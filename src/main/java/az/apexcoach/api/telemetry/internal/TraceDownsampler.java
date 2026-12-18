package az.apexcoach.api.telemetry.internal;

/**
 * Picks evenly spaced sample indices so a long trace can be sent to the browser at a
 * bounded size. The first and the last sample are always kept.
 */
public final class TraceDownsampler {

    private TraceDownsampler() {
    }

    /**
     * @param total number of available samples
     * @param max   upper bound of samples to return (values below 2 are treated as 2)
     * @return strictly increasing indices into the original sample list
     */
    public static int[] indices(int total, int max) {
        if (total <= 0) {
            return new int[0];
        }

        int limit = Math.max(2, max);

        if (total <= limit) {
            int[] all = new int[total];
            for (int i = 0; i < total; i++) {
                all[i] = i;
            }
            return all;
        }

        int[] picked = new int[limit];
        double step = (total - 1) / (double) (limit - 1);

        for (int i = 0; i < limit; i++) {
            picked[i] = (int) Math.round(i * step);
        }
        picked[limit - 1] = total - 1;

        return picked;
    }
}