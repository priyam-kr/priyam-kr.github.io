@echo off
setlocal
cd /d "%~dp0"
where javac >nul 2>&1 || (echo Install a free JDK 17 or later and add it to PATH. & exit /b 1)
if not exist target\classes mkdir target\classes
(for /r src\main\java %%f in (*.java) do @echo "%%f"
 for /r src\test\java %%f in (*.java) do @echo "%%f") >target\sources.txt
javac --release 17 -encoding UTF-8 -d target\classes @target\sources.txt || exit /b 1
java -cp "target\classes;src\main\resources" io.github.priyamkr91.portfolio.PortfolioTests || exit /b 1
java -cp "target\classes;src\main\resources" io.github.priyamkr91.portfolio.PortfolioBuilder docs || exit /b 1
echo Build complete. Open docs\index.html to preview.
