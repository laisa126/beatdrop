/*
 * Vendored @react-native/gradle-plugin 0.73.5 source, compiled via buildSrc
 * so Gradle automatically adds it to the buildscript classpath without
 * requiring includeBuild or any composite-build plumbing.
 */

import org.gradle.api.tasks.testing.logging.TestExceptionFormat
import org.jetbrains.kotlin.gradle.tasks.KotlinCompile

plugins {
    kotlin("jvm") version "1.9.22"
    id("java-gradle-plugin")
}

repositories {
    google()
    mavenCentral()
}

gradlePlugin {
    plugins {
        create("react") {
            id = "com.facebook.react"
            implementationClass = "com.facebook.react.ReactPlugin"
        }
        create("reactrootproject") {
            id = "com.facebook.react.rootproject"
            implementationClass = "com.facebook.react.ReactRootProjectPlugin"
        }
    }
}

group = "com.facebook.react"

dependencies {
    implementation(gradleApi())
    implementation("org.jetbrains.kotlin:kotlin-gradle-plugin:1.9.22")
    implementation("com.android.tools.build:gradle:8.1.1")
    implementation("com.google.code.gson:gson:2.8.9")
    implementation("com.google.guava:guava:31.0.1-jre")
    implementation("com.squareup:javapoet:1.13.0")
}

java {
    sourceCompatibility = JavaVersion.VERSION_11
    targetCompatibility = JavaVersion.VERSION_11
}

tasks.withType<KotlinCompile>().configureEach {
    kotlinOptions {
        jvmTarget = "11"
        apiVersion = "1.9"
    }
}
