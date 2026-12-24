plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.plugin.compose")
}

val fromSource = providers.gradleProperty("fromSource").isPresent

android {
    namespace = "dev.appdimens.devicetests"
    compileSdk = 37
    defaultConfig {
        applicationId = "dev.appdimens.devicetests"
        minSdk = 24
        targetSdk = 36
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    buildFeatures { compose = true }
    if (fromSource) sourceSets["androidTest"].kotlin.directories.add("src/fromSource/kotlin")
    if (fromSource) sourceSets["main"].assets.directories.add("src/fromSource/assets")
}

dependencies {
    // The dependency lines the skills write, resolved from Maven Central.
    implementation(platform("io.github.bodenberg:appdimens-dynamic-bom:3.2.0"))
    implementation("io.github.bodenberg:appdimens-dynamic")
    for (s in listOf("auto", "percent", "power", "fluid", "interpolated", "logarithmic", "diagonal", "perimeter", "fit", "fill", "density", "resize", "units"))
        implementation("io.github.bodenberg:appdimens-dynamic-$s")
    implementation("io.github.bodenberg:appdimens-sdps:3.2.0")
    implementation("io.github.bodenberg:appdimens-ssps:3.2.0")

    if (fromSource) {
        androidTestImplementation("io.github.bodenberg:appdimens-dynamic-custom:3.2.0")
        for (s in listOf("", "-auto", "-fit", "-fill")) androidTestImplementation("io.github.bodenberg:appdimens-games$s:3.3.0")
    }

    implementation(platform("androidx.compose:compose-bom:2026.06.01"))
    implementation("androidx.compose.material3:material3")
    implementation("androidx.activity:activity-compose:1.13.0")
    androidTestImplementation(platform("androidx.compose:compose-bom:2026.06.01"))
    androidTestImplementation("androidx.compose.ui:ui-test-junit4")
    androidTestImplementation("androidx.test.ext:junit:1.3.0")
    androidTestImplementation("androidx.test.espresso:espresso-core:3.7.0")
    debugImplementation("androidx.compose.ui:ui-test-manifest")
}
