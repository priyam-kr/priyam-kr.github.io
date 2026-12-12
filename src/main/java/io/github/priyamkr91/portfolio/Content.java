package io.github.priyamkr91.portfolio;

import java.io.IOException;
import java.net.URI;
import java.util.*;

/** Typed, validated profile and expertise data loaded from UTF-8 properties. */
record Content(Profile profile, List<Expertise> cases, Properties pages) {
    record Profile(String name, String firstName, String role, String email, String linkedin,
                   String github, String experience, String qualification, String siteUrl) {}
    record Expertise(String id, String category, String domain, String title, String summary,
                     String result, String label, String challenge, List<String> contributions,
                     String outcome, String scope, String takeaway, List<String> tools,
                     List<String> capabilities, String evidence, String profileSummary) {}

    static String require(Properties props, String key) {
        String value = props.getProperty(key);
        if (value == null || value.isBlank()) throw new IllegalArgumentException("Missing value: " + key);
        return value;
    }
    static List<String> list(Properties props, String key) {
        int count = Integer.parseInt(require(props, key + ".count"));
        if (count < 1 || count > 100) throw new IllegalArgumentException("Invalid list length: " + key);
        var items = new ArrayList<String>();
        for (int i = 1; i <= count; i++) items.add(require(props, key + "." + i));
        return List.copyOf(items);
    }
    static String https(String input) {
        URI uri = URI.create(input);
        if (!"https".equals(uri.getScheme()) || uri.getHost() == null || uri.getUserInfo() != null)
            throw new IllegalArgumentException("Expected public HTTPS URL: " + input);
        return input;
    }
    static String siteUrl(String input) {
        URI uri=URI.create(https(input));
        if(uri.getQuery()!=null || uri.getFragment()!=null)
            throw new IllegalArgumentException("Site URL must not contain a query or fragment");
        return input.endsWith("/") ? input : input+"/";
    }
    static Content load() throws IOException {
        Properties p = Resources.properties("content/profile.properties");
        String site = siteUrl(require(p, "siteUrl"));
        String email = require(p, "email");
        if (!email.matches("[^\\s<>@]+@[^\\s<>@]+\\.[^\\s<>@]+")) throw new IllegalArgumentException("Invalid email");
        Profile profile = new Profile(require(p,"name"), require(p,"firstName"), require(p,"role"), email,
                https(require(p,"linkedin")), https(require(p,"github")), require(p,"experience"),
                require(p,"qualification"), site);
        String ids = require(Resources.properties("content/cases.properties"), "case.ids");
        Set<String> seen = new HashSet<>();
        List<Expertise> cases = new ArrayList<>();
        Set<String> categories = Set.of("data","systems","diagnostics","product");
        for (String raw : ids.split(",")) {
            String id = raw.strip();
            if (!id.matches("[a-z0-9]+(?:-[a-z0-9]+)*") || !seen.add(id)) throw new IllegalArgumentException("Invalid or duplicate case ID: " + id);
            Properties c = Resources.properties("content/cases/" + id + ".properties");
            String category = require(c,"category");
            if (!id.equals(require(c,"id")) || !Arrays.stream(category.split("\\s+")).allMatch(categories::contains))
                throw new IllegalArgumentException("Invalid case metadata: " + id);
            cases.add(new Expertise(id,category,require(c,"domain"),require(c,"title"),require(c,"summary"),
                    require(c,"result"),require(c,"label"),require(c,"challenge"),list(c,"contributions"),
                    require(c,"outcome"),require(c,"scope"),require(c,"takeaway"),list(c,"tools"),
                    list(c,"capabilities"),require(c,"evidence"),require(c,"profileSummary")));
        }
        if (cases.isEmpty()) throw new IllegalArgumentException("No expertise records");
        return new Content(profile,List.copyOf(cases),Resources.properties("content/pages.properties"));
    }
}
