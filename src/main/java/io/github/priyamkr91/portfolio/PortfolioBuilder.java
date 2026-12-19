package io.github.priyamkr91.portfolio;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import static io.github.priyamkr91.portfolio.Templates.*;

/** Generates the actual portfolio pages from profile data, expertise records and reusable components. */
public final class PortfolioBuilder {
    static final List<String> PAGES = List.of("index","case-studies","profile","404");
    static final List<String> ASSETS = List.of("style.css","site.js","favicon.svg","meadow.webp","computer.webp","Priyam-Kumar-QA-Resume.pdf");
    private final Content content;
    public PortfolioBuilder() throws IOException { this(Content.load()); }
    PortfolioBuilder(Content content) { this.content=content; }
    private Map<String,String> profileValues() {
        var p=content.profile();
        return new HashMap<>(Map.of("GITHUB",html(p.github()),"NAME",html(p.name()),"FIRST_NAME",html(p.firstName()),"EMAIL",html(p.email()),
                "LINKEDIN",html(p.linkedin()),"EXPERIENCE",html(p.experience()),"SITE_URL",html(p.siteUrl()),
                "PROFILE_ROLE",html(p.role()),"QUALIFICATION",html(p.qualification())));
    }
    private Map<String,String> caseValues(Content.Expertise c) throws IOException {
        Map<String,String> m=new HashMap<>();
        Map<String,String> fields=Map.ofEntries(Map.entry("ID",c.id()),Map.entry("CATEGORY",c.category()),
                Map.entry("DOMAIN",c.domain()),Map.entry("TITLE",c.title()),Map.entry("SUMMARY",c.summary()),
                Map.entry("RESULT",c.result()),Map.entry("LABEL",c.label()),Map.entry("CHALLENGE",c.challenge()),
                Map.entry("OUTCOME",c.outcome()),Map.entry("EVIDENCE",c.evidence()),Map.entry("SCOPE",c.scope()),Map.entry("TAKEAWAY",c.takeaway()));
        fields.forEach((key,value)->m.put(key,html(value)));
        m.put("ICON",switch(c.id()){
            case "database-migrations" -> "database";
            case "automation-scripting" -> "terminal";
            case "crash-diagnostics" -> "search";
            case "live-meeting-workflows" -> "network";
            case "licensing-notifications" -> "mail";
            case "memory-reliability" -> "graph";
            case "video-streaming" -> "media";
            case "desktop-regressions" -> "desktop";
            default -> "checklist";
        });
        m.put("CAPABILITIES",list(c.capabilities()));
        m.put("CONTRIBUTIONS",list(c.contributions()));
        m.put("TOOLS","<ul class=\"tool-chips\" aria-label=\"Tools and methods\">"+list(c.tools())+"</ul>");
        return m;
    }
    public String page(String name) throws IOException {
        if(!PAGES.contains(name)) throw new IllegalArgumentException("Unknown page: "+name);
        var p=content.profile();
        var values=profileValues();
        values.put("TITLE",html(Content.require(content.pages(),name+".title")));
        values.put("DESCRIPTION",html(Content.require(content.pages(),name+".description")));
        values.put("PAGE_URL",html(pageUrl(name)));
        // Pages may serve 404.html from nested paths. Resolve its icons and scripts at the site root.
        values.put("BASE",name.equals("404")?"<base href=\""+html(p.siteUrl())+"\">":"");
        values.put("CANONICAL","<link rel=\"canonical\" href=\""+html(pageUrl(name))+"\">");
        values.put("INITIAL",switch(name) {
            case "profile" -> "profile";
            case "case-studies" -> "work";
            case "404" -> "missing";
            default -> "desktop";
        });
        var cards=new StringBuilder();
        var studies=new StringBuilder();
        var profile=new StringBuilder();
        for(var c:content.cases()) {
            var fields=caseValues(c);
            cards.append(template("card",fields));
            studies.append(template("detail",fields));
            profile.append("<li><strong>").append(html(c.domain())).append(".</strong> ").append(html(c.profileSummary())).append("</li>");
        }
        values.put("CARDS",cards.toString());
        values.put("FULL_STUDIES",studies.toString());
        values.put("PROFILE_CASES",profile.toString());
        values.put("CASE_COUNT",Integer.toString(content.cases().size()));
        for (String component : List.of("icons","testing-lens","profile","case-studies","contact","nav","footer"))
            values.put(component.toUpperCase(Locale.ROOT).replace('-','_'),template(component,values));
        values.put("MISSING",name.equals("404")?template("404",values):"");
        values.put("SCHEMA",template("person-schema",Map.of("JSON_NAME",json(p.name()),"JSON_ROLE",json(p.role()),
                "JSON_EMAIL",json(p.email()),"JSON_LINKEDIN",json(p.linkedin()))));
        String result=template("head",values)+template("index",values);
        if(unresolved(result)) throw new IllegalStateException("Unresolved token in "+name);
        return result;
    }
    String pageUrl(String name) {
        if(!PAGES.contains(name)) throw new IllegalArgumentException("Unknown page: "+name);
        return content.profile().siteUrl() + (name.equals("index") ? "" : name+".html");
    }
    private String sitemap() {
        StringBuilder xml=new StringBuilder("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n");
        for(String page:PAGES) {
            if(!page.equals("404")) xml.append("  <url><loc>").append(html(pageUrl(page))).append("</loc></url>\n");
        }
        return xml.append("</urlset>\n").toString();
    }
    public void build(Path output) throws IOException {
        output=output.toAbsolutePath().normalize();
        Files.createDirectories(output.resolve("assets"));
        for(String page:PAGES) Files.writeString(output.resolve(page+".html"),page(page),StandardCharsets.UTF_8);
        for(String asset:ASSETS) Files.write(output.resolve("assets").resolve(asset),Resources.bytes("assets/"+asset));
        Files.writeString(output.resolve(".nojekyll"),"\n");
        Files.writeString(output.resolve("sitemap.xml"),sitemap(),StandardCharsets.UTF_8);
        Files.writeString(output.resolve("robots.txt"),"User-agent: *\nAllow: /\nSitemap: "+content.profile().siteUrl()+"sitemap.xml\n",StandardCharsets.UTF_8);
        SiteValidator.validate(output,content);
    }
    public static void main(String[] args) throws IOException {
        if(args.length>1) throw new IllegalArgumentException("Usage: PortfolioBuilder [output-directory]");
        Path output=Path.of(args.length==1?args[0]:"docs");
        PortfolioBuilder builder=new PortfolioBuilder(); builder.build(output);
        System.out.printf("Generated %d expertise areas, %d pages and %d assets in %s%n",builder.content.cases().size(),PAGES.size(),ASSETS.size(),output.toAbsolutePath());
    }
}
