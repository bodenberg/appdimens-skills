plugins { kotlin("jvm") version "2.4.10"; id("org.jetbrains.kotlin.plugin.compose") version "2.4.10"; id("org.jetbrains.compose") version "1.11.1" }
dependencies {
    implementation(platform("io.github.bodenberg:appdimens-kmp-bom:3.2.0"))
    implementation("io.github.bodenberg:appdimens-kmp")
    for (s in listOf("auto","fluid","percent","power","units")) implementation("io.github.bodenberg:appdimens-kmp-$s")
    implementation(compose.desktop.currentOs)
    @OptIn(org.jetbrains.compose.ExperimentalComposeLibrary::class) testImplementation(compose.uiTest)
    testImplementation(kotlin("test"))
}
tasks.test { useJUnitPlatform(); testLogging.showStandardStreams = true }
