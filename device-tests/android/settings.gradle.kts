pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }
dependencyResolutionManagement {
    repositories {
        // -PfromSource: modules that aren't on Maven Central yet, published locally by the workflow.
        if (providers.gradleProperty("fromSource").isPresent) mavenLocal()
        google()
        mavenCentral()
    }
}
rootProject.name = "device-tests"
include(":app")
