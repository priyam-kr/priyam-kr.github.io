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
        check(content.profile().siteUrl().equals("https://priyam-kr.github.io/"),"XP desktop at the main portfolio address");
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
            check(count(home,"class=\"full-study\" id=")==9,"Nine case study documents");
            check(count(Files.readString(output.resolve("case-studies.html")),"class=\"full-study\" id=")==9,"Nine standalone studies");
            var automation=content.cases().stream().filter(c->c.id().equals("automation-scripting")).findFirst().orElseThrow();
            check(automation.tools().equals(List.of("AutoIt v3","Batch scripting","PowerShell")),"Three scripting skills recorded");
            check(home.contains("data-case=\"automation-scripting\"")&&home.contains("id=\"automation-scripting\""),"Automation card and tab content generated");
            check(home.contains("9 practice areas"),"Nine-area count displayed");
            check(home.indexOf("data-case=\"database-migrations\"")<home.indexOf("data-case=\"automation-scripting\"")&&home.indexOf("data-case=\"automation-scripting\"")<home.indexOf("data-case=\"crash-diagnostics\""),"Automation is the second homepage card");
            String orderedStudies=Files.readString(output.resolve("case-studies.html"));
            check(orderedStudies.indexOf("id=\"database-migrations\"")<orderedStudies.indexOf("id=\"automation-scripting\"")&&orderedStudies.indexOf("id=\"automation-scripting\"")<orderedStudies.indexOf("id=\"crash-diagnostics\""),"Automation is the second detailed expertise area");
            String cv=home.substring(home.indexOf("<article id=\"profile\""),home.indexOf("</article>",home.indexOf("<article id=\"profile\"")));
            check(cv.contains("Software QA Engineer") && cv.contains("Technical &amp; System Testing"),"Uploaded CV headline");
            check(count(cv,"<h3>")==7 && cv.contains("LiveKit") && cv.contains("AutoIt") && cv.contains("ProcDump") && cv.contains("PostgreSQL"),"All résumé sections and technical experience");
            check(cv.contains("Pakur Polytechnic College") && cv.contains("GL Bajaj") && cv.contains("JARVIS") && cv.contains("Student Database Management System") && cv.contains("Cisco Networking Academy"),"Education, projects and certifications from the uploaded CV");
            check(cv.contains("mailto:"+content.profile().email()) && cv.contains(content.profile().linkedin()) && cv.contains(content.profile().siteUrl()) && !cv.contains("tel:") && !cv.contains("Phone:"),"Public résumé has email, LinkedIn and portfolio links only");
            check(count(home,"href=\"assets/Priyam-Kumar-QA-Resume.pdf?v=cv-20261219\"")==2,"Both download buttons use the same current PDF");
            String detailPage=Files.readString(output.resolve("case-studies.html"));
            String recruiter=Files.readString(output.resolve("profile.html"));
            for(String tool:automation.tools()) check(home.contains(tool)&&detailPage.contains(tool)&&recruiter.contains(tool),"Scripting skill present across all content pages: "+tool);
            var diagnostics=content.cases().stream().filter(c->c.id().equals("crash-diagnostics")).findFirst().orElseThrow();
            check(diagnostics.tools().containsAll(List.of("ProcDump","WinDbg","UMDH (User-Mode Dump Heap)","GFlags","ANTS Memory Profiler")),"Crash and heap diagnostics remain in one expertise record");
            check(diagnostics.evidence().contains("heap snapshots")&&diagnostics.evidence().contains("allocation deltas")&&diagnostics.evidence().contains("suspected memory leaks"),"Long-run heap-delta investigation described accurately");
            check(diagnostics.contributions().stream().anyMatch(s->s.contains("ANTS Memory Profiler")&&s.contains("managed .NET memory"))&&diagnostics.scope().contains("UMDH compares outstanding user-mode heap allocations"),"Native heap analysis and managed memory profiling are distinguished");
            for(String tool:List.of("UMDH","GFlags","ProcDump","WinDbg","ANTS Memory Profiler")) check(home.contains(tool)&&detailPage.contains(tool)&&recruiter.contains(tool),"Diagnostic tool present across all content pages: "+tool);
            String layout=Files.readString(output.resolve("assets/style.css"));
            String js=Files.readString(output.resolve("assets/site.js"));
            check(layout.contains("@container (max-width:690px)")&&layout.contains("@media print"),"Responsive window and print styles");
            check(home.contains("assets/style.css?v=xp12") && home.contains("assets/site.js?v=xp10"),"Current stylesheet and script versions");
            check(layout.contains("#folders.mobile-visible ~ [role=tabpanel]") && layout.contains("inset:0;width:auto") && js.contains("selected.view.inert=cover"),"Narrow Folders view covers the whole reading area and blocks the underlying page");
            check(home.contains("data-action=\"done-folders\"") && home.contains("aria-controls=\"folders\"") && js.contains("foldersButton.focus(") && js.contains("if(foldersCoverPage())toggleFolders();else navigate(-1)"),"Done and Back return from mobile Folders without navigating the active tab");
            check(layout.contains(".window:not(.max){inset:5px") && layout.contains("safe-area-inset-bottom") && layout.contains("safe-area-inset-top"),"Phone windows bounded by safe area and taskbar");
            check(js.contains("window.visualViewport") && js.contains("pageshow") && js.contains("orientationchange"),"Visual viewport and session restore hooks");
            check(!js.contains("display=\"contents\"") && layout.contains(".xp #top{display:flex"),"Bounded Explorer content column");
            check(home.contains("data-signal-tab=\"data\"")&&home.contains("data-signal-tab=\"media\"")&&home.contains("data-signal-tab=\"diagnostics\""),"Three Testing Lens controls");
            check(home.contains("<span class=\"db-name\">PostgreSQL</span>")&&layout.contains(".db-name{white-space:nowrap}"),"Single-line PostgreSQL");
            check(home.contains("data-theme=\"dark\"")&&home.contains("data-motion=\"on\"")&&js.contains("setTheme("),"Dark XP and motion defaults, theme toggle");
            check(js.contains("setTheme(read(\"desktop-theme\")!==\"luna\")") && !js.contains("openView(\"top\",true,false)"),"No forced light mode or automatic Explorer on launch");
            check(home.contains("id=\"timepiece\"") && home.contains("Previous month") && home.contains("Next month"),"Desktop clock and month controls");
            check(home.contains("aria-controls=\"gadgets\"") && js.contains("function setGadgets("),"Widget visibility control");
            check(!home.contains("QA Lab") && !home.contains("data-sample") && !js.contains("runSample") && !layout.contains("#lab{"),"Desktop has no sample tests");
            String desktop=home.substring(home.indexOf("<nav id=\"shortcuts\""),home.indexOf("</nav>"));
            for(String id:List.of("top","work","profile","toolkit","approach","about","contact","bin"))
                check(count(desktop,"href=\"#"+id+"\"")==1,"Permanent desktop shortcut for "+id);
            check(count(desktop,"<a ")==9 && desktop.contains(content.profile().linkedin()),"Nine desktop icons including LinkedIn");
            check(home.contains("The Recycle Bin is empty.</p>") && !home.contains("id=\"closed\"") && js.contains("\"0 objects\""),"Empty Recycle Bin shows zero objects");
            check(!js.contains("updateBin") && !js.contains("closed.add") && !js.contains("recover\""),"Closing a window cannot add a Recycle Bin entry");
            check(home.contains("id=\"scenery\" aria-hidden=\"true\"") && layout.contains("@keyframes twinkle") && layout.contains("@keyframes cross-sky"),"Decorative day and night motion");
            check(js.contains("enterWindow(explorer,restoring,origin)") && js.contains("leaveWindow(explorer,close)") && js.contains("fromRect(before,after)"),"Window movement and taskbar transitions");
            check(js.contains("prefers-reduced-motion") && js.contains("transitions.keys()") && layout.contains("[data-motion=off] *::before"),"Motion toggle covers scripts and decorative effects");
            check(js.contains("launchTransform(source,rect)") && js.contains("launchTransform(w.origin,bounds)") && layout.contains(".busy:not(.launching)"),"Explorer grows from a shortcut and closes towards it");
            check(js.contains("revealPanel(") && js.contains("settleTabs(") && layout.contains("@keyframes tab-line"),"Panel entrances and sliding folder tabs");
            check(layout.contains("@keyframes button-gloss") && layout.contains("@keyframes paper-drop") && layout.contains("@keyframes send-mail") && js.contains("--light-x"),"Interactive highlights and distinct action buttons");
            check(js.contains("trail check") && js.contains("tap-ring") && layout.contains("@keyframes icon-spring"),"Cursor, touch and icon feedback");
            check(count(js,"node(\"section\",\"window\")")==1 && count(js,"tasks.append(task)")==1 && !js.contains("tasks.append(w.task)"),"One shared Explorer and taskbar button");
            check(home.contains("role=\"tablist\"") && js.contains("aria-selected") && js.contains("tabpanel") && js.contains("aria-controls"),"Folder tabs are labeled and selectable");
            check(js.contains("setMaximized(true)") && js.contains("function setMaximized(max)"),"New Explorer sessions start maximized");
            check(js.contains("function folderFor(") && js.contains("if(study)continue;") && js.contains("function navigate(step)") && js.contains("entry.history"),"Case studies share the source folder and use per-tab history");
            check(js.contains("strip.insertBefore(entry.item") && js.contains("function activateTab(folder)"),"Independent folders open next to the active tab");
            check(js.contains("function closeTab(") && js.contains("ArrowLeft") && js.contains("ArrowRight") && js.contains("function fitTabs("),"Keyboard controls and overflow handling");
            check(home.contains("Selected QA work") && home.contains("class=\"feature-list\"") && home.contains("All 9 areas"),"Desktop links to selected QA examples");
            check(count(home,"download=\"Priyam-Kumar-QA-Resume.pdf\"")==2 && home.contains("mailto:"+content.profile().email()),"Direct PDF and email actions");
            check(js.contains("contextmenu") && js.contains("function desktopMenu("),"Desktop shortcut menu");
            check(js.contains("signalDelay = 5000")&&js.contains("}],420)"),"Five-second rotation with transition");
            for(String view:List.of("top","about","toolkit","work","approach","profile","contact","help","bin")) {
                check(home.contains("id=\""+view+"\" data-title=")&&home.contains("href=\"#"+view+"\""),"Explorer folder with shortcut: "+view);
            }
            for(var c:content.cases()){
                check(home.contains("href=\"#"+c.id()+"\"") && home.contains(Templates.html(c.evidence())),"Reachable practical example: "+c.id());
            }
            check(home.contains("data-initial=\"desktop\"")&&recruiter.contains("data-initial=\"profile\"")&&detailPage.contains("data-initial=\"work\""),"Legacy page entry points");
            check(home.contains("mailto:"+content.profile().email())&&home.contains(content.profile().github())&&home.contains(content.profile().linkedin()),"Email and professional profiles linked");
            for(String asset:PortfolioBuilder.ASSETS) check(Arrays.equals(Files.readAllBytes(output.resolve("assets").resolve(asset)),Resources.bytes("assets/"+asset)),"Published asset matches source: "+asset);
            check(Files.readString(output.resolve("profile.html")).contains(content.profile().siteUrl()),"Résumé points to requested URL");
            check(Files.isRegularFile(output.resolve(".nojekyll")),"GitHub Pages static output marker");
            for(String page:PortfolioBuilder.PAGES) {
                String generated=Files.readString(output.resolve(page+".html"));
                String startMenu=generated.substring(generated.indexOf("id=\"start-menu\""),generated.indexOf("class=\"start-grid\""));
                check(count(startMenu,"src=\"assets/start-portrait.jpg?v=2\"")==1 && !startMenu.contains("data-pic=\"person\""),"Start menu uses the profile photo: "+page);
                check(generated.equals(builder.page(page)),"Deterministic page: "+page);
                check(generated.contains("<link rel=\"canonical\" href=\""+builder.pageUrl(page)+"\">"),"Unique canonical URL: "+page);
            }
            check(Files.readString(output.resolve("404.html")).contains("<base href=\""+content.profile().siteUrl()+"\">"),"Nested error pages load the XP site assets");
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
            check(changed.contains("Quality &amp; Reliability"),"Editing role safely changes portfolio introduction");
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
