package io.github.priyamkr91.portfolio;

import java.nio.file.*;
import java.util.*;
import javax.xml.parsers.DocumentBuilderFactory;

/** Dependency-free regression suite, also callable from Maven's test phase. */
public final class PortfolioTests {
    private static int passed;
    @FunctionalInterface private interface Action { void run() throws Exception; }
    private static void check(boolean condition,String name) {
        if(!condition) throw new AssertionError(name);
        passed++; System.out.println("PASS: "+name);
    }
    private static void rejects(Action action,String name) throws Exception {
        boolean rejected=false;
        try { action.run(); } catch(IllegalArgumentException | IllegalStateException expected) { rejected=true; }
        check(rejected,name);
    }
    private static int count(String s,String needle) { int total=0,p=0; while((p=s.indexOf(needle,p))>=0){total++;p+=needle.length();}return total; }
    public static void main(String[] args) throws Exception {
        Content content=Content.load();
        PortfolioBuilder builder=new PortfolioBuilder(content);
        check(content.cases().size()==9,"Nine expertise records loaded");
        check(content.cases().subList(0,3).stream().map(Content.Expertise::id).toList().equals(List.of("database-migrations","automation-scripting","crash-diagnostics")),"Automation is prioritized in the top three expertise areas");
        check(content.profile().siteUrl().equals("https://priyam-kr.github.io/"),"Requested organization website address");
        check(Content.siteUrl("https://example.com/portfolio").equals("https://example.com/portfolio/"),"Website base path normalized");
        rejects(()->Content.https("javascript:alert(1)"),"Non-HTTPS profile URL rejected");
        rejects(()->Content.https("https://user:password@example.com/"),"Credentials in profile URL rejected");
        rejects(()->Content.siteUrl("https://example.com/#fragment"),"Invalid website base rejected");
        check(Templates.html("<&\"'>").equals("&lt;&amp;&quot;&#x27;&gt;"),"HTML escaping");
        check(Templates.json("</script>").equals("\"\\u003c/script\\u003e\""),"JSON script-context escaping");
        rejects(()->Templates.render("@@MISSING@@",Map.of()),"Strict template token validation");
        Path output=Files.createTempDirectory("java-portfolio-test-");
        try {
            builder.build(output); check(true,"Local links, fragments, IDs and excluded content validated");
            String home=Files.readString(output.resolve("index.html"));
            check(count(home,"class=\"case-card\" data-category=")==9,"Nine generated cards");
            check(count(home,"<template id=\"case-template-")==9,"Nine generated dialogs");
            check(count(Files.readString(output.resolve("case-studies.html")),"class=\"full-study\" id=")==9,"Nine standalone studies");
            var automation=content.cases().stream().filter(c->c.id().equals("automation-scripting")).findFirst().orElseThrow();
            check(automation.tools().equals(List.of("AutoIt v3","Batch scripting","PowerShell")),"Three scripting skills recorded");
            check(home.contains("data-case=\"automation-scripting\"")&&home.contains("case-template-automation-scripting"),"Automation card and dialog generated");
            check(home.contains("9 practice areas"),"Nine-area count displayed");
            check(home.indexOf("data-case=\"database-migrations\"")<home.indexOf("data-case=\"automation-scripting\"")&&home.indexOf("data-case=\"automation-scripting\"")<home.indexOf("data-case=\"crash-diagnostics\""),"Automation is the second homepage card");
            String orderedStudies=Files.readString(output.resolve("case-studies.html"));
            check(orderedStudies.indexOf("id=\"database-migrations\"")<orderedStudies.indexOf("id=\"automation-scripting\"")&&orderedStudies.indexOf("id=\"automation-scripting\"")<orderedStudies.indexOf("id=\"crash-diagnostics\""),"Automation is the second detailed expertise area");
            String orderedProfile=Files.readString(output.resolve("profile.html"));
            check(orderedProfile.indexOf("<strong>Database testing &amp; data integrity.")<orderedProfile.indexOf("<strong>Automation &amp; Scripting.")&&orderedProfile.indexOf("<strong>Automation &amp; Scripting.")<orderedProfile.indexOf("<strong>Windows diagnostics &amp; troubleshooting."),"Automation is the second recruiter capability");
            String detailPage=Files.readString(output.resolve("case-studies.html"));
            String recruiter=Files.readString(output.resolve("profile.html"));
            for(String tool:automation.tools()) check(home.contains(tool)&&detailPage.contains(tool)&&recruiter.contains(tool),"Scripting skill present across all content pages: "+tool);
            var diagnostics=content.cases().stream().filter(c->c.id().equals("crash-diagnostics")).findFirst().orElseThrow();
            check(diagnostics.tools().containsAll(List.of("ProcDump","WinDbg","UMDH (User-Mode Dump Heap)","GFlags","ANTS Memory Profiler")),"Crash and heap diagnostics remain in one expertise record");
            check(diagnostics.evidence().contains("heap snapshots")&&diagnostics.evidence().contains("allocation deltas")&&diagnostics.evidence().contains("suspected memory leaks"),"Long-run heap-delta investigation described accurately");
            check(diagnostics.contributions().stream().anyMatch(s->s.contains("ANTS Memory Profiler")&&s.contains("managed .NET memory"))&&diagnostics.scope().contains("UMDH compares outstanding user-mode heap allocations"),"Native heap analysis and managed memory profiling are distinguished");
            for(String tool:List.of("UMDH","GFlags","ProcDump","WinDbg","ANTS Memory Profiler")) check(home.contains(tool)&&detailPage.contains(tool)&&recruiter.contains(tool),"Diagnostic tool present across all content pages: "+tool);
            String layout=Files.readString(output.resolve("assets/enhancement.css"));
            check(layout.contains("flex-wrap: wrap")&&layout.contains("calc((100% - 48px) / 3)")&&layout.contains("calc((100% - 24px) / 2)")&&layout.contains("flex-basis: 100%"),"Responsive three/two/one column layout contract");
            check(home.contains("assets/enhancement.css?v=2.2"),"Updated layout cache version");
            check(home.contains("data-signal-tab=\"data\"")&&home.contains("data-signal-tab=\"media\"")&&home.contains("data-signal-tab=\"diagnostics\""),"Three Testing Lens tabs");
            check(home.contains("<span class=\"db-name\">PostgreSQL</span>"),"Single-line PostgreSQL markup");
            check(home.contains("data-theme=\"dark\"")&&home.contains("Motion on"),"Dark theme and motion defaults");
            String js=Files.readString(output.resolve("assets/site.js"));
            check(js.contains("const signalDelay = 5000")&&js.contains("duration: 420"),"Five-second rotation and animated transition retained");
            for(String asset:PortfolioBuilder.ASSETS) check(Arrays.equals(Files.readAllBytes(output.resolve("assets").resolve(asset)),Resources.bytes("assets/"+asset)),"Published asset matches source: "+asset);
            check(Files.readString(output.resolve("profile.html")).contains(content.profile().siteUrl()),"Recruiter brief points to requested URL");
            check(Files.isRegularFile(output.resolve(".nojekyll")),"GitHub Pages static output marker");
            for(String page:PortfolioBuilder.PAGES) {
                String generated=Files.readString(output.resolve(page+".html"));
                check(generated.equals(builder.page(page)),"Deterministic page: "+page);
                check(generated.contains("<link rel=\"canonical\" href=\""+builder.pageUrl(page)+"\">"),"Unique canonical URL: "+page);
            }
            var factory=DocumentBuilderFactory.newInstance();
            factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl",true);
            var sitemap=factory.newDocumentBuilder().parse(output.resolve("sitemap.xml").toFile());
            check(sitemap.getElementsByTagName("loc").getLength()==3,"Sitemap includes the three content pages");
            String sitemapText=Files.readString(output.resolve("sitemap.xml"));
            check(!sitemapText.contains("404.html")&&sitemapText.contains(builder.pageUrl("profile")),"Sitemap excludes error page and includes recruiter brief");
            check(Files.readString(output.resolve("robots.txt")).contains("Sitemap: "+content.profile().siteUrl()+"sitemap.xml"),"Crawler instructions point to correct sitemap");
            var p=content.profile();
            var edited=new Content.Profile("Example & Tester",p.firstName(),"Quality & Reliability",p.email(),p.linkedin(),p.github(),p.experience(),p.qualification(),p.siteUrl());
            String changed=new PortfolioBuilder(new Content(edited,content.cases(),content.pages())).page("profile");
            check(changed.contains("Example &amp; Tester"),"Editing profile name safely changes generated page");
            check(changed.contains("Quality &amp; Reliability"),"Editing role safely changes recruiter brief");
            Files.writeString(output.resolve("index.html"),home+"<a href=\"missing-page.html\">Missing</a>");
            rejects(()->SiteValidator.validate(output,content),"Broken local link stops the build");
            Files.writeString(output.resolve("index.html"),home+"<span id=\"main\"></span>");
            rejects(()->SiteValidator.validate(output,content),"Duplicate IDs stop the build");
            Files.writeString(output.resolve("index.html"),home+"<p>MOS server</p>");
            rejects(()->SiteValidator.validate(output,content),"Excluded portfolio content stops the build");
            Files.writeString(output.resolve("index.html"),home);
        } finally {
            try(var paths=Files.walk(output)) { for(Path f:paths.sorted(Comparator.reverseOrder()).toList()) Files.deleteIfExists(f); }
        }
        System.out.println("Java checks passed: "+passed);
    }
}
