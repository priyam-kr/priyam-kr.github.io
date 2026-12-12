package io.github.priyamkr91.portfolio;

import java.io.IOException;
import java.nio.file.*;
import java.util.*;
import java.util.regex.*;

/** Build-time checks for generated local links, fragment targets, duplicate IDs and privacy exclusions. */
final class SiteValidator {
    private static final Pattern ID=Pattern.compile("\\sid=\"([^\"]+)\"");
    private static final Pattern LINK=Pattern.compile("\\s(?:href|src)=\"([^\"]+)\"");
    private SiteValidator() {}
    static void validate(Path output,Content content) throws IOException {
        Map<String,Set<String>> ids=new HashMap<>();
        Map<String,String> pages=new HashMap<>();
        for(String page:PortfolioBuilder.PAGES) {
            String file=page+".html", source=Files.readString(output.resolve(file));
            if(Templates.unresolved(source)) throw new IllegalStateException("Unresolved token in "+file);
            String lower=source.toLowerCase(Locale.ROOT);
            for(String excluded:List.of("beehive systems","priyamcodez","mos server","waspsource.beesys")) {
                if(lower.contains(excluded)) throw new IllegalStateException("Excluded content in "+file+": "+excluded);
            }
            Set<String> found=new HashSet<>(); Matcher m=ID.matcher(source);
            while(m.find()) if(!found.add(m.group(1))) throw new IllegalStateException("Duplicate ID "+m.group(1)+" in "+file);
            ids.put(file,found); pages.put(file,source);
        }
        for(var entry:pages.entrySet()) {
            Matcher matcher=LINK.matcher(entry.getValue());
            while(matcher.find()) {
                String url=matcher.group(1);
                if(url.matches("^[a-zA-Z][a-zA-Z0-9+.-]*:.*")||url.startsWith("//")) continue;
                String[] parts=url.split("#",2);
                String file=parts[0].split("\\?",2)[0];
                if(file.isEmpty()) file=entry.getKey();
                Path path=output.resolve(file).normalize();
                if(!path.startsWith(output)||!Files.isRegularFile(path)) throw new IllegalStateException("Invalid local link in "+entry.getKey()+": "+url);
                if(parts.length>1&&!parts[1].isEmpty()&&ids.containsKey(file)&&!ids.get(file).contains(parts[1]))
                    throw new IllegalStateException("Missing fragment in "+entry.getKey()+": "+url);
            }
        }
        for(var entry:pages.entrySet()) {
            String expected=content.profile().siteUrl()+(entry.getKey().equals("index.html")?"":entry.getKey());
            if(!entry.getValue().contains("<link rel=\"canonical\" href=\""+Templates.html(expected)+"\">"))
                throw new IllegalStateException("Missing or incorrect canonical URL in "+entry.getKey());
        }
        if(!Files.readString(output.resolve("robots.txt")).contains("Sitemap: "+content.profile().siteUrl()+"sitemap.xml"))
            throw new IllegalStateException("Crawler sitemap URL is incorrect");
    }
}
