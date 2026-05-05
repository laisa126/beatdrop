# ─── React Native ────────────────────────────────────────────────────────────
-keep class com.facebook.react.** { *; }
-keep class com.facebook.hermes.** { *; }
-keep class com.facebook.jni.** { *; }
-keepclassmembers class * { @com.facebook.react.uimanager.annotations.ReactProp <methods>; }
-keepclassmembers class * { @com.facebook.react.uimanager.annotations.ReactPropGroup <methods>; }
-dontwarn com.facebook.react.**
-dontwarn com.facebook.hermes.**

# ─── BeatDrop app ────────────────────────────────────────────────────────────
-keep class com.beatdrop.** { *; }

# ─── react-native-track-player / KotlinAudio ─────────────────────────────────
-keep class com.doublesymmetry.** { *; }
-keep class com.lovegames.** { *; }
-dontwarn com.doublesymmetry.**

# ─── react-native-reanimated ─────────────────────────────────────────────────
-keep class com.swmansion.reanimated.** { *; }
-keep class com.swmansion.gesturehandler.** { *; }
-dontwarn com.swmansion.**

# ─── react-native-screens ────────────────────────────────────────────────────
-keep class com.swmansion.rnscreens.** { *; }

# ─── react-native-mmkv ───────────────────────────────────────────────────────
-keep class com.reactnativemmkv.** { *; }
-dontwarn com.reactnativemmkv.**

# ─── react-native-svg ────────────────────────────────────────────────────────
-keep public class com.horcrux.svg.** { *; }

# ─── react-native-fs ─────────────────────────────────────────────────────────
-keep class com.rnfs.** { *; }

# ─── react-native-linear-gradient ────────────────────────────────────────────
-keep class com.BV.LinearGradient.** { *; }

# ─── react-native-haptic-feedback ────────────────────────────────────────────
-keep class com.mkuczera.** { *; }

# ─── @react-native-community/blur ────────────────────────────────────────────
-keep class com.cmcewen.blurview.** { *; }

# ─── @shopify/flash-list ─────────────────────────────────────────────────────
-keep class com.shopify.** { *; }

# ─── react-native-safe-area-context ──────────────────────────────────────────
-keep class com.th3rdwave.safeareacontext.** { *; }

# ─── SoLoader ────────────────────────────────────────────────────────────────
-keep class com.facebook.soloader.** { *; }
-dontwarn com.facebook.soloader.**

# ─── General Android / Kotlin ────────────────────────────────────────────────
-keepattributes *Annotation*
-keepattributes SourceFile,LineNumberTable
-keep public class * extends java.lang.Exception
-keep class kotlin.** { *; }
-keep class kotlinx.** { *; }
-dontwarn kotlin.**
-dontwarn kotlinx.**

# ─── OkHttp / Okio (used by network libs) ───────────────────────────────────
-dontwarn okhttp3.**
-dontwarn okio.**
-dontwarn javax.annotation.**
