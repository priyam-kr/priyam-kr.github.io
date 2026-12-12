package io.github.priyamkr91.portfolio;

import java.io.IOException;
import java.util.*;
import java.util.regex.*;
import java.util.stream.Collectors;

/** Small strict template engine: content is escaped, generated markup is inserted explicitly. */
final class Templates {
    private static final Pattern TOKEN = Pattern.compile("@@([A-Z0-9_]+)@@");
    private Templates() {}
    static String html(String value) {
        return value.replace("&","&amp;").replace("<","&lt;").replace(">","&gt;")
                    .replace("\"","&quot;").replace("'","&#x27;");
    }
    static String json(String value) {
        StringBuilder out = new StringBuilder("\"");
        for (char ch : value.toCharArray()) {
            switch (ch) {
                case '"' -> out.append("\\\"");
                case '\\' -> out.append("\\\\");
                case '\n' -> out.append("\\n");
                case '\r' -> out.append("\\r");
                case '\t' -> out.append("\\t");
                default -> { if (ch < 32 || ch == '<' || ch == '>' || ch == '&' || ch == '\u2028' || ch == '\u2029') out.append(String.format("\\u%04x", (int) ch)); else out.append(ch); }
            }
        }
        return out.append('"').toString();
    }
    static String render(String source, Map<String,String> values) {
        Matcher matcher = TOKEN.matcher(source);
        StringBuilder out = new StringBuilder();
        while (matcher.find()) {
            String value = values.get(matcher.group(1));
            if (value == null) throw new IllegalArgumentException("Missing template token: " + matcher.group(1));
            matcher.appendReplacement(out,Matcher.quoteReplacement(value));
        }
        matcher.appendTail(out);
        return out.toString();
    }
    static String template(String name, Map<String,String> values) throws IOException {
        return render(Resources.text("templates/"+name+".html"),values);
    }
    static String list(List<String> values) {
        return values.stream().map(x -> "<li>"+html(x)+"</li>").collect(Collectors.joining());
    }
    static boolean unresolved(String value) { return TOKEN.matcher(value).find(); }
}
