#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"
mkdir -p target/classes
find src/main/java src/test/java -name '*.java' | sort > target/sources.txt
if command -v javac >/dev/null 2>&1; then
  javac --release 17 -encoding UTF-8 -d target/classes @target/sources.txt
else
  # Some compact runtimes keep the compiler but omit javac and ct.sym.
  # Source/bytecode compatibility is checked here; CI uses a full JDK 17.
  printf "%s\n" "Compiler-module fallback: source/target 17; API compatibility is verified by the GitHub JDK 17 build."
  java -m jdk.compiler/com.sun.tools.javac.Main -source 17 -target 17 -encoding UTF-8 -d target/classes @target/sources.txt
fi
java -cp 'target/classes:src/main/resources' io.github.priyamkr91.portfolio.PortfolioTests
java -cp 'target/classes:src/main/resources' io.github.priyamkr91.portfolio.PortfolioBuilder docs
