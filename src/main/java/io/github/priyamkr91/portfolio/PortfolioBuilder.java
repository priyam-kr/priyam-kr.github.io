package io.github.priyamkr91.portfolio;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import static io.github.priyamkr91.portfolio.Templates.*;

/** Generates the actual portfolio pages from profile data, expertise records and reusable components. */
public final class PortfolioBuilder {
    static final List<String> PAGES = List.of("index","case-studies","profile","404");
    static final List<String> ASSETS = List.of("style.css","experience.css","site.js","experience.js","enhancement.css","favicon.svg");
    private final Content content;
    public PortfolioBuilder() throws IOException { this(Content.load()); }
    PortfolioBuilder(Content content) { this.content=content; }
    private Map<String,String> profileValues() {
        var p=content.profile();
        return new HashMap<>(Map.of("NAME",html(p.name()),"FIRST_NAME",html(p.firstName()),"EMAIL",html(p.email()),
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
        m.put("CATEGORY_ICON",template("icon-"+c.category().split("\\s+")[0],Map.of()));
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
        values.put("CANONICAL","<link rel=\"canonical\" href=\""+html(pageUrl(name))+"\">");
        values.put("HOME_LINK",name.equals("index")?"#top":"index.html");
        values.put("NAV_PREFIX",name.equals("index")?"":"index.html");
        values.put("NAV",template("nav",values));
        values.put("FOOTER",template("footer",values));
        values.put("CONTACT",template("contact",values));
        StringBuilder cards=new StringBuilder(), dialogs=new StringBuilder(), index=new StringBuilder(),
                studies=new StringBuilder(), profile=new StringBuilder();
        for(var c:content.cases()) {
            var fields=caseValues(c);
            String detail=template("detail",fields);
            cards.append(template("card",fields));
            dialogs.append("<template id=\"case-template-").append(c.id()).append("\">").append(detail).append("</template>");
            index.append("<a href=\"#").append(c.id()).append("\">").append(html(c.domain())).append("</a>");
            studies.append("<article class=\"full-study\" id=\"").append(c.id()).append("\">").append(detail)
                    .append("<a class=\"text-link\" href=\"index.html#work\">Back to expertise</a></article>");
            profile.append("<li><strong>").append(html(c.domain())).append(".</strong> ").append(html(c.profileSummary())).append("</li>");
        }
        values.put("CARDS",cards.toString()); values.put("DIALOG_TEMPLATES",dialogs.toString());
        values.put("STUDY_INDEX",index.toString()); values.put("FULL_STUDIES",studies.toString());
        values.put("PROFILE_CASES",profile.toString()); values.put("CASE_COUNT",Integer.toString(content.cases().size()));
        values.put("TESTING_LENS",template("testing-lens",values));
        values.put("SCHEMA",template("person-schema",Map.of("JSON_NAME",json(p.name()),"JSON_ROLE",json(p.role()),
                "JSON_EMAIL",json(p.email()),"JSON_LINKEDIN",json(p.linkedin()))));
        String result=template("head",values)+template(name,values);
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
        Files.writeString(output.resolve(".nojekyll"),"");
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
