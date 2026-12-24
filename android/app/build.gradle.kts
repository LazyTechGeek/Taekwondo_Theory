plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "uk.co.lazytechgeek.taekwondotheory"
    compileSdk = 35

    defaultConfig {
        applicationId = "uk.co.lazytechgeek.taekwondotheory"
        minSdk = 26
        targetSdk = 35
        val build = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()   // each GitHub build gets the next number
        versionCode = build
        versionName = "1.$build"
    }

    // The signing key is never in this (public) repo: the release build reads it from the GitHub secret ANDROID_KEY.
    val key = System.getenv("ANDROID_KEY_FILE")
    signingConfigs {
        if (key != null) create("release") {
            storeFile = file(key); storeType = "PKCS12"
            storePassword = System.getenv("ANDROID_KEY_PASS"); keyPassword = System.getenv("ANDROID_KEY_PASS")
            keyAlias = "taekwondo"
        }
    }
    buildTypes {
        getByName("release") { if (key != null) signingConfig = signingConfigs.getByName("release") }
    }
    buildFeatures { buildConfig = true }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.webkit:webkit:1.12.1")
}
