package az.apexcoach.api.simulation.internal.generic;

import org.springframework.stereotype.Component;
import shared.error.TelemetryParseException;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Component
public class GenericCsvParser {

    record Row(int line, double[] values) {}

    record Data(List<Row> rows, Map<String, Integer> columns, Set<String> incomplete,
                int missing, TelemetryNormalizer units) {
        double get(Row row, String name) {
            Integer index = columns.get(name);
            return index == null ? 0 : row.values()[index];
        }
    }

    public Data parse(byte[] content) {
        if (content == null || content.length == 0) throw new TelemetryParseException("CSV is empty");
        try (var reader = new BufferedReader(new InputStreamReader(
                new ByteArrayInputStream(content), StandardCharsets.UTF_8.newDecoder()))) {
            String header = reader.readLine();
            if (header == null || header.isBlank()) throw new TelemetryParseException("Missing CSV header");
            List<String> names = split(header.replaceFirst("^\uFEFF", ""), 1);
            Map<String, Integer> columns = new LinkedHashMap<>();
            TelemetryNormalizer units = new TelemetryNormalizer();
            for (int i = 0; i < names.size(); i++) {
                String key = units.register(GenericCsvColumnMapper.map(names.get(i)));
                if (key.isEmpty() || columns.putIfAbsent(key, i) != null) {
                    throw new TelemetryParseException("Blank or duplicate column at position " + (i + 1));
                }
            }
            TelemetryValidator.requireColumns(columns.keySet());

            List<Row> rows = new ArrayList<>();
            Set<String> incomplete = new TreeSet<>(TelemetryValidator.OPTIONAL);
            incomplete.removeAll(columns.keySet());
            int absent = incomplete.size();
            int missing = 0;
            int line = 1;
            String text;
            while ((text = reader.readLine()) != null) {
                line++;
                if (text.isBlank()) continue;
                List<String> fields = split(text, line);
                if (fields.size() != names.size()) {
                    throw new TelemetryParseException("Line " + line + ": expected " + names.size() + " columns");
                }
                double[] values = new double[names.size()];
                missing += absent;
                for (var column : columns.entrySet()) {
                    String key = column.getKey();
                    if (!TelemetryValidator.known(key)) continue;
                    int index = column.getValue();
                    String value = fields.get(index);
                    if (value.isEmpty() && TelemetryValidator.OPTIONAL.contains(key)) {
                        missing++;
                        incomplete.add(key);
                        continue;
                    }
                    values[index] = TelemetryValidator.number(line, key, value);
                    units.observe(key, values[index]);
                }
                rows.add(new Row(line, values));
            }
            if (rows.isEmpty()) throw new TelemetryParseException("CSV has no telemetry rows");
            return new Data(rows, columns, incomplete, missing, units);
        } catch (IOException ex) {
            throw new TelemetryParseException("Cannot read CSV as UTF-8", ex);
        }
    }

    // One record per line. Preserve trailing empty cells and commas inside quotes.
    private List<String> split(String text, int line) {
        List<String> fields = new ArrayList<>();
        StringBuilder cell = new StringBuilder();
        boolean quoted = false, closed = false;
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if (quoted && c == '"' && i + 1 < text.length() && text.charAt(i + 1) == '"') {
                cell.append('"');
                i++;
            } else if (quoted && c == '"') {
                quoted = false;
                closed = true;
            } else if (!quoted && c == ',') {
                fields.add(cell.toString().trim());
                cell.setLength(0);
                closed = false;
            } else if (c == '"' && !closed && cell.toString().isBlank()) {
                quoted = true;
            } else if (c == '"' || (closed && !Character.isWhitespace(c))) {
                throw new TelemetryParseException("Line " + line + ": invalid quoting");
            } else {
                cell.append(c);
            }
        }
        if (quoted) throw new TelemetryParseException("Line " + line + ": unclosed quote");
        fields.add(cell.toString().trim());
        return fields;
    }
}
