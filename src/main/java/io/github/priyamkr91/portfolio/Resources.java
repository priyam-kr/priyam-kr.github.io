package io.github.priyamkr91.portfolio;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.Properties;

/** Reads packaged resources, including when the generator runs from its JAR. */
final class Resources {
    private Resources() {}
    static byte[] bytes(String name) throws IOException {
        try (InputStream stream = Resources.class.getClassLoader().getResourceAsStream(name)) {
            if (stream == null) throw new FileNotFoundException("Missing resource: " + name);
            return stream.readAllBytes();
        }
    }
    static String text(String name) throws IOException {
        return new String(bytes(name), StandardCharsets.UTF_8);
    }
    static Properties properties(String name) throws IOException {
        Properties result = new Properties();
        try (Reader reader = new StringReader(text(name))) { result.load(reader); }
        return result;
    }
}
